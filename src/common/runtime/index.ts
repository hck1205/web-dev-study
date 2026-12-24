import type { PlaygroundLanguage, RunResult, TestCase } from "./types";
export type { PlaygroundLanguage, RunResult, TestCase, TestResult } from "./types";

export async function toJavaScript(code: string, language: PlaygroundLanguage) {
  if (language === "javascript") return code;
  const { transform } = await import("sucrase");
  return transform(code, { transforms: ["typescript"], disableESTransforms: true }).code;
}

export function runInWorker(code: string, functionName: string | undefined, tests: TestCase[], timeoutMs: number, signal?: AbortSignal): Promise<RunResult> {
  if (functionName && !/^[A-Za-z_$][\w$]*$/.test(functionName)) return Promise.resolve({status:"error",message:"올바르지 않은 함수 이름",logs:[]});
  if (signal?.aborted) return Promise.resolve({status:"cancelled",logs:[]});
  return new Promise(resolve => {
    const frame=document.createElement("iframe");
    frame.sandbox.add("allow-scripts");
    frame.hidden=true;
    frame.title="Isolated code runtime";
    frame.setAttribute("aria-hidden","true");
    frame.src="/runtime/algorithm.html";
    const id=crypto.randomUUID();
    let done=false;
    let timer=0;
    const finish=(result:RunResult)=>{
      if(done)return;
      done=true; window.clearTimeout(timer);
      window.removeEventListener("message",onMessage);
      signal?.removeEventListener("abort",abort);
      frame.remove();
      resolve(result);
    };
    const abort=()=>finish({status:"cancelled",logs:[]});
    const onMessage=(event:MessageEvent)=>{
      if(event.source!==frame.contentWindow || event.origin!=="null")return;
      if(event.data?.type==="runtime-ready"){
        window.clearTimeout(timer);
        timer=window.setTimeout(()=>finish({status:"timeout",logs:[]}),Math.max(100,timeoutMs)+500);
        frame.contentWindow?.postMessage({type:"execute",id,code,functionName,tests,timeoutMs},"*");
      } else if(event.data?.type==="runtime-result"&&event.data.id===id) finish(event.data.result as RunResult);
    };
    window.addEventListener("message",onMessage);
    signal?.addEventListener("abort",abort,{once:true});
    timer=window.setTimeout(()=>finish({status:"error",message:"실행 환경을 불러오지 못했습니다.",logs:[]}),10000);
    document.body.appendChild(frame);
  });
}
export const formatMs = (ms:number)=>(ms<1?"<1ms":`${ms.toFixed(ms<10?1:0)}ms`);
