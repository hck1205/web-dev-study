"use client";
import { useEffect, useMemo, useState } from "react";
import { ATOMS, composeRoadmap, getRoadmapTargets } from "@/features/knowledge/registry";
import { getJobStatus, toRoadmap } from "../../registry";
import type { RecruitingJob } from "../../registry";

const KEY = "web-dev-study:knowledge-completed:v1";
const INDEX = new Map(ATOMS.map(atom => [atom.id, atom]));
export function useJobRoadmap(job: RecruitingJob) {
  const [now, setNow] = useState(Date.parse("2026-12-24T00:00:00+09:00"));
  const [completed, setCompleted] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick(); const timer = setInterval(tick, 60_000);
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      if (Array.isArray(saved)) setCompleted(saved.filter((id): id is string => typeof id === "string"));
    } catch { setMessage("저장된 진도를 읽을 수 없다."); }
    return () => clearInterval(timer);
  }, []);
  const roadmap = useMemo(() => composeRoadmap(ATOMS, getRoadmapTargets(toRoadmap(job))), [job]);
  const status = getJobStatus(job, now);
  const mapped = job.requirements.map(r => ({ ...r, atoms: r.atomIds.map(id => INDEX.get(id)).filter(atom => atom !== undefined) }));
  function toggle(id: string) {
    const next = completed.includes(id) ? completed.filter(x => x !== id) : [...completed, id];
    setCompleted(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); }
    catch { setMessage("진도를 저장할 수 없어 현재 세션에서만 유지한다."); }
  }
  return { roadmap, status, mapped, completed, toggle, message, done: roadmap.filter(({ atom }) => completed.includes(atom.id)).length };
}
