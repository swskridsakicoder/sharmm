import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

const appRoot = fileURLToPath(new URL(".", import.meta.url));

const nextConfig: NextConfig = {
  outputFileTracingRoot: appRoot,
  serverExternalPackages: ["@electric-sql/pglite", "postgres", "nodemailer"],
  experimental: {
    serverActions: {
      bodySizeLimit: "2mb",
    },
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**" },
      { protocol: "http", hostname: "localhost" },
    ],
  },
  // Шаблоны читаются из public/presets во время запроса. Без этого Vercel
  // не кладёт их в файловую систему serverless-функции.
  outputFileTracingIncludes: {
    "/api/presets/claim": ["./public/presets/**"],
  },
};

export default nextConfig;
