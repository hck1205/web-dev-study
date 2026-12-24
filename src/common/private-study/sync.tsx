import { createContext,useContext,useEffect,useRef,useState,type ReactNode } from "react";
import { api,cloud,disconnect,hash,localSnapshot,mark,marker,replaceLocal,upload,type CloudRecord } from "./client";
type Status="checking"|"guest"|"unconfigured"|"idle"|"connected"|"saving"|"conflict"|"error";
const Context=createContext({status:"checking" as Status,authenticated:false,sessionReady:false,message:"",remote:null as CloudRecord|null,busy:false,refresh:async()=>{},send:async()=>{},receive:async()=>{},logout:async()=>{}});
export function usePrivateStudy(){return useContext(Context);}
export function PrivateStudyProvider({children}:{children:ReactNode}){
  const [status,setStatus]=useState<Status>("checking"),[message,setMessage]=useState(""),[remote,setRemote]=useState<CloudRecord|null>(null),[busy,setBusy]=useState(false);
  const [authenticated,setAuthenticated]=useState(false),[sessionReady,setSessionReady]=useState(false);
  const locked=useRef(false);
  const active=useRef(false);
  function failure(error:unknown){
    const code=(error as {status?:number})?.status;
    setStatus(code===409?"conflict":code===401?"guest":"error");
    if(code===401){active.current=false;setAuthenticated(false);setRemote(null);}
    setMessage(code===409?"다른 기기에서 먼저 저장했습니다. 기존 기록을 보호하기 위해 자동 저장을 중단했습니다.":code===401?"다시 로그인해야 합니다.":String(error));
  }
  async function refresh(){
    if(locked.current)return;locked.current=true;setBusy(true);
    let verified=false;
    try{
      const result=await api("status");
      active.current=!!result.authenticated;setAuthenticated(active.current);setSessionReady(true);verified=active.current;
      if(!active.current){setStatus("guest");setRemote(null);return;}
      const record=await cloud();setRemote(record);
      const m=marker();const current=await hash(localSnapshot());
      if(!m)setStatus("idle");
      else if(m.revision!==record.revision)setStatus("conflict");
      else setStatus("connected");
      setMessage(m&&m.revision!==record.revision?"서버와 이 기기의 버전이 다릅니다. 아래에서 어느 기록을 사용할지 선택하세요.":m&&m.hash!==current?"아직 저장하지 않은 변경 사항이 있습니다.":"");
    }catch(error){
      setSessionReady(true);
      if(!verified&&(error as {status?:number})?.status===503){active.current=false;setAuthenticated(false);setRemote(null);setStatus("unconfigured");setMessage("서버 설정 또는 연결을 확인하세요.");}
      else {if(!verified){active.current=false;setAuthenticated(false);setRemote(null);}failure(error);}
    }finally{locked.current=false;setBusy(false);}
  }
  async function send(){
    if(locked.current||!active.current||!remote)return;
    if(!window.confirm("이 기기의 현재 학습 기록으로 서버 기록을 저장할까요? 서버에만 있는 기록은 덮어쓸 수 있습니다."))return;
    locked.current=true;setBusy(true);setStatus("saving");
    try{
      const data=localSnapshot(),digest=await hash(data),next=await upload(remote.revision,data);
      mark({revision:next.revision,hash:digest});setRemote(next);setStatus("connected");setMessage("서버에 저장했습니다. 이후 변경 사항은 자동 저장됩니다.");
    }catch(error){failure(error);}finally{locked.current=false;setBusy(false);}
  }
  async function receive(){
    if(locked.current||!active.current||!remote||!remote.revision)return;
    if(!window.confirm("서버 기록으로 이 기기의 현재 학습 기록을 교체하고 새로고침할까요? 이 기기에서만 변경된 기록은 사라질 수 있습니다."))return;
    locked.current=true;setBusy(true);
    try{
      const next=await cloud();if(next.revision!==remote.revision)throw Object.assign(Error("서버의 기록이 변경되었습니다."),{status:409});
      replaceLocal(next.data);
      mark({revision:next.revision,hash:await hash(next.data)});window.location.reload();
    }catch(error){failure(error);}finally{locked.current=false;setBusy(false);}
  }
  async function logout(){
    if(locked.current||!window.confirm("로그아웃합니다. 이 브라우저에 남아 있는 로컬 학습 기록은 삭제하지 않습니다."))return;
    locked.current=true;setBusy(true);
    try{await api("logout",{});disconnect();active.current=false;setAuthenticated(false);setRemote(null);setStatus("guest");setMessage("로그아웃했습니다. 로컬 학습 기록은 유지됩니다.");}catch(error){failure(error);}finally{locked.current=false;setBusy(false);}
  }
  useEffect(()=>{void refresh();},[]);
  useEffect(()=>{
    if(!authenticated)return;
    let live=true;
    const verifySession=async()=>{
      try{const r=await api("status");if(live&&!r.authenticated){active.current=false;setAuthenticated(false);setRemote(null);setStatus("guest");}}
      catch{if(live){active.current=false;setAuthenticated(false);setRemote(null);setStatus("error");}}
    };
    const visible=()=>{if(document.visibilityState==="visible")void verifySession();};
    const timer=window.setInterval(visible,60000);
    document.addEventListener("visibilitychange",visible);
    return()=>{live=false;window.clearInterval(timer);document.removeEventListener("visibilitychange",visible);};
  },[authenticated]);
  useEffect(()=>{
    const timer=window.setInterval(async()=>{
      if(locked.current||!active.current||status!=="connected"||document.visibilityState==="hidden")return;
      const m=marker();if(!m)return;
      locked.current=true;
      try{
        const data=localSnapshot(),digest=await hash(data);
        if(digest===m.hash)return;
        setStatus("saving");
        const next=await upload(m.revision,data);
        mark({revision:next.revision,hash:digest});setRemote(next);setStatus("connected");setMessage("자동 저장 완료");
      }catch(error){failure(error);}finally{locked.current=false;}
    },10000);
    return()=>window.clearInterval(timer);
    // Only the interval needs recreation when the status changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[status]);
  return <Context.Provider value={{status,authenticated,sessionReady,message,remote,busy,refresh,send,receive,logout}}>{children}</Context.Provider>;
}
