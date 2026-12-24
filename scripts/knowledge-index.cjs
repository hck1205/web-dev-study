const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");

function sections(source) {
  const lines = source.split(/\r?\n/);
  const items = [];
  const counts = new Map();
  let fence = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const mark = line.match(/^\s{0,3}(\x60{3,}|~{3,})(.*)$/);
    if (mark) {
      if (!fence) fence = mark[1];
      else if (mark[1][0] === fence[0] && mark[1].length >= fence.length && !mark[2].trim()) fence = null;
      continue;
    }
    if (fence) continue;
    const heading = line.match(/^(#{2,3})\s+(.+?)\s*#*\s*$/);
    if (!heading) continue;
    const title = heading[2].trim();
    if (!title) continue;
    const count = (counts.get(title) || 0) + 1;
    counts.set(title, count);
    items.push({ title, line: i + 1, count });
  }
  return items;
}

function candidatesFor(post, source) {
  const base = "/posts/" + post.slug;
  const aliases = [post.title, ...(post.tags || []), ...(post.keywords || [])];
  const items = sections(source);
  // 제목·반복 등장 횟수 기반 ID: 본문 줄 추가나 순서 변경으로 다른 단위의 ID가 바뀌지 않는다.
  const make = (title, id, heading, line) => ({
    id, title, status: "candidate", kind: "section", topic: post.topic,
    aliases, requires: [], source: { slug: post.slug, href: base, ...(heading ? { heading, line } : {}) }
  });
  return [
    make(post.title + " — 도입 및 전체 맥락", "source:" + post.slug + ":intro"),
    ...items.map(item => {
      const key = createHash("sha256").update(item.title + "\0" + item.count).digest("hex").slice(0, 16);
      return make(item.title, "source:" + post.slug + ":" + key, item.title, item.line);
    })
  ];
}

function practiceCandidates(units, postSet) {
  return units.flatMap(unit => unit.tasks.map((task, index) => {
    const hash = createHash("sha256").update(task).digest("hex").slice(0, 16);
    const sources = (unit.links || []).filter(link => postSet.has(link.slug)).map(link => link.slug);
    return {
      id: "practice:" + unit.id + ":" + hash + ":" + unit.tasks.slice(0, index).filter(t => t === task).length,
      title: task, status: "candidate", kind: "practice", topic: unit.category,
      aliases: [unit.title, unit.category, ...(unit.links || []).map(link => link.label)],
      requires: [], source: { slug: unit.id, href: "/advanced-study", heading: unit.title },
      outcome: task, relatedPosts: sources
    };
  }));
}

function generate(root, posts, reviewed, units = []) {
  const postSet = new Set(posts.map(post => post.slug));
  const candidates = posts.flatMap(post => {
    const file = path.join(root, "src/app/posts", post.slug, "page.mdx");
    if (!fs.existsSync(file)) throw new Error("Missing MDX: " + post.slug);
    return candidatesFor(post, fs.readFileSync(file, "utf8"));
  });
  for (const atom of reviewed) {
    if (!postSet.has(atom.source.slug)) throw new Error("Missing source: " + atom.id);
  }
  const result = [...reviewed, ...candidates, ...practiceCandidates(units, postSet)];
  if (new Set(result.map(atom => atom.id)).size !== result.length) throw new Error("Duplicate atom IDs");
  return result;
}

function writeCatalog(root, registry, result, reviewed) {
  // Keep full catalog out of the Next module graph.
  const publicDir = path.join(root, "public", "knowledge");
  fs.mkdirSync(publicDir, { recursive: true });
  fs.writeFileSync(path.join(publicDir, "atoms.json"), JSON.stringify(result));
  fs.writeFileSync(path.join(registry, "atoms.generated.json"), JSON.stringify(reviewed));
}

if (require.main === module) {
  require("sucrase/register/ts");
  const root = path.join(__dirname, "..");
  const { POSTS } = require(path.join(root, "src/features/posts/registry/posts.ts"));
  const { validateGraph, getRoadmapTargets } = require(path.join(root, "src/features/knowledge/registry/engine.ts"));
  const registry = path.join(root, "src/features/knowledge/registry");
  const readDirectory = name => fs.readdirSync(path.join(registry, name)).filter(file => file.endsWith(".json")).sort().map(file => JSON.parse(fs.readFileSync(path.join(registry, name, file), "utf8")));
  const reviewed = readDirectory("atoms");
  const jobs = require(path.join(root, "src/features/recruiting/registry/jobs.json"));
  const { validateJobs, toRoadmap } = require(path.join(root, "src/features/recruiting/registry/utils.ts"));
  const roles = [...readDirectory("roles"), ...jobs.map(toRoadmap)];
  const units = require(path.join(root, "src/features/advanced-study/registry/units.json"));
  const result = generate(root, POSTS, reviewed, units);
  validateGraph(result);
  const ids = new Set(result.map(atom => atom.id));
  validateJobs(jobs, ids);
  for (const role of roles) {
    if (role.version !== 1 || !Array.isArray(role.requirements) || !Array.isArray(role.targets) || !role.requirementMappings || getRoadmapTargets(role).some(id => !ids.has(id))) throw new Error("Invalid roadmap: " + role.title);
  }
  validateJobs(jobs, new Set(reviewed.map(atom => atom.id)));
  writeCatalog(root, registry, result, reviewed);
  fs.writeFileSync(path.join(registry, "roles.generated.ts"), 'import type { KnowledgeRoadmap } from "./types";\nexport const ROLE_EXAMPLES: KnowledgeRoadmap[] = ' + JSON.stringify(readDirectory("roles")) + ";\n");
  console.log("Knowledge: " + POSTS.length + " posts, " + result.length + " atoms (" + reviewed.length + " reviewed)");
}
module.exports = { sections, candidatesFor, practiceCandidates, generate, writeCatalog };
