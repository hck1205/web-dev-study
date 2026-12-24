import { useCallback, useEffect, useRef, useState } from "react";
import { useCodeEditor } from "@/common/components/mdx/code-playground/hooks/use-code-editor";
import { formatMs, runInWorker, toJavaScript, type PlaygroundLanguage, type RunResult, type TestCase } from "@/common/runtime";
import { loadSolution, readStorage, writeStorage, categoryLabel, type Problem, type Progress } from "../registry";

type Mode="sample"|"submit"|"custom";
const show=(value:unknown)=>JSON.stringify(value)??"undefined";
function parseCustom(text:string):TestCase[]{
  const value:unknown=JSON.parse(text);
  if(!Array.isArray(value)||value.length===0||value.length>30||!value.every(t=>t&&Array.isArray(t.args)&&Object.hasOwn(t,"expected")&&[undefined,"exact","unordered"].includes(t.compare)))throw Error('배열 형식의 테스트가 필요합니다: [{"args":[...],"expected": ...}]');
  return value;
}
export function ProblemWorkspace({problem,progress,examActive,examExpired,onRecord}:{problem:Problem;progress?:Progress;examActive:boolean;examExpired:boolean;onRecord:(run:RunResult,assisted:boolean)=>void}){
  const [language,setLanguage]=useState<PlaygroundLanguage>(()=>readStorage("web-dev-study:algorithm-language","typescript"));
  return <Workspace key={problem.id+":"+language} {...{problem,progress,examActive,examExpired,onRecord,language}} onLanguage={lang=>{writeStorage("web-dev-study:algorithm-language",lang);setLanguage(lang);}}/>;
}
function Workspace({problem,progress,examActive,examExpired,onRecord,language,onLanguage}:{problem:Problem;progress?:Progress;examActive:boolean;examExpired:boolean;onRecord:(result:RunResult,assisted:boolean)=>void;language:PlaygroundLanguage;onLanguage:(lang:PlaygroundLanguage)=>void}){
  const isScratch=problem.id==="scratch";
  const draftKey="web-dev-study:algorithm-draft:"+problem.id+":"+language;
  const draftRef=useRef(readStorage(draftKey,problem.initialCode));
  const [result,setResult]=useState<RunResult|null>(null);
  const [mode,setMode]=useState<Mode>("sample");
  const [running,setRunning]=useState(false);
  const busy=useRef(false);
  const controller=useRef<AbortController|null>(null);
  const alive=useRef(true);
  const [saved,setSaved]=useState(true);
  const [custom,setCustom]=useState(()=>JSON.stringify(problem.tests.slice(0,1),null,2));
  const [solution,setSolution]=useState("");
  const assistanceKey="web-dev-study:algorithm-assisted:"+problem.id;
  const [assisted,setAssisted]=useState(()=>readStorage(assistanceKey,false));
  const [solutionError,setSolutionError]=useState("");
  const solutionBusy=useRef(false);
  const getDoc=useRef(()=>draftRef.current);
  useEffect(()=>{alive.current=true;return()=>{alive.current=false;controller.current?.abort();};},[]);
  const run=useCallback(async(next:Mode)=>{
    if(busy.current||examExpired)return;
    let tests=next==="sample"?problem.tests.slice(0,2):problem.tests;
    if(next==="custom"){try{if(custom.length>100000)throw Error("입력은 100KB 이하로 제한합니다.");tests=parseCustom(custom);}catch(e){setResult({status:"error",message:String(e),logs:[]});setMode(next);return;}}
    if(isScratch)tests=[];
    busy.current=true;setRunning(true);setResult(null);setMode(next);
    const abort=new AbortController();controller.current=abort;
    try{
      const source=getDoc.current();
      if(source.length>200000)throw Error("코드 길이는 200KB 이하로 제한합니다.");
      const code=await toJavaScript(source,language);
      const output=await runInWorker(code,problem.functionName,tests,problem.timeoutMs,abort.signal);
      if(alive.current){setResult(output);if(next==="submit"&&!isScratch&&output.status!=="cancelled")onRecord(output,assisted);}
    }catch(e){if(alive.current){const output:RunResult={status:"error",message:String(e),logs:[]};setResult(output);if(next==="submit"&&!isScratch)onRecord(output,assisted);}}
    finally{busy.current=false;if(alive.current)setRunning(false);}
  },[problem,language,custom,examExpired,isScratch,onRecord,assisted]);
  const editor=useCodeEditor({initialDoc:draftRef.current,language,onRun:()=>void run("sample"),onChange:code=>{draftRef.current=code;setSaved(writeStorage(draftKey,code));}});
  getDoc.current=editor.getDoc;
  const reset=()=>{editor.setDoc(problem.initialCode);setResult(null);};
  async function reveal(){
    if(solutionBusy.current||examActive)return;
    solutionBusy.current=true;setSolutionError("");
    try{const response=await loadSolution(problem.id);if(alive.current){setSolution(response.solution);setAssisted(true);writeStorage(assistanceKey,true);}}
    catch(e){if(alive.current)setSolutionError(String(e));}finally{solutionBusy.current=false;}
  }
  const passed=result?.status==="done"?result.tests.filter(t=>t.pass).length:0;
  return <div className="lab-workspace">
    <section className="lab-panel lab-problem" aria-label="문제 설명">
      <div className="lab-actions"><span className="lab-badge" data-difficulty={problem.difficulty}>{problem.difficulty}</span><span className="lab-muted">{categoryLabel(problem.category)}</span>{progress?.solved&&<span className="lab-pass">✓ 해결</span>}</div>
      <h2>{problem.title}</h2>
      {problem.statement.map((p,i)=><p className="lab-prompt" key={i}>{p}</p>)}
      {!isScratch&&<>
        <p className="lab-muted">기존 학습 글에서 발췌한 문제 맥락입니다. 일부 설명에는 풀이 힌트가 포함될 수 있습니다.</p>
        <div><strong>실행 함수</strong><pre>{problem.functionName}</pre></div>
        <h3>샘플 테스트</h3>
        {problem.tests.slice(0,2).map((test,i)=><div key={i} className="lab-example">
          <strong>{test.label||"예제 "+(i+1)}</strong><span className="lab-muted">입력 (함수 인자 배열)</span><pre>{show(test.args)}</pre>
          <span className="lab-muted">기대값</span><pre>{show(test.expected)}</pre>
          {test.compare==="unordered"&&<span className="lab-muted">배열 순서 무시</span>}
        </div>)}
        <span className="lab-muted">전체 테스트 {problem.tests.length}개 · 실행 제한 {problem.timeoutMs}ms · 기기별 소요 시간 차이 있음</span>
        {!examActive&&<details><summary>풀이 힌트 및 학습 원문</summary><p className="lab-prompt">{problem.summary}</p><a href={problem.sourceHref} target="_blank" rel="noreferrer">기존 스터디 글에서 풀이 보기 ↗</a></details>}
      </>}
    </section>
    <section className="lab-panel lab-code" aria-label="코드 실행 환경">
      <div className="lab-actions"><strong>코드 편집기</strong><div style={{flex:1}}/><select aria-label="언어" value={language} disabled={running} onChange={e=>onLanguage(e.target.value as PlaygroundLanguage)}><option value="javascript">JavaScript</option><option value="typescript">TypeScript</option></select><button disabled={running} onClick={reset}>초기화</button></div>
      <div className="lab-editor" ref={editor.containerRef}>{!editor.ready&&<pre>{editor.pendingDoc}</pre>}</div>
      <div className="lab-actions"><span className="lab-muted">{saved?"자동 저장 · 이 브라우저":"저장 실패 · 코드 복사 권장"}</span><div style={{flex:1}}/>
        {running?<button onClick={()=>controller.current?.abort()}>실행 중지</button>:<><button disabled={examExpired||!editor.ready} onClick={()=>void run("sample")}>Run · 샘플</button>{!isScratch&&<button className="lab-primary" disabled={examExpired||!editor.ready} onClick={()=>void run("submit")}>Submit · 전체 채점</button>}</>}
      </div>
      {!isScratch&&!examActive&&<details><summary>사용자 테스트 케이스 (JSON)</summary><textarea aria-label="사용자 테스트 케이스" rows={5} value={custom} onChange={e=>setCustom(e.target.value)}/><button disabled={running} onClick={()=>void run("custom")}>사용자 테스트 실행</button></details>}
      {!isScratch&&!examActive&&<div className="lab-actions"><button disabled={running} onClick={()=>void reveal()}>참고 풀이 보기</button>{solution&&<button disabled={running} onClick={()=>editor.setDoc(solution)}>풀이를 에디터에 적용</button>}{solutionError&&<span role="alert">{solutionError}</span>}</div>}
      {solution&&!examActive&&<pre>{solution}</pre>}
      <div aria-live="polite" className="lab-code"><h3>실행 결과</h3>
        {running&&<p>실행 중…</p>}{!running&&!result&&<p className="lab-muted">코드를 작성한 뒤 Run 또는 Submit을 눌러주세요. Ctrl/⌘ + Enter로 실행할 수 있습니다.</p>}
        {result?.status==="timeout"&&<p className="lab-fail">시간 초과 (TLE) · 실행을 종료했습니다.</p>}
        {result?.status==="cancelled"&&<p>실행을 중지했습니다.</p>}
        {result?.status==="error"&&<pre className="lab-fail">{result.message}</pre>}
        {result?.status==="done"&&<><div className="lab-result-title"><strong className={passed===result.tests.length?"lab-pass":"lab-fail"}>{isScratch?"실행 완료":`${passed===result.tests.length?"통과":"실패"} · ${passed}/${result.tests.length} (${mode==="submit"?"전체":mode==="custom"?"사용자":"샘플"})`}</strong><span className="lab-muted">{formatMs(result.ms)}</span></div>
          {result.tests.map((t,i)=><div key={i} className="lab-result"><div className="lab-result-title"><strong className={t.pass?"lab-pass":"lab-fail"}>{t.pass?"✓":"✕"} {t.label}</strong><span className="lab-muted">{formatMs(t.ms)}</span></div><div className="lab-result-grid"><div><span className="lab-muted">기대값</span><pre>{t.expected}</pre></div><div><span className="lab-muted">실제값</span><pre>{t.error??t.actual??"undefined"}</pre></div></div></div>)}
        </>}
        {result?.logs.length? <><strong>Console</strong><pre>{result.logs.join("\n")}</pre></>:null}
      </div>
      {!isScratch&&<p className="lab-muted">채점은 브라우저에서 진행됩니다. 테스트는 공개 데이터이며 공식 온라인 저지의 비공개 테스트나 서버 성능 측정과는 다릅니다.</p>}
    </section>
  </div>;
}
