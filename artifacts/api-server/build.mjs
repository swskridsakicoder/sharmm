import { build } from "esbuild";

await build({
  entryPoints: ["src/index.ts"],
  platform: "node",
  target: "node22",
  bundle: true,
  format: "esm",
  outfile: "dist/index.mjs",
  // `@workspace/db` ships TypeScript sources, so it must be bundled for Node.
  // Optional native bindings stay external.
  external: ["pg-native"],
  // Bundled CommonJS packages (dotenv, pg, ...) call `require()` for Node
  // builtins. A plain ESM file has no `require`, so provide a real one.
  banner: {
    js: [
      "import { createRequire as __createRequire } from 'node:module';",
      "import { dirname as __pathDirname } from 'node:path';",
      "import { fileURLToPath as __fileURLToPath } from 'node:url';",
      "const require = __createRequire(import.meta.url);",
      // pino's worker transport reads __dirname; without it the bundled ESM
      // entry crashes when NODE_ENV is not production (i.e. `pnpm start`
      // locally, where pino-pretty is enabled).
      "const __dirname = __pathDirname(__fileURLToPath(import.meta.url));",
    ].join("\n"),
  },
  sourcemap: true,
  logLevel: "info",
});
