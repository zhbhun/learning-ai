import { build } from "esbuild";

await build({
  entryPoints: ["plugins/mcp-tester/server/server.js"],
  outfile: "plugins/mcp-tester/server/index.mjs",
  bundle: true,
  platform: "node",
  target: "node24",
  format: "esm",
  banner: {
    js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);',
  },
  logLevel: "info",
});
