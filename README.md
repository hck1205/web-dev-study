# Matt's Blog

웹 개발, 네트워크, 인프라, 알고리즘 등 CS 전반을 공부하는 공간.

## Stack

Vite 8 (Rolldown / Oxc) · React 19 · React Router 7 · TypeScript · MDX static modules · Emotion · Jotai · Axios · TanStack Query

## 심화 학습

`학습 → 심화 학습` 메뉴에서는 분야별 실습, 관련 글, 결과물과 완료 상태를 관리한다. 실습 완료 상태는 사용 중인 브라우저에 저장된다. 학습 항목은 `src/features/advanced-study/registry/units.json`에서 관리하며, 기존 항목의 id와 실습 순서는 유지한다.

## Scripts

```bash
pnpm install
pnpm dev        # http://localhost:5173
pnpm build
pnpm typecheck
```

## Layout

- `src/app` — 라우팅 전용. 노트/문제는 `page.mdx`로 작성
- `src/common` — 공용 모듈 (components, providers, api ...)
- `src/features/{scope}/{name}` — scope별 모듈

폴더 구조와 파일 역할(`{name}.ts` / `.view.tsx` / `.styled.ts` / `.utils.ts` / `.type.ts` / `index.ts`)은 [CLAUDE.md](./CLAUDE.md)를 참고하세요.

배포는 Vercel(Git 연동)을 사용합니다.

## 지식 단위와 채용별 로드맵

- /knowledge: 요구사항별 지식 매핑, 선수 지식 자동 조합, 진도와 JSON 저장/불러오기.
- 신규 채용 준비 시 [Atomic Knowledge Architecture](docs/atomic-knowledge-architecture.md)를 먼저 참고한다.
- src/features/knowledge/registry/atoms/: 한 파일에 하나의 검토된 지식.
- src/features/knowledge/registry/roles/: 공고/목표별 로드맵. 기존 글은 복제하지 않는다.
- `pnpm knowledge:index`로 MDX 섹션과 심화 실습 후보를 갱신하고 `pnpm knowledge:test`로 그래프 및 조합을 검증한다.

## 채용 로드맵

- /recruiting: 회사별 공고·마감 상태 목록 및 직무별 조합 로드맵.
- [채용 로드맵 운영 가이드](docs/recruiting-roadmaps.md)
- jobs.json에서 공고와 요구사항을 업데이트하면 기존 지식 그래프와 /knowledge 편집기에 자동 연결된다.

## Static content builds

- `pnpm build`: content indices → knowledge index → parallel MDX compilation → TypeScript → Vite bundle → static HTML and sitemap.
- Only UI modules enter Vite. Each MDX article emits an independent ESM under `/content/posts/`; the client loads only the selected article. The generated HTML preserves article text and metadata for search engines; interactive diagrams hydrate through the original React components after the app loads.
- `CONTENT_WORKERS=1` caps compilation to one worker on a low-memory CI runner (default up to four). Content hashes permit reuse of unchanged generated files within a retained workspace; a clean Vercel deployment may rebuild all content.
- Frontend routes remain compatible with existing deep links; Vercel serves `dist`, with static article HTML and an SPA fallback for client-rendered routes.
- Knowledge candidate data is a static JSON asset, not a bundled module.

### Algorithm Lab

`/algorithm-lab` is a browser-based JS/TS practice workspace. The catalog, starter code, public tests and reference solutions are generated from existing LeetCode MDX entries (`pnpm algorithm:index`). Solutions are fetched separately on demand. The executor uses a sandboxed opaque-origin iframe and a disposable Web Worker with network access denied by CSP, timeout and cancellation. Both the Lab and existing MDX playgrounds use the same runtime.

`pnpm algorithm:test` validates the generated catalog against its reference implementations. Drafts, progress and timed three-problem practice sessions persist locally in the browser. Tests are public; this is not a proctored judge, a server benchmark, or a hard memory-limited execution service. No additional execution server is required.

### Private study sync

The `/private-study` page adds owner-only GitHub OAuth and Neon PostgreSQL learning synchronization. Public study pages and the browser-only algorithm runtime remain available. See [setup instructions](docs/private-study-setup.md) for one-time Neon, OAuth and Vercel configuration. Until configured, the private API fails closed and local learning still works.
