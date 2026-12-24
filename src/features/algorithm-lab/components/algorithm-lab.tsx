import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import type { RunResult } from "@/common/runtime";
import { categoryLabel, getMock, getProgress, loadCatalog, loadProblem, mockKey, progressKey, scratch, writeStorage, type MockSession, type Problem, type ProblemMeta, type ProgressMap } from "../registry";
import { Lab } from "./algorithm-lab.styled";
import { ProblemWorkspace } from "./problem-workspace";

export function AlgorithmLab(){
  const {id}=useParams();
  const navigate=useNavigate();
  const [catalog,setCatalog]=useState<ProblemMeta[]>([]);
  const [loading,setLoading]=useState(true);
  const [problem,setProblem]=useState<Problem|null>(null);
  const [error,setError]=useState("");
  const [retry,setRetry]=useState(0);
  const [query,setQuery]=useState("");
  const [category,setCategory]=useState("all");
  const [difficulty,setDifficulty]=useState("all");
  const [status,setStatus]=useState("all");
  const [progress,setProgress]=useState<ProgressMap>(getProgress);
  const [mock,setMock]=useState<MockSession|null>(getMock);
  const [now,setNow]=useState(Date.now());
  const [minutes,setMinutes]=useState(45);
  const [notice,setNotice]=useState("");
  const selected=id??"leetcode-two-sum";
  useEffect(()=>{const c=new AbortController();setLoading(true);loadCatalog(c.signal).then(value=>{if(!c.signal.aborted)setCatalog(value);}).catch(e=>{if(!c.signal.aborted)setError(String(e));}).finally(()=>{if(!c.signal.aborted)setLoading(false);});return()=>c.abort();},[retry]);
  useEffect(()=>{if(!mock)return;const t=window.setInterval(()=>setNow(Date.now()),1000);return()=>window.clearInterval(t);},[mock]);
  useEffect(()=>{setProblem(null);setError("");if(selected==="scratch"){setProblem(scratch);return;}const c=new AbortController();loadProblem(selected,c.signal).then(p=>{if(!c.signal.aborted)setProblem(p);}).catch(e=>{if(!c.signal.aborted)setError(String(e));});return()=>c.abort();},[selected,retry]);
  const categories=useMemo(()=>[...new Set(catalog.map(p=>p.category))].sort(),[catalog]);
  const solved=catalog.filter(p=>progress[p.id]?.solved).length;
  const attempted=catalog.filter(p=>progress[p.id]?.attempts).length;
  const remaining=Math.max(0,(mock?.deadline??now)-now);
  const examExpired=!!mock&&remaining===0;
  const examActive=!!mock&&mock.ids.includes(selected);
  const clock=`${Math.floor(remaining/60000).toString().padStart(2,"0")}:${Math.floor(remaining/1000%60).toString().padStart(2,"0")}`;
  const filtered=catalog.filter(p=>(!mock||mock.ids.includes(p.id))&&(!query||[p.title,p.category,...p.tags].join(" ").toLowerCase().includes(query.toLowerCase()))&&(category==="all"||p.category===category)&&(difficulty==="all"||p.difficulty===difficulty)&&(status==="all"||(status==="solved"?progress[p.id]?.solved:status==="wrong"?progress[p.id]?.attempts&&!progress[p.id]?.solved:!progress[p.id]?.attempts)));
  function startMock(){
    const pool=catalog.filter(p=>!progress[p.id]?.solved);
    const unique=(list:ProblemMeta[])=>list.filter((p,i)=>list.findIndex(x=>x.id===p.id)===i);
    const pick=(level:string)=>{const fresh=pool.filter(p=>p.difficulty===level);const rows=fresh.length?fresh:catalog.filter(p=>p.difficulty===level);return rows.length?rows[Math.floor(Math.random()*rows.length)]:undefined;};
    const chosen=unique([pick("easy"),pick("medium"),pick("hard"),...pool,...catalog].filter((p):p is ProblemMeta=>!!p)).slice(0,3);
    if(!chosen.length)return;
    const session={ids:chosen.map(p=>p.id),deadline:Date.now()+minutes*60000,completed:[]};
    setMock(session);setNow(Date.now());writeStorage(mockKey,session);setCategory("all");setDifficulty("all");setStatus("all");setQuery("");navigate("/algorithm-lab/"+chosen[0].id);
  }
  function endMock(){setMock(null);writeStorage(mockKey,null);setNotice("모의 테스트를 종료했습니다. 풀이 기록은 보존됩니다.");}
  function record(result:RunResult,assisted:boolean){
    const pass=result.status==="done"&&result.tests.length>0&&result.tests.every(t=>t.pass);
    const old=progress[selected];const last=pass?"accepted":result.status==="done"?"wrong":result.status;
    const next={...progress,[selected]:{attempts:(old?.attempts??0)+1,solved:!!old?.solved||pass,assisted:old?.assisted||assisted,last,updatedAt:Date.now(),bestMs:pass&&result.status==="done"?Math.min(old?.bestMs??Infinity,result.ms):old?.bestMs}};
    setProgress(next);if(!writeStorage(progressKey,next))setNotice("진척도를 저장하지 못했습니다.");
    if(pass&&examActive&&mock&&Date.now()<mock.deadline&&!mock.completed.includes(selected)){const updated={...mock,completed:[...mock.completed,selected]};setMock(updated);writeStorage(mockKey,updated);}
  }
  return <Lab>
    <header className="lab-header"><div><h1>Algorithm Lab</h1><p className="lab-muted">알고리즘 문제를 풀고, 브라우저에서 실행하고, 학습 기록을 남기세요.</p></div>
      <div className="lab-stats"><div className="lab-stat"><span className="lab-muted">전체 문제</span><strong>{catalog.length}</strong></div><div className="lab-stat"><span className="lab-muted">도전</span><strong>{attempted}</strong></div><div className="lab-stat"><span className="lab-muted">해결</span><strong>{solved}</strong></div></div></header>
    <div className="lab-banner">{mock?<><strong>{examExpired?"시간 종료":"모의 테스트 "+clock} · {mock.completed.length}/{mock.ids.length} 완료</strong><button onClick={endMock}>모의 테스트 종료</button></>:<><span>모의 테스트 · 쉬움/보통/어려움 3문제 연습</span><div className="lab-actions"><select aria-label="모의 테스트 시간" value={minutes} onChange={e=>setMinutes(Number(e.target.value))}>{[30,45,60,90].map(n=><option key={n} value={n}>{n}분</option>)}</select><button disabled={!catalog.length} onClick={startMock}>모의 테스트 시작</button></div></>}</div>
    {notice&&<p role="status" className="lab-muted">{notice}</p>}
    <div className="lab-grid">
      <aside className="lab-panel lab-sidebar" aria-label="알고리즘 문제 목록"><h2>문제 목록</h2>
        {!mock&&<Link to="/algorithm-lab/scratch" className="lab-problem-link" aria-current={selected==="scratch"?"page":undefined}><span>⌘</span><strong>자유 코드 실행</strong></Link>}
        <input aria-label="문제 검색" placeholder="문제명 / 유형 검색" value={query} onChange={e=>setQuery(e.target.value)}/>
        <select aria-label="유형" value={category} onChange={e=>setCategory(e.target.value)}><option value="all">모든 유형</option>{categories.map(c=><option key={c} value={c}>{categoryLabel(c)}</option>)}</select>
        <select aria-label="난이도" value={difficulty} onChange={e=>setDifficulty(e.target.value)}><option value="all">모든 난이도</option>{["easy","medium","hard"].map(d=><option key={d} value={d}>{d}</option>)}</select>
        <select aria-label="학습 상태" value={status} onChange={e=>setStatus(e.target.value)}><option value="all">전체 상태</option><option value="solved">해결</option><option value="wrong">오답 / 미해결</option><option value="new">미도전</option></select>
        <span className="lab-muted">{loading?"불러오는 중…":filtered.length+"개 문제"}</span>
        <div className="lab-problems">{filtered.map(p=><Link className="lab-problem-link" key={p.id} to={"/algorithm-lab/"+p.id} aria-current={selected===p.id?"page":undefined}><span className={progress[p.id]?.solved?"lab-pass":""}>{progress[p.id]?.solved?"✓":progress[p.id]?.attempts?"○":"·"}</span><div><strong>{p.title}</strong><div className="lab-muted"><span className="lab-badge" data-difficulty={p.difficulty}>{p.difficulty}</span> {p.testCount} TC</div></div></Link>)}</div>
      </aside>
      <div>{error?<div className="lab-panel" role="alert">{error} <button onClick={()=>setRetry(n=>n+1)}>다시 시도</button></div>:problem&&problem.id===selected?<ProblemWorkspace key={selected} problem={problem} progress={progress[selected]} examActive={examActive} examExpired={examExpired&&examActive} onRecord={record}/>:<p role="status">문제 불러오는 중…</p>}</div>
    </div>
  </Lab>;
}
