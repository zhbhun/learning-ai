import { build } from "esbuild";
import { mkdir, readFile, writeFile } from "node:fs/promises";

const root = "plugins/mcp-app-tester";
const app = await build({
  entryPoints: [`${root}/web/app.js`], bundle: true, write: false,
  platform: "browser", format: "esm", target: "es2022", minify: true,
});
const script = app.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const template = await readFile(`${root}/web/index.html`, "utf8");
await mkdir(`${root}/web/dist`, { recursive: true });
await writeFile(`${root}/web/dist/index.html`, template.replace("/* APP_SCRIPT */", () => script));
await build({
  entryPoints: [`${root}/server/server.js`], outfile: `${root}/server/index.mjs`,
  bundle: true, platform: "node", target: "node24", format: "esm",
  banner: { js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);' },
  logLevel: "info",
});
