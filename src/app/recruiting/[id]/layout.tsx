import type { Metadata } from "@/common/routing/metadata";
import type { ReactNode } from "react";
import { JOBS, getJob } from "@/features/recruiting/registry";

export function generateStaticParams() { return JOBS.map(job => ({ id: job.id })); }
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const job = getJob((await params).id);
  return job ? { title: job.company + " · " + job.title, description: "채용 공고별 학습 로드맵" } : { title: "공고를 찾을 수 없음" };
}
export default function RecruitingDetailLayout({ children }: { children: ReactNode }) { return children; }
