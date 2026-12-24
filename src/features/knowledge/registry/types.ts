export interface KnowledgeAtom {
  id: string;
  title: string;
  status: "candidate" | "reviewed";
  kind: "concept" | "practice" | "section";
  topic: string;
  aliases: string[];
  requires: string[];
  source: { slug: string; heading?: string; line?: number; href: string };
  relatedPosts?: string[];
  summary?: string;
  outcome?: string;
}
export interface KnowledgeRoadmap {
  version: 1;
  title: string;
  company: string;
  sourceUrl: string;
  requirements: string[];
  targets: string[];
  /** 요구사항 원문별 선택 지식 ID. targets는 공고 요구와 별개로 직접 고른 목표. */
  requirementMappings: Record<string, string[]>;
}
export interface PlannedAtom {
  atom: KnowledgeAtom;
  role: "target" | "prerequisite";
}
