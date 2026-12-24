"use client";
import Link from "@/common/routing/link";
import { Container, PageHeader } from "@/common/design-system";
import { MATCH_LABEL, STATUS_LABEL } from "../../registry";
import type { RecruitingJob } from "../../registry";
import { useJobRoadmap } from "./job-roadmap";
import { Item, Panel, Row, Small, Status } from "../job-ui";

export function JobRoadmap({ job }: { job: RecruitingJob }) {
  const s = useJobRoadmap(job);
  return <Container size="narrow">
    <p><Link href="/recruiting">← 전체 채용 공고</Link></p>
    <PageHeader title={job.title} lead={job.company + " · " + job.category} />
    <Panel>
      <Row><Status closed={s.status === "closed"}>{STATUS_LABEL[s.status]}</Status><Small>{MATCH_LABEL[job.match]}</Small></Row>
      {job.location && <p>근무지: {job.location}</p>}
      <p>접수 기한: {job.deadline ? job.deadline.slice(0, 10) + (job.deadline.includes("T23:59:59") ? " (일자 기준)" : " " + job.deadline.slice(11, 16) + " KST") : "미확정"}</p>
      <Small>최초 조사: {job.observedAt}{job.verifiedAt ? " · 출처 재검색: " + job.verifiedAt : ""}</Small>
      {job.sourceUrl && <a href={job.sourceUrl} target="_blank" rel="noreferrer">{job.sourceType === "official" ? "공식 공고" : "채용 플랫폼 공고"}</a>}
      <Small>{job.notes || "접수 가능 여부와 상세 지원 요건은 최신 원문을 확인한다."}</Small>
      {s.status === "closed" && <Small>마감된 공고다. 유사 포지션 준비를 위해 로드맵은 보존한다.</Small>}
    </Panel>
    <Panel>
      <h2>공고 요구사항과 학습 지식</h2>
      {s.mapped.map(r => <Item key={r.label}>
        <h3>{r.label}</h3>
        <Small>{r.basis === "record" ? "공고/과거 조사 기록에서 확인한 학습 항목" : "학습 추천 (공고 필수 요건 아님)"}</Small>
        {!r.atoms.length ? <Status closed>지식 보강 또는 경험 증빙 필요</Status> : r.atoms.map(atom => <a key={atom.id} href={atom.source.href}>{atom.title}</a>)}
      </Item>)}
    </Panel>
    <Panel>
      <h2>학습 로드맵</h2>
      <Small aria-live="polite">{s.done}/{s.roadmap.length} 완료 · {s.roadmap.filter(x => x.role === "prerequisite").length}개 선수 지식 자동 포함</Small>
      <Small>중복 지식은 한 번만 표시한다. 완료는 자기 보고 기준이며 다른 채용 로드맵과 이 브라우저에서 공유한다.</Small>
      {s.roadmap.map(({ atom, role }, i) => <Item key={atom.id}>
        <label><input type="checkbox" checked={s.completed.includes(atom.id)} onChange={() => s.toggle(atom.id)} /><strong>{i + 1}. {atom.title}</strong></label>
        <Small>{role === "prerequisite" ? "선수 지식" : "직무 목표 지식"}</Small>
        {atom.summary && <p>{atom.summary}</p>}
        {atom.outcome && <Small>완료 기준: {atom.outcome}</Small>}
        <Link href={atom.source.href}>기존 학습 원문</Link>
      </Item>)}
      <Small role="status">{s.message}</Small>
      <Link href="/knowledge">지식 기반 로드맵 편집기 (회사·포지션 선택)</Link>
      <Link href="/algorithm-lab">알고리즘 코딩 테스트 연습 (공통 추천)</Link>
    </Panel>
  </Container>;
}
