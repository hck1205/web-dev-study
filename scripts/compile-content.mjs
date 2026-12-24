// Compiles authored MDX to independent public ESM per article. Vite never parses them.
// A static HTML body is also emitted for SEO and reading without JavaScript.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { availableParallelism } from "node:os";
import { spawn } from "node:child_process";
import { createProcessor } from "@mdx-js/mdx";
import * as runtime from "react/jsx-runtime";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import rehypeHighlight from "rehype-highlight";
import remarkBacklinks from "../src/common/mdx-plugins/remark-backlinks/index.mjs";
import remarkGlossary from "../src/common/mdx-plugins/remark-glossary/index.mjs";
const require = createRequire(import.meta.url);
require("sucrase/register/ts");
const { POSTS } = require("../src/features/posts/registry/posts.ts");
const { GLOSSARY } = require("../src/common/glossary/terms.ts");
const root = process.cwd();
const publicDir = path.join(root, "public/content/posts");
const cache = path.join(root, ".cache/content");
mkdirSync(publicDir, { recursive: true });
mkdirSync(cache, { recursive: true });
const hash = data => createHash("sha256").update(data).digest("hex");
const configHash = hash(JSON.stringify([POSTS.map(({slug,title,keywords}) => ({slug,title,keywords})), GLOSSARY]) +
  ["scripts/compile-content.mjs", "pnpm-lock.yaml", "src/common/mdx-plugins/remark-backlinks/index.mjs", "src/common/mdx-plugins/remark-glossary/index.mjs"].map(p => readFileSync(path.join(root,p))).join("\n"));
// Bound parallelism to keep deployment memory predictable. Each worker owns disjoint posts.
const requested = Number(process.env.CONTENT_WORKERS ?? Math.min(4, availableParallelism()));
const workers = Number.isFinite(requested) ? Math.max(1, Math.min(4, Math.floor(requested))) : 1;
if (workers > 1 && process.env.CONTENT_WORKER_INDEX === undefined) {
  const start = Date.now();
  const children = [];
  try {
    await Promise.all(Array.from({length: workers}, (_, index) => new Promise((resolve, reject) => {
      const child = spawn(process.execPath, [process.argv[1]], {
        stdio: "inherit", env: {...process.env, CONTENT_WORKER_INDEX: String(index), CONTENT_WORKERS: String(workers)},
      });
      children.push(child);
      child.once("error", reject);
      child.once("exit", (code, signal) => code === 0 ? resolve() : reject(Error("Content worker " + index + " failed: " + (code ?? signal))));
    })));
    console.log("Parallel content compilation completed in " + ((Date.now()-start)/1000).toFixed(1) + "s");
    process.exit(0);
  } catch (error) {
    for (const child of children) child.kill();
    throw error;
  }
}
const workerIndex = Number(process.env.CONTENT_WORKER_INDEX ?? 0);
const processor = createProcessor({
  outputFormat: "function-body",
  remarkPlugins: [remarkGfm, [remarkBacklinks, { posts: POSTS.map(({slug,title,keywords}) => ({slug,title,keywords:keywords??[]})) }], [remarkGlossary, { terms: GLOSSARY }]],
  rehypePlugins: [rehypeSlug, rehypeHighlight],
});
const names = ["Callout", "EasyIntro", "Term", "SequenceDiagram", "ConceptDiagram", "UrlAnatomy", "AlgoTrace", "VectorSpace", "CodePlayground", "GeometryMorph", "NetworkTopology", "LoadingDemo", "MotionDemo", "ScrollDemo"];
const fallbackComponents = Object.fromEntries(names.map(name => [name, ({children, caption, title, description, plain, ...props}) => {
  if (name === "Term") return createElement("span", {title: plain}, children);
  if (name === "EasyIntro" || name === "Callout") return createElement("aside", null, title && createElement("strong", null, title), children);
  // Interactive diagrams retain their descriptive content in the static representation;
  // the original React components render from the ESM on the client.
  const useful = Object.fromEntries(Object.entries(props).filter(([key]) => !["className","style","id"].includes(key)));
  return createElement("figure", null, (caption || title) && createElement("figcaption", null, caption || title), description && createElement("p",null,description), children,
    Object.keys(useful).length > 0 && createElement("details",null,createElement("summary",null,"도표 / 실습 데이터"),createElement("pre",null,JSON.stringify(useful,(_key,value) => typeof value === "bigint" ? value.toString() + "n" : value,2))));
}]));
let compiled = 0, reused = 0;
const started = Date.now();
for (const [index, post] of POSTS.entries()) {
  if (index % workers !== workerIndex) continue;
  const file = path.join(root, "src/app/posts", post.slug, "page.mdx");
  const source = readFileSync(file, "utf8");
  const key = hash(configHash + source);
  const jsPath = path.join(publicDir, post.slug + ".mjs");
  const htmlPath = path.join(cache, post.slug + ".html");
  const keyPath = path.join(cache, post.slug + ".hash");
  if (existsSync(jsPath) && existsSync(htmlPath) && existsSync(keyPath) && readFileSync(keyPath,"utf8") === key) { reused++; continue; }
  // Remove only the Next metadata declaration at the top. Leave authored MDX intact.
  const clean = source.replace(/^import \{ getPostMetadata \} from ["']@\/features\/posts["'];\s*export const metadata = getPostMetadata\(["'][^"']+["']\);\s*/,"");
  if (clean === source) throw Error("Could not remove Next metadata: " + post.slug);
  try {
    const functionBody = String(await processor.process({ path: file, value: clean }));
    const module = new Function(functionBody)(runtime);
    const html = renderToStaticMarkup(createElement(module.default, { components: fallbackComponents }));
    writeFileSync(jsPath, "export default function (runtime) {\n" + functionBody + "\n}\n");
    writeFileSync(htmlPath, html);
    writeFileSync(keyPath, key);
    compiled++;
  } catch (error) { throw new Error("MDX compile failed: " + post.slug, { cause: error }); }
}
const known = new Set(POSTS.map(p=>p.slug));
for (const file of readdirSync(publicDir)) if (file.endsWith(".mjs") && !known.has(file.slice(0,-4))) rmSync(path.join(publicDir,file));
console.log(`Static MDX: ${compiled} compiled, ${reused} cached in ${((Date.now()-started)/1000).toFixed(1)}s`);
