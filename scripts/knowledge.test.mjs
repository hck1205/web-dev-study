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
