import { lazy, Suspense, useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { Shell } from "@/common/components/shell";
import { AppProviders } from "@/common/providers/app-providers";
import { SearchLauncher } from "@/features/search/components/search-launcher";
import { COURSE_NAV } from "@/features/roadmap/registry";
import { recruitingNav } from "@/features/recruiting/registry";
import { TOPIC_NAV } from "@/features/topics/registry";
import { NotFound } from "@/common/components/not-found";
import { THEME_STORAGE_KEY } from "@/common/atoms/theme/constants";
import { PrivateStudyProvider, usePrivateStudy } from "@/common/private-study/sync";
import { RecruitingProvider, useRecruiting } from "@/common/private-study/recruiting";
import { AuthHeader, RecruitingGate } from "@/common/private-study/login-ui";
import { SITE } from "@/common/config/site";

const NAV_ITEMS = [
  ...TOPIC_NAV,
  { id: "tags", label: "Tags", href: "/tags" },
  { id: "study", label: "학습", href: "/study", children: [{ id: "today-study", label: "오늘 할 일", href: "/study" }, { id: "advanced-study", label: "심화 학습", href: "/advanced-study" }] },
  { id: "roadmap", label: "로드맵", href: "/roadmap", children: [{ id: "knowledge", label: "지식 기반 로드맵", href: "/knowledge" }, ...COURSE_NAV] },
  { id: "recruiting", label: "채용", href: "/recruiting", children: [] },
  { id: "algorithm-lab", label: "알고리즘 테스트", href: "/algorithm-lab", children: [{ id: "algorithm-lab-all", label: "문제 연습 · 모의 테스트", href: "/algorithm-lab" }, { id: "algorithm-lab-scratch", label: "자유 코드 실행", href: "/algorithm-lab/scratch" }] },
  { id: "quiz", label: "퀴즈", href: "/quiz" },
  { id: "private-study", label: "내 학습", href: "/private-study" },
  { id: "bookmarks", label: "즐겨찾기", href: "/bookmarks" },
];
const files = import.meta.glob<{default: React.ComponentType}>("./app/**/page.tsx");
const pages = Object.entries(files).map(([file, load]) => {
  const path = file.replace(/^\.\/app\//, "").replace(/page\.tsx$/, "").replace(/\/$/, "").replace(/\[\.\.\.[^\]]+\]/g, "*").replace(/\[([^\]]+)\]/g, ":$1");
  return { path: "/" + path, Page: lazy(load) };
});
const Article = lazy(() => import("./features/posts/components/static-post"));
try { const t = JSON.parse(localStorage.getItem(THEME_STORAGE_KEY) ?? "null"); if (t === "light" || t === "dark") document.documentElement.dataset.theme = t; } catch {}
function NavigationEffects() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!pathname.startsWith("/posts/")) document.title = pathname === "/" ? SITE.name : `${NAV_ITEMS.find(item => item.href === pathname)?.label ?? pathname.split("/").filter(Boolean).at(-1)} · ${SITE.name}`;
    if (hash) {
      const id = decodeURIComponent(hash.slice(1));
      const scroll = () => document.getElementById(id)?.scrollIntoView();
      scroll(); const timer = setTimeout(scroll, 350);
      return () => clearTimeout(timer);
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}
function AppShell() {
  const {authenticated}=usePrivateStudy();
  const {jobs}=useRecruiting();
  const navItems=NAV_ITEMS.filter(item=>item.id!=="recruiting"||authenticated).map(item=>item.id==="recruiting"?{...item,children:recruitingNav(jobs??[])}:item);
  return <Shell navItems={navItems} headerActions={<><SearchLauncher /><AuthHeader/></>}>
    <NavigationEffects />
    <Suspense fallback={<p role="status" style={{ padding: "24px" }}>불러오는 중…</p>}>
      <Routes>
        {pages.map(({ path, Page }) => <Route key={path} path={path} element={path.startsWith("/recruiting")?<RecruitingGate><Page/></RecruitingGate>:<Page/>} />)}
        <Route path="/posts/:slug" element={<Article />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  </Shell>;
}

export function App(){return <AppProviders><PrivateStudyProvider><RecruitingProvider><AppShell/></RecruitingProvider></PrivateStudyProvider></AppProviders>;}
