import styled from "@emotion/styled";
import { Link, useLocation } from "react-router-dom";
import { color, radius } from "@/common/design-system";
import { usePrivateStudy } from "./sync";
import { useRecruiting } from "./recruiting";
import type { ReactNode } from "react";

const Button=styled(Link)`
  display:inline-flex;align-items:center;justify-content:center;gap:8px;white-space:nowrap;
  min-height:36px;padding:0 11px;border-radius:${radius.sm};border:1px solid ${color.border};
  color:${color.text};background:${color.surface};text-decoration:none;font-size:13px;font-weight:650;
  @media(max-width:480px){padding:0 8px; .auth-label{display:none;}}
  &:hover{background:${color.surfaceHover};}
  &:focus-visible{outline:2px solid ${color.accent};outline-offset:2px;}
`;
const Account=styled.details`
  position:relative;flex-shrink:0;
  summary{display:flex;align-items:center;gap:6px;cursor:pointer;list-style:none;padding:8px 10px;border:1px solid ${color.border};border-radius:${radius.sm};font-size:13px;font-weight:650;white-space:nowrap;}
  summary::-webkit-details-marker{display:none;}
  .dot{width:8px;height:8px;border-radius:50%;background:#22a06b;}
  .menu{position:absolute;right:0;top:calc(100% + 8px);width:190px;padding:10px;display:grid;gap:6px;background:${color.surface};border:1px solid ${color.border};border-radius:${radius.md};box-shadow:0 8px 32px #0002;}
  a,button{font:inherit;font-size:14px;text-decoration:none;color:${color.text};text-align:left;background:none;border:0;border-radius:${radius.sm};padding:9px;cursor:pointer;}
  a:hover,button:hover{background:${color.surfaceHover};}
  button:disabled{opacity:.5;}
`;
const Panel=styled.section`
  max-width:440px;margin:clamp(36px,9vh,100px) auto;padding:32px;border:1px solid ${color.border};
  background:${color.surface};border-radius:${radius.lg};display:grid;gap:18px;text-align:center;
  h1,p{margin:0;}h1{font-size:1.65rem;letter-spacing:-.04em;}p{color:${color.textMuted};line-height:1.65;font-size:.95rem;}
  .icon{margin:auto;display:grid;place-items:center;width:56px;height:56px;border-radius:16px;background:${color.accentSoft};color:${color.accent};}
  .primary,button{display:flex;align-items:center;justify-content:center;min-height:46px;gap:10px;border-radius:${radius.md};background:${color.text};color:${color.bg};font:inherit;font-weight:650;text-decoration:none;border:0;cursor:pointer;padding:10px;}
  .secondary{color:${color.textMuted};font-size:.85rem;}
  .notice{border:1px solid ${color.border};border-radius:${radius.sm};padding:12px;}
  @media(max-width:500px){margin:32px 16px;padding:24px;}
`;
function GitHubIcon(){return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .8a11.2 11.2 0 0 0-3.54 21.82c.56.1.76-.24.76-.54v-2.08c-3.1.68-3.76-1.32-3.76-1.32-.5-1.3-1.24-1.64-1.24-1.64-1.02-.7.08-.68.08-.68 1.12.08 1.72 1.16 1.72 1.16 1 1.72 2.62 1.22 3.26.94.1-.72.4-1.22.72-1.5-2.48-.28-5.08-1.24-5.08-5.52 0-1.22.44-2.22 1.16-3-.12-.28-.5-1.42.12-2.96 0 0 .94-.3 3.08 1.14a10.72 10.72 0 0 1 5.6 0c2.14-1.44 3.08-1.14 3.08-1.14.62 1.54.24 2.68.12 2.96.72.78 1.16 1.78 1.16 3 0 4.3-2.62 5.24-5.1 5.52.4.34.76 1.02.76 2.08v3.04c0 .3.2.64.76.54A11.2 11.2 0 0 0 12 .8Z"/></svg>}
export function AuthHeader(){
  const model=usePrivateStudy();
  const {pathname}=useLocation();
  if(!model.sessionReady)return <span role="status" aria-label="로그인 확인 중" style={{fontSize:12,whiteSpace:"nowrap"}}>확인 중</span>;
  if(!model.authenticated)return <Button to="/login" aria-label="GitHub 로그인" title="GitHub 로그인"><GitHubIcon/><span className="auth-label">로그인</span></Button>;
  return <Account key={pathname}><summary><span className="dot"/>내 계정</summary><div className="menu"><Link to="/private-study">학습 기록 / 동기화</Link><Link to="/recruiting">채용 로드맵</Link><button disabled={model.busy||model.status==="saving"} onClick={()=>void model.logout()}>로그아웃</button></div></Account>;
}
export function LoginPanel({next,protectedPage=false}:{next?:string;protectedPage?:boolean}){
  const model=usePrivateStudy();
  const target=next&&/^\/recruiting(?:\/[a-z0-9-]+)?$/.test(next)?next:"/private-study";
  return <Panel><div className="icon"><GitHubIcon/></div><h1>{protectedPage?"채용 로드맵은 비공개입니다":"GitHub로 로그인"}</h1><p>{protectedPage?"등록된 GitHub 계정으로 로그인하면 채용 공고와 학습 로드맵을 확인할 수 있습니다.":"개인 학습 기록과 비공개 채용 로드맵에 접근하세요."}</p>
    {!model.sessionReady?<p role="status">로그인 상태 확인 중…</p>:model.authenticated?<Link className="primary" to={target}>계속하기</Link>:model.status==="unconfigured"||model.status==="error"?<><p className="notice" role="alert">{model.status==="unconfigured"?"GitHub OAuth 환경 변수가 설정되지 않았거나 값이 올바르지 않습니다.":"인증 서버에 연결할 수 없습니다. 잠시 후 다시 시도하세요."}</p><button onClick={()=>void model.refresh()} disabled={model.busy}>다시 확인</button></>:<a className="primary" href={"/api/private-study?action=login&next="+encodeURIComponent(target)}><GitHubIcon/>GitHub로 계속하기</a>}
    <Link className="secondary" to="/">공개 스터디로 돌아가기</Link></Panel>;
}
export function RecruitingGate({children}:{children:ReactNode}){
  const {authenticated,sessionReady}=usePrivateStudy();
  const {jobs,error,retry}=useRecruiting();
  const {pathname}=useLocation();
  if(!sessionReady)return <Panel><p role="status">로그인 상태 확인 중…</p></Panel>;
  if(!authenticated)return <LoginPanel next={pathname} protectedPage/>;
  if(!jobs)return <Panel><p role={error?"alert":"status"}>{error?"채용 정보를 불러오지 못했습니다.":"채용 로드맵 불러오는 중…"}</p>{error&&<button onClick={retry}>다시 시도</button>}</Panel>;
  return <>{children}</>;
}
