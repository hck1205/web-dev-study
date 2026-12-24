import { useEffect } from "react";
import styled from "@emotion/styled";
import { color, radius } from "@/common/design-system";
import { usePrivateStudy } from "@/common/private-study/sync";
import { localSnapshot } from "@/common/private-study/client";
const Panel=styled.div`
  max-width:760px;margin:0 auto;padding:32px 20px 60px;
  section{border:1px solid ${color.border};border-radius:${radius.md};background:${color.surface};padding:20px;margin:16px 0;display:flex;gap:12px;flex-direction:column;}
  h1,h2,p{margin:0;} p{line-height:1.65;} .muted{color:${color.textSubtle};font-size:.9rem;}
  .actions{display:flex;flex-wrap:wrap;gap:10px;} button,a.action{background:${color.surface};color:${color.text};border:1px solid ${color.border};border-radius:${radius.sm};padding:10px 14px;font:inherit;cursor:pointer;text-decoration:none;} button:disabled{opacity:.5;cursor:not-allowed;}
  .primary{background:${color.accent};color:white;border-color:${color.accent};}
`;
const labels={checking:"확인 중",guest:"로그인 필요",unconfigured:"서버 연결 대기",idle:"기기 연결 필요",connected:"자동 저장 연결됨",saving:"저장 중",conflict:"버전 충돌",error:"오류"};
export default function PrivateStudy(){
  const model=usePrivateStudy();
  useEffect(()=>{document.title="내 학습 기록 · web-dev-study";const robots=document.createElement("meta");robots.name="robots";robots.content="noindex,nofollow";document.head.append(robots);void model.refresh();return()=>robots.remove();},[]);
  const auth=new URLSearchParams(location.search).get("auth");
  const loggedIn=!["checking","guest","unconfigured"].includes(model.status)&&!!model.remote;
  let localCount=0;try{localCount=Object.keys(localSnapshot()).length;}catch{}
  return <Panel><h1>내 학습 기록</h1><p className="muted">공개 스터디와 분리된 개인 기록입니다. 지정된 GitHub 계정만 서버에 접근할 수 있습니다.</p>
    <section><h2>{labels[model.status]}</h2>
      {auth==="denied"&&<p role="alert">허용되지 않은 GitHub 계정입니다.</p>}
      {auth==="failed"&&<p role="alert">인증 요청이 만료되었거나 실패했습니다. 다시 시도하세요.</p>}
      {model.message&&<p role="status">{model.message}</p>}
      {model.status==="unconfigured"&&<p>Neon 데이터베이스와 GitHub OAuth 환경 변수 설정 후 로그인할 수 있습니다. 기존 브라우저 기록은 계속 사용할 수 있습니다.</p>}
      {!loggedIn&&model.status!=="checking"&&model.status!=="unconfigured"&&<div className="actions"><a className="action primary" href="/api/private-study?action=login">GitHub 로그인</a></div>}
      <div className="actions"><button onClick={()=>void model.refresh()} disabled={model.busy||model.status==="saving"}>상태 새로고침</button>{loggedIn&&<button onClick={()=>void model.logout()} disabled={model.busy||model.status==="saving"}>로그아웃</button>}</div>
    </section>
    {loggedIn&&<section><h2>기기 연결 및 복원</h2><p>이 기기: {localCount}개 기록 · 서버: {Object.keys(model.remote!.data).length}개 기록</p><p className="muted">서버 버전 {model.remote!.revision} · 마지막 저장 {model.remote!.updatedAt?new Date(model.remote!.updatedAt).toLocaleString("ko-KR"):"없음"}</p>
      <p>최초 연결할 때 어느 기록을 사용할지 선택하세요. 연결 후 이 기기의 변경 사항은 약 10초마다 자동 저장됩니다. 다른 기기의 변경 사항을 가져오려면 새로고침 후 복원하세요.</p>
      <div className="actions"><button className="primary" onClick={()=>void model.send()} disabled={model.busy||model.status==="saving"}>이 기기 기록을 서버에 저장</button><button onClick={()=>void model.receive()} disabled={model.busy||!model.remote!.revision||model.status==="saving"}>서버 기록으로 이 기기 복원</button></div>
      <p className="muted">동시에 수정하면 충돌을 알리고 자동 저장을 멈춥니다. 서버로 보내기 및 복원은 기존 기록을 교체하므로 확인 후 실행하세요.</p>
    </section>}
    <section><h2>저장 범위</h2><p>알고리즘 풀이 코드·채점 진척도·모의 테스트, 즐겨찾기, 단어 학습, 학습 진척도, 지식 로드맵 및 채용 로드맵 완료 기록.</p><p className="muted">서버에 연결하지 않아도 기존 로컬 기능은 유지됩니다. 로그아웃은 이 기기의 로컬 학습 기록을 지우지 않습니다. 공용 기기에서는 로그인하지 않는 것을 권장합니다.</p></section>
  </Panel>;
}
