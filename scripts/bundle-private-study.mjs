import { build } from "vite";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

const check = process.argv.includes("--check");
const root = resolve(import.meta.dirname, "..");
const outDir = resolve(root, "server/runtime");
const result = await build({
  root,
  configFile: false,
  publicDir: false,
  logLevel: "error",
  build: {
    ssr: resolve(root, "server/vercel-entry.ts"),
    outDir,
    emptyOutDir: true,
    write: !check,
    target: "node22",
    minify: false,
    sourcemap: false,
    rollupOptions: {
      output: {
        format: "es",
        entryFileNames: "private-study.mjs",
        chunkFileNames: "[name].mjs",
      },
    },
  },
});
if (check) {
  const chunks = (Array.isArray(result) ? result : [result]).flatMap(output => output.output);
  const expected = chunks.map(chunk => chunk.fileName).sort();
  const actual = readdirSync(outDir).sort();
  if (JSON.stringify(expected) !== JSON.stringify(actual)) throw Error("Server runtime files differ. Run pnpm private-study:bundle.");
  for (const chunk of chunks) {
    const generated = chunk.type === "chunk" ? chunk.code : chunk.source;
    if (!Buffer.from(generated).equals(readFileSync(resolve(outDir, chunk.fileName)))) {
      throw Error("Server runtime is stale: " + chunk.fileName + ". Run pnpm private-study:bundle.");
    }
  }
}
console.log("Native ESM private-study runtime " + (check ? "verified" : "generated"));
