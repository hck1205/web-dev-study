"use client";
import Link from "@/common/routing/link";
import { Container, PageHeader } from "@/common/design-system";
import { getJobStatus, jobHref, MATCH_LABEL, STATUS_LABEL } from "../../registry";
import type { RecruitingJob, RecruitingStatus } from "../../registry";
import { useJobList } from "./job-list";
import { Item, Panel, Row, Small, Status } from "../job-ui";

export function JobList({ jobs }: { jobs: RecruitingJob[] }) {
  const s = useJobList(jobs);
  return <Container size="narrow">
    <PageHeader title="채용 로드맵" lead="이전에 조사한 포지션별 요구사항과 재사용 가능한 학습 지식을 연결한다." />
    <Panel>
      <Small>총 {s.total}개 기록 (관련 공고 및 복원 대기 포함). 마감 여부는 공고 확인 기록과 한국시간 기준 기한으로 표시하며, 실시간 채용 상태를 보장하지 않는다.</Small>
      <Row>
        <input aria-label="채용 검색" placeholder="회사, 직무, 기술 검색" value={s.query} onChange={e => s.setQuery(e.target.value)} />
        <select aria-label="마감 상태" value={s.status} onChange={e => s.setStatus(e.target.value as RecruitingStatus | "all")}>
          <option value="all">전체 ({s.total})</option>
          {Object.entries(STATUS_LABEL).map(([key, label]) => <option key={key} value={key}>{label} ({s.counts[key as RecruitingStatus]})</option>)}
        </select>
      </Row>
      <Small>마감된 공고도 학습 자료로 유지한다. 날짜가 없거나 동일 원문을 복원하지 못한 공고는 접수 가능으로 단정하지 않는다.</Small>
    </Panel>
    {s.groups.length === 0 && <Panel><p>일치하는 공고가 없다.</p></Panel>}
    {s.groups.map(group => <Panel key={group.id} id={"company-" + group.id}>
      <h2>{group.company}</h2>
      {group.jobs.map(job => {
        const status = getJobStatus(job, s.now);
        return <Item key={job.id}>
          <Row><Status closed={status === "closed"}>{STATUS_LABEL[status]}</Status><Small>{job.category} · {MATCH_LABEL[job.match]}</Small></Row>
          <h3><Link href={jobHref(job.id)}>{job.title}</Link></h3>
          <Small>{job.location ? job.location + " · " : ""}{job.deadline ? "마감 " + job.deadline.slice(0, 10) : "마감일 미확정"} · 조사 {job.observedAt}</Small>
          <Small>{job.requirements.filter(r => r.atomIds.length > 0).length}개 요구/추천 항목 매핑 · {job.requirements.filter(r => r.atomIds.length === 0).length}개 지식 보강 필요</Small>
        </Item>;
      })}
    </Panel>)}
  </Container>;
}
