import { config, cookie, setCookie, sign, verify, random, challenge, ownerSession, sessionName, stateName, safeReturnTo } from "./private-auth.ts";
import type { StudyStore } from "./private-db.ts";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { validSnapshot, MAX_BYTES } from "../src/common/private-study/keys.ts";
// Keep auth cold starts independent of the database driver and private JSON module loading.
const database = (url: string): StudyStore => ({
  async read(owner) { return (await import("./private-db.ts")).database(url).read(owner); },
  async write(owner, revision, data) { return (await import("./private-db.ts")).database(url).write(owner, revision, data); },
});
function recruitingJobs() {
  return JSON.parse(readFileSync(resolve(process.cwd(), "src/features/recruiting/registry/jobs.json"), "utf8"));
}
const security={"Cache-Control":"private, no-store, max-age=0","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"};
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:security});
function redirect(location:string,cookies:string[]=[]){
  const headers=new Headers({...security,Location:location});
  cookies.forEach(value=>headers.append("Set-Cookie",value));
  return new Response(null,{status:303,headers});
}
async function readBody(req:Request) {
  if (!req.headers.get("content-type")?.startsWith("application/json") || !req.body) throw Error("body");
  const reader=req.body.getReader(); const parts:Uint8Array[]=[]; let size=0;
  try { for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>MAX_BYTES+4096)throw Error("size");parts.push(value);} }
  finally { await reader.cancel().catch(()=>{}); }
  return JSON.parse(Buffer.concat(parts).toString("utf8"));
}
export function createHandler(getStore: (url:string)=>StudyStore=database, env:NodeJS.ProcessEnv=process.env, requestFetch:typeof fetch=fetch){
  return async (request:Request):Promise<Response>=>{
    const c=config(env), action=new URL(request.url).searchParams.get("action")??"status";
    const configured=!!c;
    if(!configured || !c) return json({configured:false,authenticated:false,error:"not_configured"},503);
    if(new URL(request.url).origin!==c.origin)return json({error:"wrong_host"},403);
    const page=c.origin+"/private-study", callback=c.origin+"/api/private-study?action=callback";
    try{
      if(request.method==="GET" && action==="status")return json({configured:true,authenticated:ownerSession(request,c),databaseConfigured:!!env.BLOG_DATABASE_URL});
      if(request.method==="GET" && action==="login"){
        const state=random(),verifier=random();
        const returnTo=safeReturnTo(new URL(request.url).searchParams.get("next"));
        const url=new URL("https://github.com/login/oauth/authorize");
        url.search=new URLSearchParams({client_id:c.clientId,redirect_uri:callback,state,code_challenge:challenge(verifier),code_challenge_method:"S256",scope:""}).toString();
        return redirect(url.toString(),[setCookie(stateName,sign({kind:"oauth",sub:state,verifier,returnTo,exp:Date.now()+600000},c.secret),600)]);
      }
      if(request.method==="GET"&&action==="callback"){
        const query=new URL(request.url).searchParams;
        const claims=verify(cookie(request,stateName),c.secret,"oauth");
        const clear=setCookie(stateName,"",0);
        if(!claims?.verifier||claims.sub!==query.get("state")||!query.get("code"))return redirect(page+"?auth=failed",[clear]);
        const tokenRes=await requestFetch("https://github.com/login/oauth/access_token",{method:"POST",headers:{Accept:"application/json","Content-Type":"application/json"},body:JSON.stringify({client_id:c.clientId,client_secret:c.clientSecret,code:query.get("code"),redirect_uri:callback,code_verifier:claims.verifier}),signal:AbortSignal.timeout(10000)});
        const token=await tokenRes.json();
        if(!tokenRes.ok||typeof token.access_token!=="string")return redirect(page+"?auth=failed",[clear]);
        const identity=await requestFetch("https://api.github.com/user",{headers:{Authorization:"Bearer "+token.access_token,Accept:"application/vnd.github+json","User-Agent":"web-dev-study"},signal:AbortSignal.timeout(10000)});
        const user=await identity.json();
        if(!identity.ok||String(user.id)!==c.owner)return redirect(page+"?auth=denied",[clear]);
        return redirect(c.origin+safeReturnTo(claims.returnTo),[clear,setCookie(sessionName,sign({kind:"session",sub:c.owner,exp:Date.now()+8*3600000},c.secret),28800)]);
      }
      if(!ownerSession(request,c))return json({error:"unauthorized"},401);
      if(request.method==="POST"&&request.headers.get("origin")!==c.origin)return json({error:"forbidden_origin"},403);
      if(request.method==="POST"&&action==="logout")return new Response(null,{status:204,headers:{...security,"Set-Cookie":setCookie(sessionName,"",0)}});
      if(request.method==="GET"&&action==="recruiting")return json(recruitingJobs());
      if(action==="snapshot"&&!env.BLOG_DATABASE_URL)return json({error:"database_not_configured"},503);
      if(request.method==="GET"&&action==="snapshot")return json(await getStore(env.BLOG_DATABASE_URL!).read(c.owner));
      if(request.method==="POST"&&action==="snapshot"){
        let body;try{body=await readBody(request);}catch{return json({error:"invalid_body"},400);}
        if(!body||!Number.isSafeInteger(body.revision)||body.revision<0||body.revision>=2147483647||!validSnapshot(body.data))return json({error:"invalid_snapshot"},400);
        const result=await getStore(env.BLOG_DATABASE_URL!).write(c.owner,body.revision,body.data);
        return result?json(result):json({error:"conflict"},409);
      }
      return json({error:"not_found"},404);
    }catch(error){console.error("private-study action failed", error instanceof Error ? error.name : "unknown");return json({error:"service_unavailable"},503);}
  };
}
