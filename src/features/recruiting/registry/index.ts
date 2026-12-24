import type { RecruitingJob } from "./types";
import { getJobStatus } from "./utils";

export type { RecruitingJob, RecruitingStatus } from "./types";
export { getJobStatus, STATUS_LABEL, MATCH_LABEL, toRoadmap } from "./utils";
export const jobHref = (id: string) => "/recruiting/" + id;
export const companyGroups = (jobs: RecruitingJob[]) => [...new Set(jobs.map(job => job.company))].map(company => ({
  company,
  id: jobs.find(job => job.company === company)!.id,
  jobs: jobs.filter(job => job.company === company),
}));
export const recruitingNav = (jobs: RecruitingJob[]) => [
  { id: "recruiting-all", label: "전체 채용 공고", href: "/recruiting" },
  ...companyGroups(jobs).map(group => ({
    id: "recruiting-company-" + group.id,
    label: group.company,
    href: "/recruiting#company-" + group.id,
    children: group.jobs.map(job => ({
      id: "recruiting-job-" + job.id,
      label: job.title + (getJobStatus(job, Date.now()) === "closed" ? " (마감)" : job.match === "unresolved" ? " (복원 대기)" : ""),
      href: jobHref(job.id),
    })),
  })),
];
