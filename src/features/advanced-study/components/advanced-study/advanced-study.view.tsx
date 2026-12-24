"use client";

import { Container, PageHeader } from "@/common/design-system";
import { useAdvancedStudy } from "./advanced-study";
import { Links, Meta, StudyLink, Tasks, Toolbar, Unit, Units } from "./advanced-study.styled";

export function AdvancedStudy() {
  const study = useAdvancedStudy();

  return (
    <Container size="narrow">
      <PageHeader title="심화 학습" lead="개념을 구현과 측정으로 연결한다. 기존 글을 읽고 실습을 완료한 뒤 결과물을 남긴다." />
      <Toolbar>
        <label>
          분야{" "}
          <select value={study.category} onChange={(event) => study.setCategory(event.target.value)}>
            <option value="">전체</option>
            {study.categories.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
        </label>
        <span aria-live="polite">실습 {study.done} / {study.total} 완료</span>
      </Toolbar>
      <Units>
        {study.units.map((unit) => (
          <Unit key={unit.id}>
            <Meta>{unit.category} · {unit.weeks} · <time dateTime={unit.date}>{unit.date}</time></Meta>
            <h2>{unit.title}</h2>
            <p>{unit.summary}</p>
            <Tasks>
              {unit.tasks.map((task, index) => {
                const key = `${unit.id}:${index}`;
                return (
                  <li key={key}>
                    <label>
                      <input type="checkbox" checked={study.completed.includes(key)} onChange={() => study.toggle(key)} />
                      <span>{task}</span>
                    </label>
                  </li>
                );
              })}
            </Tasks>
            <p><strong>결과물:</strong> {unit.deliverable}</p>
            <Links>
              {unit.links.map((link) => <StudyLink key={link.slug} href={`/posts/${link.slug}`}>{link.label}</StudyLink>)}
            </Links>
          </Unit>
        ))}
      </Units>
    </Container>
  );
}
