"use client";
import { useParams } from "@/common/routing/navigation";
import Link from "@/common/routing/link";
import { Container, PageHeader } from "@/common/design-system";
import { useRecruiting } from "@/common/private-study/recruiting";
import { JobRoadmap } from "@/features/recruiting/components/job-roadmap";

export default function RecruitingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { jobs } = useRecruiting();
  const job = jobs?.find(job => job.id === id);
  if (!job) return <Container size="narrow"><PageHeader title="공고를 찾을 수 없음" /><Link href="/recruiting">전체 공고</Link></Container>;
  return <JobRoadmap key={job.id} job={job} />;
}
