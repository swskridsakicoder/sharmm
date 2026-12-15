/** @type {import("next").NextConfig} */
const config = {
  outputFileTracingIncludes: {
    "/api/presets/claim": ["./public/presets/**/*"],
  },
  serverExternalPackages: ["@electric-sql/pglite"],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**" },
      { protocol: "http", hostname: "localhost" },
    ],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "12mb",
    },
  },
};

export default config;