import type { RecruitingJob, RecruitingStatus } from "./types";
import type { KnowledgeRoadmap } from "../../knowledge/registry/types";

export function getJobStatus(job: RecruitingJob, now: number): RecruitingStatus {
  if (job.match === "unresolved") return "archive";
  if (job.mode === "closed" || (job.deadline && Date.parse(job.deadline) <= now)) return "closed";
  if (job.deadline && job.mode === "deadline") return "scheduled";
  if (job.mode === "rolling") return "rolling";
  return "unknown";
}
export const STATUS_LABEL: Record<RecruitingStatus, string> = {
  closed: "마감 / 기한 경과",
  scheduled: "일정상 접수 기간",
  rolling: "상시·채용 시 마감",
  unknown: "현재 상태 미확인",
  archive: "원문 복원 대기",
};
export const MATCH_LABEL = { exact: "공고 기록", related: "관련 공고 재발견", unresolved: "원문 미복원" } as const;

export function toRoadmap(job: RecruitingJob): KnowledgeRoadmap {
  return {
    version: 1, title: job.title, company: job.company, sourceUrl: job.sourceUrl,
    requirements: job.requirements.map(r => r.label),
    targets: [],
    requirementMappings: Object.fromEntries(job.requirements.map(r => [r.label, r.atomIds])),
  };
}

export function validateJobs(jobs: RecruitingJob[], atomIds: Set<string>) {
  const ids = new Set<string>();
  for (const job of jobs) {
    if (!/^[a-z0-9-]+$/.test(job.id) || ids.has(job.id)) throw new Error("Invalid or duplicate job ID: " + job.id);
    ids.add(job.id);
    if (!job.company || !job.title || !job.requirements.length) throw new Error("Incomplete job: " + job.id);
    if (job.deadline && !Number.isFinite(Date.parse(job.deadline))) throw new Error("Invalid deadline: " + job.id);
    if (job.mode === "deadline" && !job.deadline) throw new Error("Missing deadline: " + job.id);
    if (job.sourceUrl && !/^https:\/\//.test(job.sourceUrl)) throw new Error("Invalid source URL: " + job.id);
    if (new Set(job.requirements.map(r => r.label)).size !== job.requirements.length) throw new Error("Duplicate requirement: " + job.id);
    for (const requirement of job.requirements) {
      if (!requirement.label || requirement.atomIds.some(id => !atomIds.has(id))) throw new Error("Invalid atom reference: " + job.id + " / " + requirement.label);
    }
  }
}
