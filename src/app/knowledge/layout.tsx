import type { Metadata } from "@/common/routing/metadata";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: "지식 기반 로드맵", description: "지식 단위를 조합해 원하는 학습 로드맵을 만든다." };

export default function KnowledgeLayout({ children }: { children: ReactNode }) {
  return children;
}
