import type { Metadata } from "@/common/routing/metadata";
import type { ReactNode } from "react";
export const metadata: Metadata = { title: "채용 로드맵", description: "기업별 채용 공고에 필요한 학습 지식과 로드맵" };
export default function RecruitingLayout({ children }: { children: ReactNode }) { return children; }
