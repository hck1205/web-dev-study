"use client";
import { JobList } from "@/features/recruiting/components/job-list";
import { useRecruiting } from "@/common/private-study/recruiting";
export default function RecruitingPage() { const { jobs } = useRecruiting(); return <JobList jobs={jobs ?? []} />; }
