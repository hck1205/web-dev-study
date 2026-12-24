import { allowedKey, validSnapshot, type Snapshot } from "./keys";
export type CloudRecord={data:Snapshot;revision:number;updatedAt:string|null};
type Marker={revision:number;hash:string};
const markerKey="web-dev-study:private-sync:v1";
export function localSnapshot():Snapshot{
  const result:Snapshot={};
  const keys=Array.from({length:localStorage.length},(_,i)=>localStorage.key(i)).filter((key):key is string=>!!key&&allowedKey(key)).sort();
  for(const key of keys){const value=localStorage.getItem(key);if(value!==null)result[key]=value;}
  return result;
}
export async function hash(data:Snapshot){
  const ordered=Object.fromEntries(Object.entries(data).sort(([a],[b])=>a.localeCompare(b)));
  const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(ordered)));
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("");
}
export function marker():Marker|null {try{const value=JSON.parse(localStorage.getItem(markerKey)||"null");return value&&Number.isSafeInteger(value.revision)&&value.revision>=0&&typeof value.hash==="string"?value:null;}catch{return null;}}
export function mark(value:Marker){localStorage.setItem(markerKey,JSON.stringify(value));}
export function disconnect(){localStorage.removeItem(markerKey);}
export async function api(action:string,body?:unknown){
  const response=await fetch("/api/private-study?action="+action,{credentials:"same-origin",cache:"no-store",...(body===undefined?{}:{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)})});
  if(!response.ok){const error=Error("서버 요청 실패 ("+response.status+")");Object.assign(error,{status:response.status});throw error;}
  return response.status===204?null:response.json();
}
export async function cloud():Promise<CloudRecord>{const r=await api("snapshot");if(!validSnapshot(r.data)||!Number.isSafeInteger(r.revision))throw Error("서버 기록의 형식이 올바르지 않습니다.");return r;}
export async function upload(revision:number,data:Snapshot):Promise<CloudRecord>{
  if(!validSnapshot(data))throw Error("학습 데이터의 크기(1MB) 또는 형식 제한을 초과했습니다. 기존 기록은 삭제하지 않았습니다.");
  return api("snapshot",{revision,data});
}
export function replaceLocal(data:Snapshot){
  if(!validSnapshot(data))throw Error("잘못된 데이터");
  const backup=localSnapshot();
  try{
    for(const key of Object.keys(backup))if(!(key in data))localStorage.removeItem(key);
    for(const [key,value] of Object.entries(data))localStorage.setItem(key,value);
  }catch(error){
    // Roll back best-effort; caller will not advance the cloud revision.
    for(const key of Object.keys(data))if(!(key in backup))localStorage.removeItem(key);
    for(const [key,value] of Object.entries(backup))localStorage.setItem(key,value);
    throw error;
  }
}
