import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { composeRoadmap, validateGraph, findAtoms, getRoadmapTargets } from "../src/features/knowledge/registry/engine.ts";
const require = createRequire(import.meta.url);
const { sections, candidatesFor, practiceCandidates } = require("./knowledge-index.cjs");
const atom = (id, requires = []) => ({id, title:id, status:"reviewed", kind:"concept", topic:"web", aliases:[], requires, source:{slug:id,href:"/posts/"+id},summary:"summary",outcome:"outcome"});
test("prerequisites are topologically sorted, shared knowledge deduplicated", () => {
  const atoms = [atom("a"), atom("b",["a"]), atom("c",["a","b"]), atom("d",["a"])];
  validateGraph(atoms);
  const plan=composeRoadmap(atoms,["c","d","b"]);
  assert.deepEqual(plan.map(x=>x.atom.id),["a","b","c","d"]);
  assert.equal(plan[0].role,"prerequisite");
  assert.equal(plan[1].role,"target");
});
test("invalid graphs fail closed", () => {
  assert.throws(()=>validateGraph([atom("a"),atom("a")]),/Duplicate/);
  assert.throws(()=>validateGraph([atom("a",["missing"])]),/Missing/);
  assert.throws(()=>validateGraph([atom("a",["b"]),atom("b",["a"])]),/cycle/);
  assert.throws(()=>composeRoadmap([atom("a")],["missing"]),/Unknown/);
});
test("heading scanner ignores fenced code and handles repeats", () => {
  const fence=String.fromCharCode(96).repeat(3);
  const src=["Intro","## A",fence+"js","## fake",fence,"### A","## B"].join("\n");
  assert.deepEqual(sections(src).map(x=>[x.title,x.count]),[["A",1],["A",2],["B",1]]);
  const post={slug:"demo",title:"Demo",topic:"web",tags:["React"]};
  const original=candidatesFor(post,src);
  const changed=candidatesFor(post,"Added line\n"+src);
  assert.deepEqual(original.map(x=>x.id),changed.map(x=>x.id));
  assert.equal(original.length,4);
  assert.equal(candidatesFor(post,"only intro").length,1);
});
test("explicit matching avoids guessing missing skills", () => {
  const rows=[{...atom("a"),title:"React rendering",aliases:["React"]},atom("b")];
  assert.equal(findAtoms(rows,"react")[0].id,"a");
  assert.deepEqual(findAtoms(rows,"unrecognized"),[]);
  assert.deepEqual(findAtoms(rows,"react unknown"),[]);
});

test("requirement mappings combine with manual goals without duplicating atoms", () => {
  assert.deepEqual(getRoadmapTargets({targets:["b"],requirements:["React","HTTP"],requirementMappings:{React:["a","b"],HTTP:["c"],obsolete:["d"]}}),["b","a","c"]);
});

test("advanced study tasks can be composed as independently referenced practice candidates", () => {
  const rows=practiceCandidates([{id:"demo",title:"Demo",category:"FE",tasks:["measure","explain"],links:[{slug:"p",label:"Post"}]}],new Set(["p"]));
  assert.equal(rows.length,2);
  assert.equal(rows[0].kind,"practice");
  assert.deepEqual(rows[0].relatedPosts,["p"]);
});

import { getJobStatus, toRoadmap, validateJobs } from "../src/features/recruiting/registry/utils.ts";
import { readFileSync, readdirSync } from "node:fs";
const jobs = JSON.parse(readFileSync(new URL("../src/features/recruiting/registry/jobs.json", import.meta.url), "utf8"));
const atomDir = new URL("../src/features/knowledge/registry/atoms/", import.meta.url);
const curated = readdirSync(atomDir).filter(name => name.endsWith(".json")).map(name => JSON.parse(readFileSync(new URL(name, atomDir), "utf8")));
test("every recruiting record maps to valid curated atoms and composes a roadmap", () => {
  validateGraph(curated);
  validateJobs(jobs, new Set(curated.map(atom => atom.id)));
  for (const job of jobs) {
    const plan = composeRoadmap(curated, getRoadmapTargets(toRoadmap(job)));
    assert.ok(plan.length > 0, job.id);
    assert.equal(new Set(plan.map(x=>x.atom.id)).size, plan.length);
  }
});
test("deadline expiry uses exact KST timestamp; unknown and unresolved remain separate", () => {
  const job = jobs.find(x=>x.id==="naver-healthcare-fe");
  assert.equal(getJobStatus(job, Date.parse("2027-01-31T09:59:59+09:00")), "scheduled");
  assert.equal(getJobStatus(job, Date.parse("2027-01-31T10:00:00+09:00")), "closed");
  assert.equal(getJobStatus(jobs.find(x=>x.id==="sk-digital-twin"), 0), "closed");
  assert.equal(getJobStatus(jobs.find(x=>x.id==="tesla-study-archive"), Date.now()), "archive");
  assert.equal(getJobStatus(jobs.find(x=>x.id==="apple-bpr-fe"), Date.now()), "unknown");
  assert.equal(getJobStatus(jobs.find(x=>x.id==="cj-axlab-fe"), Date.now()), "rolling");
});

test("full catalog is a static asset, while the generated import contains reviewed atoms only", () => {
  const { writeCatalog } = require("./knowledge-index.cjs");
  const fs = require("node:fs");
  const path = require("node:path");
  const root = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "knowledge-test-"));
  try {
    const registry = path.join(root, "registry");
    fs.mkdirSync(registry);
    const reviewed = [atom("reviewed")];
    const candidate = {...atom("candidate"),status:"candidate"};
    writeCatalog(root, registry, [...reviewed, candidate], reviewed);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(registry,"atoms.generated.json"),"utf8")),reviewed);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(root,"public/knowledge/atoms.json"),"utf8")),[...reviewed,candidate]);
  } finally { fs.rmSync(root,{recursive:true,force:true}); }
});
