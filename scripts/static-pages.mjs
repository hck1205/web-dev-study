import Module, { createRequire } from "node:module";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
const require = createRequire(import.meta.url);
require("sucrase/register/ts");
const resolve = Module._resolveFilename;
Module._resolveFilename = function (request, ...args) {
  return resolve.call(this, request.startsWith("@/") ? path.resolve("src", request.slice(2)) : request, ...args);
};
const { POSTS } = require("../src/features/posts/registry/posts.ts");
const { SITE, siteUrl } = require("../src/common/config/site/index.ts");
const base = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL : "https://web-dev-study.vercel.app");
const template = readFileSync("dist/index.html","utf8");
const esc = s => String(s??"").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[ch]);
mkdirSync("dist/posts", {recursive:true});
for (const post of POSTS) {
  const body = readFileSync(path.join(".cache/content",post.slug+".html"),"utf8");
  const html = template.replace(/<title>.*?<\/title>/,() => `<title>${esc(post.title)} · ${esc(SITE.name)}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?>/,() => `<meta name="description" content="${esc(post.summary)}" /><link rel="canonical" href="${esc(base+"/posts/"+post.slug)}" />`)
    .replace('<div id="root"></div>',() => `<div id="root"><main style="max-width:900px;margin:40px auto;padding:20px;font:16px/1.65 sans-serif;overflow-wrap:anywhere"><header><a href="/">${esc(SITE.name)}</a><h1>${esc(post.title)}</h1><p>${esc(post.summary)}</p></header><article>${body}</article></main></div>`);
  writeFileSync(path.join("dist/posts",post.slug+".html"),html);
}
const manifest = require("../src/app/manifest.ts").default();
writeFileSync("dist/manifest.webmanifest", JSON.stringify(manifest));
const sitemap = require("../src/app/sitemap.ts").default();
const urls = sitemap.map(x => x.url.replace(siteUrl(), base));
writeFileSync("dist/sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(url=>'<url><loc>'+esc(url)+'</loc></url>').join("")+'</urlset>');
writeFileSync("dist/robots.txt", "User-agent: *\nAllow: /\nSitemap: "+base+"/sitemap.xml\n");
console.log("Static HTML: "+POSTS.length+" posts; sitemap: "+urls.length+" paths");
