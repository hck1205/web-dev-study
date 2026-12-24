# Atomic Knowledge Architecture

## 목표

채용 공고와 일반 학습 목표가 원문을 복제하지 않고 지식 그래프의 동일 단위를 재사용하게 한다.
기존 1,188개 MDX 페이지와 URL, 퀴즈, 로드맵을 보존한다. 신규 구조가 검증되기 전 기존 메뉴를 제거하지 않는다.

## 데이터 모델

- Post: 기존 MDX 원문, 읽을거리 및 출처.
- KnowledgeAtom: 한 개 학습 목표. ID는 분야와 개념을 나타내고 제목/위치 변경과 무관하게 고정한다.
- requires: 선수 지식의 방향성 있는 연결. 순환, 중복 ID, 존재하지 않는 참조는 빌드에서 거부한다.
- candidate: 기계적으로 원문 도입부와 H2/H3 섹션 및 심화 실습 task를 색인한 후보. 아직 독립 개념인지, 중복인지, 선수 관계가 있는지 검토하지 않았다.
- reviewed: 명시적으로 요약, 완료 기준, 학습 출처, 선수 관계를 정의한 개념. 현재 초깃값이며 추가 전문가 검토 및 테스트가 필요하다.
- Roadmap: 목표 ID 목록, 공고/요구사항 메타데이터와 요구사항별 선택 atom ID(requirementMappings). 선수 지식은 DAG의 위상 순서로 자동 확장하고 중복을 제거한다.
- Progress: 로드맵과 독립적인 atom ID 기반 진도. 다른 채용 로드맵에서 재사용한다. 현재 브라우저 localStorage만 사용하며 서버 동기화는 없다.

## 연결

```
MDX posts (existing) ─┐
registry/atoms/*.json ────────┼─ knowledge:index → atoms.generated.json
                     │
registry/roles/*.json ──────────┴─ composeRoadmap → /knowledge
job description → extracted requirements → search → select target IDs
target IDs → prerequisite closure → ordered plan → global atom progress
```

## 공고가 들어왔을 때

1. 회사, 포지션, 공고 URL을 기록한다. 공고에서 필수/우대 및 모호한 요구사항을 구분하여 원문을 근거로 추출한다.
2. 각 요구사항에 기존 reviewed ID를 연결한다. 근거가 약하면 candidate를 검토하거나 신규 atom을 작성한다.
3. 신규 atom에는 하나의 검증 가능한 학습 목표, 선행 ID, 기존 글 출처, 완료 기준을 작성한다. 키워드만 비슷한 항목을 강제로 연결하지 않는다.
4. registry/roles/*.json에 회사별 version: 1, title, company, sourceUrl, requirements, targets, requirementMappings를 추가한다. requirementMappings는 공개된 요구사항별 근거에 맞게 선택하고 targets에는 추가 학습 목표만 둔다.
5. pnpm knowledge:test / pnpm knowledge:index / pnpm typecheck / pnpm build를 실행한다.
6. main에 병합하고 Production 페이지를 검증한다. 각 회사 로드맵에는 요구사항 출처, 미매핑 항목, 선택 이유를 기록한다.

## 운영 원칙 및 다음 단계

- 새 스터디는 포스트에 한 번 작성하고 의미 단위가 승인되면 registry/atoms/*.json에 추가한다. 채용별로 포스트를 복제하지 않는다.
- 후보는 실제 MDX를 분리해서 렌더링한 독립 콘텐츠가 아니라 원문 제목과 위치를 참조한다. 기존 MDX의 인터랙티브 컴포넌트와 인용을 안전하게 보존하려는 선택이다.
- 후보 ID는 slug, 제목, 동일 제목 등장 순서를 해시한다. 제목 변경 또는 같은 제목 앞에 삽입하면 ID가 달라질 수 있다. 승인된 개념은 변경 불가 ID를 부여한다.
- 검색은 현재 제목/별칭/토픽 일치 기반이며 JD 전문 자동 분석, semantic embedding 또는 AI 추론이 아니다. 미매핑 요구사항을 표시한다.
- 지금은 자동 후보 전체 + 일부 FE 개념의 초기 검토, 기본 로드맵 조합 기능만 구축한다. 모든 후보를 semantic atom으로 전환하지 않았다.
- 다음 단계: 도메인별 후보 중복 제거, 선수 관계 확정, 기존 퀴즈 문항을 개념 ID에 매핑, 심화 실습 후보의 선수 관계와 검증 기준 확정, 기존 로드맵과 진도의 단계별 이관. 작업당 검토와 회귀 확인을 수행한다.
- 추가 확장: 공고별 requirement ID/필수·우대/근거 인용과 매핑 이유, 중요도·숙련도·인터뷰 대비 시간, 역할 비교·공통 지식 및 학습 갭, AI 기반 추출(인간 확인), 계정 기반 진도/저장.
- 성능: 초기에는 정적 JSON과 클라이언트에서만 실행되는 기능을 사용해 별도 DB/LLM 비용을 없앤다. 카탈로그는 /knowledge에서만 사용한다. 실제 생성 산출물 크기를 측정하고 과도할 경우 검색 인덱스 분리 및 지연 로딩을 적용한다.
