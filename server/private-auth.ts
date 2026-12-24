import { createHmac, randomBytes, timingSafeEqual, createHash } from "node:crypto";
type Claims = { kind: "session" | "oauth"; sub: string; exp: number; verifier?: string };
export type Config = { origin: string; owner: string; clientId: string; clientSecret: string; secret: string };
export function config(env = process.env): Config | null {
  const { APP_ORIGIN, ALLOWED_GITHUB_USER_ID, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, AUTH_SECRET } = env;
  if (!APP_ORIGIN || !ALLOWED_GITHUB_USER_ID || !/^\d+$/.test(ALLOWED_GITHUB_USER_ID) || !GITHUB_CLIENT_ID || !GITHUB_CLIENT_SECRET || !AUTH_SECRET || AUTH_SECRET.length < 32) return null;
  try { const u = new URL(APP_ORIGIN); if (u.protocol !== "https:" || u.origin !== APP_ORIGIN) return null; } catch { return null; }
  return {origin:APP_ORIGIN,owner:ALLOWED_GITHUB_USER_ID,clientId:GITHUB_CLIENT_ID,clientSecret:GITHUB_CLIENT_SECRET,secret:AUTH_SECRET};
}
const encode = (v: string | Buffer) => Buffer.from(v).toString("base64url");
export const random = () => randomBytes(32).toString("base64url");
export const challenge = (v: string) => createHash("sha256").update(v).digest("base64url");
export function sign(claims: Claims, secret: string) {
  const body=encode(JSON.stringify(claims));
  return body+"."+createHmac("sha256",secret).update(body).digest("base64url");
}
export function verify(token: string | undefined, secret: string, kind: Claims["kind"]): Claims | null {
  if (!token || token.length>4096) return null;
  const [body, sig, extra]=token.split(".");
  if (!body || !sig || extra!==undefined) return null;
  const expected=createHmac("sha256",secret).update(body).digest();
  try {
    const signature=Buffer.from(sig,"base64url");
    if (signature.length!==expected.length || !timingSafeEqual(signature,expected)) return null;
    const claims=JSON.parse(Buffer.from(body,"base64url").toString("utf8")) as Claims;
    return claims.kind===kind && typeof claims.sub==="string" && Number.isFinite(claims.exp) && claims.exp>Date.now() ? claims : null;
  } catch { return null; }
}
export const sessionName="__Host-study-session";
export const stateName="__Host-study-oauth";
export function cookie(request: Request, name: string) {
  return request.headers.get("cookie")?.split(";").map(v=>v.trim()).find(v=>v.startsWith(name+"="))?.slice(name.length+1);
}
export const setCookie=(name:string,value:string,maxAge:number)=>`${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
export function ownerSession(request: Request,c:Config) {
  return verify(cookie(request,sessionName),c.secret,"session")?.sub===c.owner;
}
