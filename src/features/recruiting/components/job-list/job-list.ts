"use client";

import { useEffect, useState } from "react";
import { companyGroups, getJobStatus } from "../../registry";
import type { RecruitingJob, RecruitingStatus } from "../../registry";

export function useJobList(jobs: RecruitingJob[]) {
  const [now, setNow] = useState(Date.parse("2026-12-24T00:00:00+09:00"));
  const [status, setStatus] = useState<"all" | RecruitingStatus>("all");
  const [query, setQuery] = useState("");
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = setInterval(tick, 60_000);
    return () => clearInterval(timer);
  }, []);
  const counts = jobs.reduce((acc, job) => {
    const key = getJobStatus(job, now);
    acc[key] += 1;
    return acc;
  }, { closed: 0, scheduled: 0, rolling: 0, unknown: 0, archive: 0 });
  const q = query.trim().toLowerCase();
  const groups = companyGroups(jobs).map(group => ({ ...group, jobs: group.jobs.filter(job => {
    if (status !== "all" && getJobStatus(job, now) !== status) return false;
    return !q || (job.company + " " + job.title + " " + job.category + " " + job.requirements.map(r => r.label).join(" ")).toLowerCase().includes(q);
  }) })).filter(group => group.jobs.length > 0);
  return { now, status, setStatus, query, setQuery, counts, groups, total: jobs.length };
}
