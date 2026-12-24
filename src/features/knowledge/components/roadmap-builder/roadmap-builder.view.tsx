"use client";

import { useEffect, useState } from "react";
import type { KnowledgeAtom } from "../../registry/types";
import { Container, PageHeader } from "@/common/design-system";
import { useRoadmapBuilder } from "./roadmap-builder";
import { Item, Panel, Row, Small } from "./roadmap-builder.styled";

export function RoadmapBuilder() {
  const [atoms, setAtoms] = useState<KnowledgeAtom[] | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setError(false);
    fetch("/knowledge/atoms.json", { signal: controller.signal, cache: "no-cache" })
      .then(response => {
        if (!response.ok) throw new Error("Catalog unavailable");
        return response.json();
      })
      .then(value => {
        if (!Array.isArray(value) || value.length === 0) throw new Error("Invalid catalog");
        if (!controller.signal.aborted) setAtoms(value as KnowledgeAtom[]);
      })
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [attempt]);
  if (!atoms) return <Container size="narrow">
    <PageHeader title="지식 기반 로드맵" />
    <Panel><Small role="status">{error ? "지식 카탈로그를 불러오지 못했습니다. 저장된 로드맵은 변경되지 않았습니다." : "지식 카탈로그를 불러오는 중…"}</Small>
      {error && <button onClick={() => setAttempt(n => n + 1)}>다시 시도</button>}
    </Panel>
  </Container>;
  return <LoadedRoadmapBuilder atoms={atoms} />;
}

function LoadedRoadmapBuilder({ atoms }: { atoms: KnowledgeAtom[] }) {
  const s = useRoadmapBuilder(atoms);
  const choices = [...s.examples, ...s.saved];
  return (
    <Container size="narrow">
      <PageHeader title="지식 기반 로드맵" lead="공고의 요구 기술을 지식 단위에 연결하고 선수 지식을 자동으로 포함한다." />
      <Panel>
        <Small>지식 {s.atomCount.toLocaleString()}개 · 검토 단위 {s.reviewedCount}개. 자동 분해 후보는 원문 구간이며 선수 지식이 아직 검토되지 않았다.</Small>
        <Row><button onClick={() => s.load(s.blank())}>새 로드맵</button>
          <select aria-label="로드맵 불러오기" value="" onChange={e => { const item = choices[Number(e.target.value)]; if (e.target.value && item) s.load(item); }}>
            <option value="">예시 / 저장된 로드맵</option>
            {choices.map((item, i) => <option key={i} value={String(i)}>{item.company ? item.company + " · " : ""}{item.title}</option>)}
          </select>
        </Row>
        <label>회사<input value={s.plan.company} onChange={e => s.field("company", e.target.value)} /></label>
        <label>채용 포지션 / 학습 목표<input value={s.plan.title} onChange={e => s.field("title", e.target.value)} placeholder="예: Senior Frontend Engineer" /></label>
        <label>공고 URL<input type="url" value={s.plan.sourceUrl} onChange={e => s.field("sourceUrl", e.target.value)} /></label>
        <label>필요 기술 (한 줄에 한 가지)
          <textarea rows={5} value={s.requirementText} onChange={e => s.setRequirementText(e.target.value)} placeholder={"React\nTypeScript\n성능 최적화"} />
        </label>
        <Small>검색은 제목·별칭을 이용한다. 채용 공고 전문에서 요구사항을 자동 추론하지 않으며, 아래 후보를 직접 확인한다.</Small>
      </Panel>
      {s.matches.length > 0 && <Panel>
        <h2>요구사항별 후보</h2>
        {s.matches.map(({ requirement, atoms }) => <Item key={requirement}>
          <h3>{requirement}</h3>
          {atoms.length === 0 ? <Small>일치 없음 — 신규 지식 단위가 필요하거나 다른 검색어로 확인한다.</Small> : atoms.map(atom => <label key={atom.id}>
            <input type="checkbox" checked={Object.hasOwn(s.plan.requirementMappings, requirement) && s.plan.requirementMappings[requirement].includes(atom.id)} onChange={() => s.toggleMapping(requirement, atom.id)} />
            <span>{atom.title} · {atom.status === "reviewed" ? "검토" : "후보"}</span>
          </label>)}
          {atoms.length > 0 && !(Object.hasOwn(s.plan.requirementMappings, requirement) && s.plan.requirementMappings[requirement].length) && <Small>아직 선택하지 않음</Small>}
        </Item>)}
      </Panel>}
      <Panel>
        <h2>지식 카탈로그 검색</h2>
        <input aria-label="지식 검색" value={s.query} onChange={e => s.setQuery(e.target.value)} placeholder="React, HTTP, 캐시, 이벤트 루프…" />
        {s.query.trim() && s.results.length === 0 && <Small>검색 결과 없음</Small>}
        {s.results.map(atom => <Item key={atom.id}>
          <label><input type="checkbox" checked={s.plan.targets.includes(atom.id)} onChange={() => s.toggle(atom.id)} /><span>{atom.title}</span></label>
          <Small>{atom.status === "reviewed" ? "검토" : atom.kind === "practice" ? "실습 후보" : "원문 구간 후보"} · {atom.topic}{atom.source.heading ? " · " + atom.source.slug : ""}</Small>
          <a href={atom.source.href}>관련 원문</a>
        </Item>)}
      </Panel>
      <Panel>
        <h2>조합된 학습 로드맵</h2>
        <Small aria-live="polite">{s.roadmap.length}개 지식 · {s.done}개 완료 · {s.roadmap.filter(x => x.role === "prerequisite").length}개 선수 지식 자동 추가</Small>
        {s.roadmap.length === 0 && <Small>후보에서 목표 지식을 선택하면 학습 순서가 생성된다.</Small>}
        {s.roadmap.map(({ atom, role }, index) => <Item key={atom.id}>
          <label><input type="checkbox" checked={s.completed.includes(atom.id)} onChange={() => s.toggleDone(atom.id)} /><strong>{index + 1}. {atom.title}</strong></label>
          <Small>{role === "prerequisite" ? "선수 지식" : "선택 지식"} · {atom.status === "reviewed" ? "검토" : "후보"}{s.requirementText.split("\n").map(x => x.trim()).filter(x => Object.hasOwn(s.plan.requirementMappings, x) && s.plan.requirementMappings[x].includes(atom.id)).map(x => " · " + x).join("")}</Small>
          {atom.summary && <p>{atom.summary}</p>}
          {atom.outcome && <Small>완료 기준: {atom.outcome}</Small>}
          <a href={atom.source.href}>원문 {atom.source.heading ? "· " + atom.source.heading : ""}</a>
          {atom.relatedPosts?.map(slug => <a key={slug} href={"/posts/" + slug}>{slug}</a>)}
          {atom.status === "candidate" && <Small>{atom.kind === "practice" ? "기존 심화 실습을 참조한다. 선수 관계는 미검토 상태다." : "원문에 있는 해당 제목을 읽는다. 독립 학습 목표와 의존성은 미검토 상태다."}</Small>}
          {role === "target" && <Row><button onClick={() => s.removeTarget(atom.id)}>목표에서 제거</button></Row>}
        </Item>)}
        <Row><button disabled={!s.plan.title.trim()} onClick={s.persist}>로드맵 저장</button><button onClick={s.removeSaved}>저장 목록에서 삭제</button><button onClick={s.exportPlan}>JSON 내보내기</button></Row>
        <label>로드맵 JSON 불러오기<textarea rows={3} value={s.importText} onChange={e => s.setImportText(e.target.value)} /></label>
        <Row><button disabled={!s.importText.trim()} onClick={s.importPlan}>불러오기</button></Row>
        <Small role="status">{s.message}</Small>
      </Panel>
    </Container>
  );
}
