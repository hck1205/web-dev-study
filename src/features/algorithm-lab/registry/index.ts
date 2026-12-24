import type { Problem, ProblemMeta, ProgressMap, MockSession } from "./types";
export type { Problem, ProblemMeta, Progress, ProgressMap, MockSession } from "./types";
export const progressKey="web-dev-study:algorithm-progress:v1";
export const mockKey="web-dev-study:algorithm-mock:v1";
export const categoryLabel=(key:string)=>key.split("-").map(word=>word.charAt(0).toUpperCase()+word.slice(1)).join(" ");
export function readStorage<T>(key:string,fallback:T):T { try { const raw=localStorage.getItem(key);return raw ? JSON.parse(raw) as T : fallback; }catch{return fallback;} }
export function writeStorage(key:string,value:unknown):boolean {try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}}
export function getProgress():ProgressMap {const value=readStorage<ProgressMap>(progressKey,{});return value&&typeof value==="object"&&!Array.isArray(value)?value:{};}
export function getMock():MockSession|null {
  const x=readStorage<MockSession|null>(mockKey,null);
  return x&&Array.isArray(x.ids)&&Array.isArray(x.completed)&&Number.isFinite(x.deadline)?x:null;
}
async function get<T>(path:string,signal?:AbortSignal):Promise<T>{
  const response=await fetch(path,{signal});if(!response.ok)throw Error("데이터를 불러오지 못했습니다.");return response.json() as Promise<T>;
}
export const loadCatalog=(signal?:AbortSignal)=>get<ProblemMeta[]>("/algorithm-data/index.json",signal);
export const loadProblem=(id:string,signal?:AbortSignal)=>get<Problem>("/algorithm-data/problems/"+encodeURIComponent(id)+".json",signal);
export const loadSolution=(id:string,signal?:AbortSignal)=>get<{solution:string}>("/algorithm-data/problems/"+encodeURIComponent(id)+".solution.json",signal);
export const scratch:Problem={id:"scratch", title:"자유 코드 실행", category:"scratch",difficulty:"unknown",tags:[],testCount:0,sourceHref:"",companies:[],statement:["자유롭게 코드를 작성하고 console.log로 실행 결과를 확인하세요."],summary:"",initialCode:'console.log("Hello, Algorithm Lab!");',tests:[],timeoutMs:3000};
