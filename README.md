# Matt's Blog

웹 개발, 네트워크, 인프라, 알고리즘 등 CS 전반을 공부하는 공간.

## Stack

Next.js (App Router) · React · TypeScript · MDX · Emotion · Jotai · Axios · TanStack Query

## 심화 학습

`학습 → 심화 학습` 메뉴에서는 분야별 실습, 관련 글, 결과물과 완료 상태를 관리한다. 실습 완료 상태는 사용 중인 브라우저에 저장된다. 학습 항목은 `src/features/advanced-study/registry/units.json`에서 관리하며, 기존 항목의 id와 실습 순서는 유지한다.

## Scripts

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm build
pnpm typecheck
```

## Layout

- `src/app` — 라우팅 전용. 노트/문제는 `page.mdx`로 작성
- `src/common` — 공용 모듈 (components, providers, api ...)
- `src/features/{scope}/{name}` — scope별 모듈

폴더 구조와 파일 역할(`{name}.ts` / `.view.tsx` / `.styled.ts` / `.utils.ts` / `.type.ts` / `index.ts`)은 [CLAUDE.md](./CLAUDE.md)를 참고하세요.

배포는 Vercel(Git 연동)을 사용합니다.
