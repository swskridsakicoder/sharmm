import crypto from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

import compression from "compression";
import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import pinoHttp from "pino-http";

import { appConfig, httpsEnabled, isProduction } from "./env";
import { logger } from "./lib/logger";
import {
  metaForPath,
  renderHtml,
  robotsTxt,
  sitemapXml,
} from "./lib/seo";
import { authMiddleware } from "./middlewares/authMiddleware";
import router from "./routes";
import healthRouter from "./routes/health";

const app = express();

const allowedOrigins = new Set(
  [appConfig.publicUrl, ...appConfig.corsOrigins].filter(Boolean),
);

app.disable("x-powered-by");
app.set("trust proxy", appConfig.trustProxy);

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return { id: req.id, method: req.method, url: req.url?.split("?")[0] };
      },
      res(res) {
        return { statusCode: res.statusCode };
      },
    },
  }),
);

// Per-request nonce for the inline JSON-LD block in server-rendered HTML.
// A nonce keeps `script-src` strict without `'unsafe-inline'`.
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.locals.cspNonce = crypto.randomBytes(16).toString("base64");
  next();
});

app.use(
  helmet({
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    // HSTS and https upgrades only make sense when the public origin is HTTPS.
    strictTransportSecurity: httpsEnabled
      ? { maxAge: 15552000, includeSubDomains: true, preload: false }
      : false,
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        baseUri: ["'self'"],
        frameAncestors: ["'none'"],
        objectSrc: ["'none'"],
        scriptSrc: [
          "'self'",
          (_req, res) =>
            `'nonce-${String((res as Response).locals.cspNonce ?? "")}'`,
        ],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "data:", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:", "blob:", "https:"],
        mediaSrc: ["'self'", "blob:", "https:"],
        connectSrc: ["'self'"],
        formAction: ["'self'"],
        upgradeInsecureRequests: httpsEnabled ? [] : null,
      },
    },
  }),
);

// Helmet does not manage Permissions-Policy. Keep powerful browser APIs
// disabled; media playback and fullscreen are intentionally left untouched.
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=(), usb=(), midi=()",
  );
  next();
});

app.use(
  cors({
    credentials: true,
    maxAge: 600,
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      return callback(null, allowedOrigins.has(origin));
    },
  }),
);

app.use(cookieParser(appConfig.sessionSecret));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false, limit: "1mb", parameterLimit: 100 }));

// Authenticated API responses must never land in a shared browser cache.
// Storage streaming overrides this header with its own cache policy.
app.use("/api", (_req: Request, res: Response, next: NextFunction) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

// Defence in depth against CSRF: SameSite=Lax already blocks cross-site
// cookie sends, but reject state-changing cross-site requests outright.
// Non-browser clients (no Sec-Fetch-Site) and configured CORS origins pass.
app.use("/api", (req: Request, res: Response, next: NextFunction) => {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    next();
    return;
  }
  const origin = req.headers.origin;
  if (
    req.headers["sec-fetch-site"] === "cross-site" &&
    origin &&
    !allowedOrigins.has(origin)
  ) {
    res.status(403).json({ error: "Запрос с другого сайта отклонён" });
    return;
  }
  next();
});

app.use(
  "/api",
  rateLimit({
    windowMs: 60_000,
    limit: 900,
    standardHeaders: "draft-7",
    legacyHeaders: false,
  }),
);

app.use(authMiddleware);

app.use(
  compression({
    filter: (req, res) => {
      // Range responses must keep byte offsets intact.
      if (req.url?.startsWith("/api/storage/objects")) return false;
      return compression.filter(req, res);
    },
  }),
);

app.use("/api", router);
app.use("/api", (_req: Request, res: Response) => {
  res.status(404).json({ error: "Not found" });
});

// Root health probes for load balancers and orchestrators.
app.use(healthRouter);

app.get("/robots.txt", (_req: Request, res: Response) => {
  res.type("text/plain").send(robotsTxt());
});

app.get("/sitemap.xml", async (_req: Request, res: Response) => {
  try {
    res.type("application/xml").send(await sitemapXml());
  } catch (error) {
    logger.error({ err: error }, "Failed to build sitemap");
    res.status(503).type("text/plain").send("Sitemap temporarily unavailable");
  }
});

const INDEX_PATH = path.join(appConfig.webDist, "index.html");
let templateCache: { value: string; mtime: number } | null = null;

async function loadTemplate(): Promise<string | null> {
  try {
    const info = await import("node:fs/promises").then((fs) =>
      fs.stat(INDEX_PATH),
    );
    if (!templateCache || templateCache.mtime !== info.mtimeMs) {
      templateCache = {
        value: await readFile(INDEX_PATH, "utf8"),
        mtime: info.mtimeMs,
      };
    }
    return templateCache.value;
  } catch {
    return null;
  }
}

app.use(
  express.static(appConfig.webDist, {
    index: false,
    maxAge: "1h",
    setHeaders(res, filePath) {
      if (filePath.includes(`${path.sep}assets${path.sep}`)) {
        res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      }
    },
  }),
);

app.use(async (req: Request, res: Response, next: NextFunction) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    next();
    return;
  }

  const template = await loadTemplate();
  if (!template) {
    if (req.path === "/") {
      res.json({
        name: "тише. API",
        status: "ok",
        hint: "Frontend is not built yet. Run `pnpm --filter @workspace/music-platform run build`, or use the Vite dev server on :5173.",
      });
      return;
    }
    res.status(404).json({ error: "Frontend build not found" });
    return;
  }

  try {
    const meta = await metaForPath(req.path);
    res
      .status(meta.notFound ? 404 : 200)
      .type("html")
      .send(renderHtml(template, meta, res.locals.cspNonce as string | undefined));
  } catch (error) {
    req.log.error({ err: error }, "SEO render failed");
    res.type("html").send(template);
  }
});

app.use(
  (
    error: Error & {
      status?: number;
      statusCode?: number;
      type?: string;
      code?: string;
    },
    req: Request,
    res: Response,
    _next: NextFunction,
  ): void => {
    if (res.headersSent) return;

    // Client errors are expected; log metadata only. Body-parser errors carry
    // the raw request body, which may contain a password, so never log `err`
    // for them.
    if (error.type === "entity.parse.failed") {
      req.log?.warn({ status: 400, type: error.type }, "Malformed request body");
      res.status(400).json({ error: "Некорректный JSON в теле запроса" });
      return;
    }
    if (error.type === "entity.too.large") {
      req.log?.warn({ status: 413, type: error.type }, "Request body too large");
      res.status(413).json({ error: "Тело запроса слишком большое" });
      return;
    }
    if (
      error.type === "charset.unsupported" ||
      error.type === "encoding.unsupported"
    ) {
      req.log?.warn({ status: 415, type: error.type }, "Unsupported encoding");
      res.status(415).json({ error: "Неподдерживаемая кодировка запроса" });
      return;
    }

    const status = error.status ?? error.statusCode;
    if (status && status >= 400 && status < 500) {
      req.log?.warn(
        { status, name: error.name, code: error.code },
        "Client request error",
      );
      res.status(status).json({ error: "Некорректный запрос" });
      return;
    }

    // Server errors: keep diagnostics but drop arbitrary enumerable fields
    // (query parameters, request bodies) that may contain credentials. In
    // production the message is omitted too: ORM errors often embed SQL
    // parameters, which can include password hashes.
    const stack = isProduction
      ? error.stack
          ?.split("\n")
          .filter((line) => /^\s+at /.test(line))
          .join("\n")
      : error.stack;
    req.log?.error(
      {
        err: {
          name: error.name,
          code: error.code,
          ...(isProduction ? {} : { message: error.message }),
          stack,
        },
      },
      "Unhandled request error",
    );
    res.status(500).json({ error: "Internal server error" });
  },
);

export default app;
