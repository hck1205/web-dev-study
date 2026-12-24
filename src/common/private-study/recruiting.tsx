import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { RecruitingJob } from "@/features/recruiting/registry";
import { api } from "./client";
import { usePrivateStudy } from "./sync";

const Context = createContext<{jobs: RecruitingJob[] | null; error: boolean; retry: () => void}>({jobs:null,error:false,retry:()=>{}});
export const useRecruiting=()=>useContext(Context);
export function RecruitingProvider({children}:{children:ReactNode}){
  const {authenticated,refresh}=usePrivateStudy();
  const [jobs,setJobs]=useState<RecruitingJob[]|null>(null),[error,setError]=useState(false),[attempt,setAttempt]=useState(0);
  useEffect(()=>{
    let live=true;
    setJobs(null);setError(false);
    if(authenticated)void api("recruiting").then(value=>{
      if(!Array.isArray(value))throw new Error("Invalid recruiting response");
      if(live)setJobs(value);
    }).catch(reason=>{
      if(live){setError(true);if(reason?.status===401)void refresh();}
    });
    return()=>{live=false;};
  },[authenticated,attempt]);
  return <Context.Provider value={{jobs:authenticated?jobs:null,error,retry:()=>setAttempt(n=>n+1)}}>{children}</Context.Provider>;
}
