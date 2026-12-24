import test from "node:test";
import assert from "node:assert/strict";
import { createHandler } from "../server/private-handler.ts";
import { sign,sessionName,stateName } from "../server/private-auth.ts";
const env={BLOG_APP_ORIGIN:"https://example.test",BLOG_ALLOWED_GITHUB_USER_ID:"16378470",BLOG_GITHUB_CLIENT_ID:"fake",BLOG_GITHUB_CLIENT_SECRET:"fake",BLOG_AUTH_SECRET:"x".repeat(64),BLOG_DATABASE_URL:"postgresql://fake"};
const base=env.BLOG_APP_ORIGIN+"/api/private-study";
const session=sign({kind:"session",sub:env.BLOG_ALLOWED_GITHUB_USER_ID,exp:Date.now()+60000},env.BLOG_AUTH_SECRET);
const headers={cookie:sessionName+"="+session,origin:env.BLOG_APP_ORIGIN,"content-type":"application/json"};
const req=(action,options)=>new Request(base+"?action="+action,options);
function memory(){
  let record={data:{},revision:0,updatedAt:null},calls=0;
  return {get calls(){return calls},async read(owner){calls++;assert.equal(owner,env.BLOG_ALLOWED_GITHUB_USER_ID);return record;},async write(owner,revision,data){calls++;assert.equal(owner,env.BLOG_ALLOWED_GITHUB_USER_ID);if(revision!==record.revision)return null;return record={data,revision:revision+1,updatedAt:new Date().toISOString()};}};
}
test("no credentials, invalid sessions, other owner and expired sessions fail closed without DB access",async()=>{
  const store=memory(), handler=createHandler(()=>store,env);
  assert.equal((await createHandler(()=>store,{})(req("snapshot"))).status,503);
  for(const cookie of ["",sessionName+"="+session+"x",sessionName+"="+sign({kind:"session",sub:"999",exp:Date.now()+60000},env.BLOG_AUTH_SECRET),sessionName+"="+sign({kind:"session",sub:env.BLOG_ALLOWED_GITHUB_USER_ID,exp:Date.now()-1},env.BLOG_AUTH_SECRET)]){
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
  id=Number(env.BLOG_ALLOWED_GITHUB_USER_ID);
  const success=await callback(state);assert.equal(success.headers.get("location"),env.BLOG_APP_ORIGIN+"/private-study");
  const sessionCookie=success.headers.getSetCookie().find(v=>v.startsWith(sessionName+"="));
  assert.match(sessionCookie,/HttpOnly; Secure; SameSite=Lax/);
  assert.equal((await handler(req("status",{headers:{cookie:sessionCookie.split(";")[0]}}))).status,200);
});

test('unprefixed variables never activate the private API', async()=>{
  const legacy=Object.fromEntries(Object.entries(env).map(([key,value])=>[key.replace(/^BLOG_/,''),value]));
  const store=memory();
  const response=await createHandler(()=>store,legacy)(req('status'));
  assert.equal(response.status,503);
  assert.equal(store.calls,0);
});

test("recruiting data is only returned to current owner and is never cacheable", async()=>{
  const store=memory(),handler=createHandler(()=>store,env);
  for(const cookie of ["",sessionName+"="+session+"x",sessionName+"="+sign({kind:"session",sub:"999",exp:Date.now()+60000},env.BLOG_AUTH_SECRET),sessionName+"="+sign({kind:"session",sub:env.BLOG_ALLOWED_GITHUB_USER_ID,exp:Date.now()-1000},env.BLOG_AUTH_SECRET)]){
    const r=await handler(req("recruiting",{headers:{cookie}}));
    assert.equal(r.status,401);assert.deepEqual(await r.json(),{error:"unauthorized"});
  }
  const r=await handler(req("recruiting",{headers}));
  assert.equal(r.status,200);assert.match(r.headers.get("cache-control"),/no-store/);
  const jobs=await r.json();assert.ok(jobs.length>0);assert.ok(jobs.every(j=>j.id&&j.requirements));
  assert.equal(store.calls,0);
});
test("OAuth only returns to allowlisted recruiting pages",async()=>{
  const fetcher=async(url)=>Response.json(url.endsWith("access_token")?{access_token:"fake"}:{id:Number(env.BLOG_ALLOWED_GITHUB_USER_ID)});
  const handler=createHandler(()=>memory(),env,fetcher);
  for(const [next,expected] of [["/recruiting/test-role","/recruiting/test-role"],["//evil.test","/private-study"],["https://evil.test","/private-study"]]){
    const login=await handler(req("login&next="+encodeURIComponent(next)));
    const state=new URL(login.headers.get("location")).searchParams.get("state");
    const cookie=login.headers.get("set-cookie").split(";")[0];
    const result=await handler(req("callback&code=fake&state="+state,{headers:{cookie}}));
    assert.equal(result.headers.get("location"),env.BLOG_APP_ORIGIN+expected);
  }
});

test("OAuth and recruiting authentication work even before Neon is configured", async()=>{
  const { BLOG_DATABASE_URL: unused, ...authEnv }=env;
  const handler=createHandler(()=>{throw Error("unexpected DB access")},authEnv);
  const status=await handler(req("status"));
  assert.equal(status.status,200);
  assert.deepEqual(await status.json(),{configured:true,authenticated:false,databaseConfigured:false});
  assert.equal((await handler(req("login"))).status,303);
  assert.equal((await handler(req("recruiting",{headers}))).status,200);
  assert.equal((await handler(req("snapshot",{headers}))).status,503);
});

test("standalone Vercel Node adapter preserves OAuth state cookies, redirects and JSON responses",async()=>{
  const { createNodeHandler }=await import("../server/node-handler.ts");
  const { createServer, request }=await import("node:http");
  const store=memory();
  const handler=createHandler(()=>store,env);
  const server=createServer(createNodeHandler(handler));
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const send=(action,method="GET",body)=>new Promise((resolve,reject)=>{
    const r=request({hostname:"127.0.0.1",port:server.address().port,path:"/api/private-study?action="+action,method,headers:{...headers,host:"example.test"}},response=>{
      const parts=[];response.on("data",part=>parts.push(part));response.on("end",()=>resolve({status:response.statusCode,headers:response.headers,body:Buffer.concat(parts).toString()}));
    });r.on("error",reject);r.end(body);
  });
  try{
    const status=await send("status");assert.equal(status.status,200);assert.equal(JSON.parse(status.body).authenticated,true);
    const login=await send("login");assert.equal(login.status,303);assert.match(login.headers.location,/github.com\/login\/oauth\/authorize/);assert.match(login.headers["set-cookie"][0],/HttpOnly; Secure; SameSite=Lax/);
    const post=await send("snapshot","POST",JSON.stringify({revision:0,data:{bookmarks:"[]"}}));assert.equal(post.status,200);assert.equal(JSON.parse(post.body).revision,1);
    const logout=await send("logout","POST","{}");assert.equal(logout.status,204);assert.match(logout.headers["set-cookie"][0],/Max-Age=0/);
  }finally{await new Promise(resolve=>server.close(resolve));}
});
