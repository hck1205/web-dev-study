// Reuse our own MDX practice definitions as the single source of truth.
// Only trusted checked-in MDX attribute expressions are evaluated at build time.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { createProcessor } from "@mdx-js/mdx";
import path from "node:path";
const require = createRequire(import.meta.url);
require("sucrase/register/ts");
const { POSTS } = require("../src/features/posts/registry/posts.ts");
const root = "public/algorithm-data";
mkdirSync(path.join(root,"problems"),{recursive:true});
const parser = createProcessor();
const flatText = node => node.type === "text" || node.type === "inlineCode" ? node.value : (node.children ?? []).map(flatText).join("");
const problems = [];
for (const post of POSTS.filter(post => post.slug.startsWith("leetcode-"))) {
  const source = readFileSync("src/app/posts/"+post.slug+"/page.mdx","utf8");
  const tree = parser.parse(source);
  const nodes = tree.children.filter(n=>n.type==="mdxJsxFlowElement" && n.name==="CodePlayground");
  if (nodes.length!==1) throw Error("Expected one practice block: "+post.slug);
  const attrs = Object.fromEntries(nodes[0].attributes.map(a => {
    if (a.type !== "mdxJsxAttribute") throw Error("Unexpected spread attribute: "+post.slug);
    return [a.name, a.value?.type === "mdxJsxAttributeValueExpression" ? new Function("return ("+a.value.value+")")() : a.value];
  }));
  const { functionName, initialCode, solution, tests } = attrs;
  if (!/^[A-Za-z_$][\w$]*$/.test(functionName) || typeof initialCode !== "string" || typeof solution !== "string" || !Array.isArray(tests) || !tests.length) throw Error("Incomplete problem: "+post.slug);
  if (tests.some(t=>!Array.isArray(t.args)||!Object.hasOwn(t,"expected")||!["exact","unordered",undefined].includes(t.compare))) throw Error("Invalid tests: "+post.slug);
  // Refuse values that cannot round-trip through JSON rather than silently changing a test fixture.
  const serialized = JSON.stringify(tests, (_key,value) => {
    if (typeof value === "bigint" || typeof value === "undefined" || typeof value === "function" || typeof value === "number" && !Number.isFinite(value)) throw Error("Non-JSON fixture: "+post.slug);
    return value;
  });
  const first = tree.children.findIndex(n=>n.type==="heading"&&n.depth===2);
  const end = tree.children.findIndex((n,i)=>i>first&&n.type==="heading"&&n.depth<=2);
  const statement = first<0 ? [] : tree.children.slice(first+1,end<0?undefined:end).filter(n=>n.type==="paragraph").slice(0,3).map(flatText);
  const title = post.title.split(":")[0];
  const meta={id:post.slug,title,category:post.topic.split("/").at(-1),difficulty:post.difficulty??"unknown",tags:post.tags,testCount:tests.length,sourceHref:"/posts/"+post.slug,companies:post.companies??[]};
  const record={...meta,statement,summary:post.summary,functionName,initialCode,tests:JSON.parse(serialized),timeoutMs:attrs.timeoutMs??3000};
  writeFileSync(path.join(root,"problems",post.slug+".json"),JSON.stringify(record));
  writeFileSync(path.join(root,"problems",post.slug+".solution.json"),JSON.stringify({solution}));
  problems.push(meta);
}
const ids=new Set(problems.map(p=>p.id));
for(const f of readdirSync(path.join(root,"problems"))) if (!ids.has(f.replace(/(?:\.solution)?\.json$/,""))) rmSync(path.join(root,"problems",f));
problems.sort((a,b)=>Number(a.title.match(/\d+/)?.[0]??0)-Number(b.title.match(/\d+/)?.[0]??0));
writeFileSync(path.join(root,"index.json"),JSON.stringify(problems));
console.log(`Algorithm Lab: ${problems.length} existing problems, ${problems.reduce((n,p)=>n+p.testCount,0)} cases`);
