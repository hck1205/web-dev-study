import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
const require = createRequire(import.meta.url);
require("sucrase/register/ts");
const { POSTS } = require("../src/features/posts/registry/posts.ts");
const jobs = require("../src/features/recruiting/registry/jobs.json");
test("every existing post has independent module and static HTML with canonical metadata", () => {
  for (const {slug} of POSTS) {
    assert.ok(existsSync(path.join("dist/content/posts",slug+".mjs")),slug);
    const html = readFileSync(path.join("dist/posts",slug+".html"),"utf8");
    assert.ok(html.includes("/posts/"+slug),slug);
    assert.ok(html.includes("<article>"),slug);
  }
  assert.equal(readdirSync("dist/content/posts").filter(p=>p.endsWith(".mjs")).length, POSTS.length);
});
test("recruiting routes are excluded from sitemap, all knowledge is emitted outside bundles", () => {
  const sitemap = readFileSync("dist/sitemap.xml","utf8");
  assert.ok(!sitemap.includes("/recruiting"));
  const chunks = readdirSync("dist/assets").filter(file=>file.endsWith(".js")).map(file=>readFileSync(path.join("dist/assets",file),"utf8")).join("\n");
  for(const job of jobs) assert.ok(!chunks.includes(JSON.stringify(job.id)),job.id);
  const atoms=JSON.parse(readFileSync("dist/knowledge/atoms.json","utf8"));
  assert.equal(atoms.filter(x=>x.status==="reviewed").length, readdirSync("src/features/knowledge/registry/atoms").filter(p=>p.endsWith(".json")).length);
  assert.ok(atoms.length >= POSTS.length);
});
