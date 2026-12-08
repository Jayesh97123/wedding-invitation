import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

await build({
  entryPoints: [path.join(rootDir, "src", "worker.ts")],
  outfile: path.join(rootDir, "dist", "worker.js"),
  bundle: true,
  format: "esm",
  platform: "node",
  target: "es2022",
  external: ["cloudflare:*", "node:*"],
  banner: {
    js: 'import { createRequire as __cfCreateRequire } from "node:module"; const require = __cfCreateRequire(import.meta.url);',
  },
  logLevel: "info",
});
