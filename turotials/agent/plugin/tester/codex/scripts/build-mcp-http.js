import { build } from "esbuild";

await build({
  entryPoints: ["plugins/mcp-http-tester/server/start.js"],
  outfile: "plugins/mcp-http-tester/server/index.mjs",
  bundle: true, platform: "node", target: "node24", format: "esm",
  banner: { js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);' },
  logLevel: "info",
});
