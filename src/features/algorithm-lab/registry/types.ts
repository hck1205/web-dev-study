import type { TestCase } from "@/common/runtime";
export interface ProblemMeta {
  id: string; title: string; category: string; difficulty: string; tags: string[];
  testCount: number; sourceHref: string; companies: string[];
}
export interface Problem extends ProblemMeta {
  statement: string[]; summary: string; functionName?: string; initialCode: string; tests: TestCase[]; timeoutMs: number;
}
export interface Progress {
  attempts: number; solved: boolean; assisted?: boolean; last: string; bestMs?: number; updatedAt: number;
}
export type ProgressMap = Record<string, Progress>;
export interface MockSession { ids: string[]; deadline: number; completed: string[] }
