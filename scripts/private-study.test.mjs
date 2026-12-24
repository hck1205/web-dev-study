import test from "node:test";
import assert from "node:assert/strict";
import { createHandler } from "../server/private-handler.ts";
import { sign,sessionName,stateName } from "../server/private-auth.ts";
const env={APP_ORIGIN:"https://example.test",ALLOWED_GITHUB_USER_ID:"16378470",GITHUB_CLIENT_ID:"fake",GITHUB_CLIENT_SECRET:"fake",AUTH_SECRET:"x".repeat(64),DATABASE_URL:"postgresql://fake"};
const base=env.APP_ORIGIN+"/api/private-study";
const session=sign({kind:"session",sub:env.ALLOWED_GITHUB_USER_ID,exp:Date.now()+60000},env.AUTH_SECRET);
const headers={cookie:sessionName+"="+session,origin:env.APP_ORIGIN,"content-type":"application/json"};
const req=(action,options)=>new Request(base+"?action="+action,options);
function memory(){
  let record={data:{},revision:0,updatedAt:null},calls=0;
  return {get calls(){return calls},async read(owner){calls++;assert.equal(owner,env.ALLOWED_GITHUB_USER_ID);return record;},async write(owner,revision,data){calls++;assert.equal(owner,env.ALLOWED_GITHUB_USER_ID);if(revision!==record.revision)return null;return record={data,revision:revision+1,updatedAt:new Date().toISOString()};}};
}
test("no credentials, invalid sessions, other owner and expired sessions fail closed without DB access",async()=>{
  const store=memory(), handler=createHandler(()=>store,env);
  assert.equal((await createHandler(()=>store,{})(req("snapshot"))).status,503);
  for(const cookie of ["",sessionName+"="+session+"x",sessionName+"="+sign({kind:"session",sub:"999",exp:Date.now()+60000},env.AUTH_SECRET),sessionName+"="+sign({kind:"session",sub:env.ALLOWED_GITHUB_USER_ID,exp:Date.now()-1},env.AUTH_SECRET)]){
    assert.equal((await handler(req("snapshot",{headers:{cookie}}))).status,401);
    assert.equal((await handler(req("snapshot",{method:"POST",headers:{...headers,cookie},body:JSON.stringify({revision:0,data:{}})}))).status,401);
  }
  assert.equal(store.calls,0);
});
test("cross-origin mutation blocked, allowlist validation, stale writes rejected",async()=>{
  const store=memory(),handler=createHandler(()=>store,env);
  const post=(data,revision=0,h=headers)=>handler(req("snapshot",{method:"POST",headers:h,body:JSON.stringify({revision,data})}));
  assert.equal((await post({"bookmarks":"[]"},0,{...headers,origin:"https://evil.test"})).status,403);
  assert.equal((await post({"access_token":"\"secret\""})).status,400);
  assert.equal((await post({"bookmarks":"not json"})).status,400);
  assert.equal(store.calls,0);
  const result=await post({"bookmarks":"[]","web-dev-study:algorithm-draft:leetcode-two-sum:typescript":"\"function twoSum(){}\""});
  assert.equal(result.status,200);assert.equal((await result.json()).revision,1);
  assert.equal((await post({"bookmarks":"[]"})).status,409);
  const read=await handler(req("snapshot",{headers}));
  assert.equal(read.headers.get("cache-control"),"private, no-store, max-age=0");
  assert.equal((await read.json()).revision,1);
  assert.equal((await handler(req("logout",{method:"POST",headers,body:"{}"}))).status,204);
});
test("GitHub OAuth callback requires state/PKCE and exact owner ID",async()=>{
  let id=999, calls=0;
  const fetcher=async(url,options)=>{calls++;if(url.endsWith("access_token")){assert.ok(JSON.parse(options.body).code_verifier);return Response.json({access_token:"fake"});}return Response.json({id});};
  const handler=createHandler(()=>memory(),env,fetcher);
  const login=await handler(req("login"));
  assert.equal(login.status,303);
  const url=new URL(login.headers.get("location")), state=url.searchParams.get("state");
  assert.equal(url.searchParams.get("code_challenge_method"),"S256");
  const cookie=login.headers.get("set-cookie").split(";")[0];
  assert.ok(cookie.startsWith(stateName+"="));
  const callback=(s)=>handler(new Request(base+"?action=callback&code=fake&state="+s,{headers:{cookie}}));
  assert.match((await callback("wrong")).headers.get("location"),/auth=failed/);
  assert.equal(calls,0);
  const denied=await callback(state);assert.match(denied.headers.get("location"),/auth=denied/);assert.ok(!denied.headers.get("set-cookie").includes(sessionName));
  id=Number(env.ALLOWED_GITHUB_USER_ID);
  const success=await callback(state);assert.equal(success.headers.get("location"),env.APP_ORIGIN+"/private-study");
  const sessionCookie=success.headers.getSetCookie().find(v=>v.startsWith(sessionName+"="));
  assert.match(sessionCookie,/HttpOnly; Secure; SameSite=Lax/);
  assert.equal((await handler(req("status",{headers:{cookie:sessionCookie.split(";")[0]}}))).status,200);
});
