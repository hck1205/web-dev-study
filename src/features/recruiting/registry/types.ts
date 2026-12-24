export type JobStatusMode = "deadline" | "rolling" | "unknown" | "closed";
export type JobMatch = "exact" | "related" | "unresolved";
export interface JobRequirement {
  label: string;
  atomIds: string[];
  basis: "record" | "prep";
}
export interface RecruitingJob {
  id: string;
  company: string;
  title: string;
  category: string;
  sourceUrl: string;
  sourceType: "official" | "third-party" | "history";
  deadline: string | null;
  mode: JobStatusMode;
  match: JobMatch;
  observedAt: string;
  verifiedAt: string | null;
  location: string;
  notes: string;
  requirements: JobRequirement[];
}
export type RecruitingStatus = "closed" | "scheduled" | "rolling" | "unknown" | "archive";
