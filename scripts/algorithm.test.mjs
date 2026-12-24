import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { execFileSync } from "node:child_process";

execFileSync(process.execPath, ["scripts/algorithm-index.mjs"], { stdio: "inherit" });
const json = path => JSON.parse(readFileSync("public/algorithm-data/"+path, "utf8"));
const catalog = json("index.json");
const source = readFileSync("public/runtime/algorithm.html","utf8").match(/<script type="text\/plain" id="worker-source">([\s\S]*?)<\/script>/)[1];
function execute(data) {
  let output;
  const self={postMessage:result=>{output=result;}};
  const context=vm.createContext({self,performance,structuredClone,data});
  vm.runInContext(source,context);
  vm.runInContext("self.onmessage({data})",context,{timeout:5000});
  return output;
}
test("all catalog problems have valid reference implementations and cases",()=>{
  assert.ok(catalog.length>=178);
  const seen=new Set();
  for (const meta of catalog) {
    assert.ok(!seen.has(meta.id),meta.id);seen.add(meta.id);
    const problem=json("problems/"+meta.id+".json");
    assert.equal(problem.tests.length,meta.testCount,meta.id);
    assert.ok(problem.tests.length>0,meta.id);
    const solution=json("problems/"+meta.id+".solution.json");
    const result=execute({code:solution.solution,functionName:problem.functionName,tests:problem.tests});
    assert.equal(result.status,"done",meta.id);
    assert.ok(result.tests.every(t=>t.pass),meta.id);
  }
});
test("execution reports missing functions, failed assertions, runtime errors and console output",()=>{
  assert.equal(execute({code:"function other() {}",functionName:"f",tests:[]}).status,"error");
  const result=execute({code:"function f(x){console.log(x);if(x===2)throw Error('bad');return x}",functionName:"f",tests:[{args:[1],expected:2},{args:[2],expected:2}]});
  assert.equal(result.status,"done");
  assert.equal(result.tests[0].pass,false);
  assert.match(result.tests[1].error,/bad/);
  assert.deepEqual(Array.from(result.logs),["1","2"]);
});
