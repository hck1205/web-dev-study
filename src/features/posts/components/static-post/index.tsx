import { useEffect, useState, type ComponentType } from "react";
import { useParams } from "react-router-dom";
import * as runtime from "react/jsx-runtime";
import type { MDXComponents } from "mdx/types";
import { mdxComponents } from "@/common/components/mdx";
import { NotFound } from "@/common/components/not-found";
import { PostLayout } from "@/features/posts/components/post-layout";
import { POSTS } from "@/features/posts/registry";
import { SITE } from "@/common/config/site";

type Mdx = ComponentType<{ components?: MDXComponents }>;
type State = { slug: string; Content?: Mdx; error?: true };
const posts = new Map(POSTS.map(post => [post.slug, post]));
export default function StaticPost() {
  const { slug = "" } = useParams();
  const post = posts.get(slug);
  const [state, setState] = useState<State>({ slug: "" });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!post) return;
    let active = true;
    document.title = post.title + " · " + SITE.name;
    document.querySelector('meta[name="description"]')?.setAttribute("content", post.summary);
    import(/* @vite-ignore */ `/content/posts/${encodeURIComponent(slug)}.mjs`)
      .then(module => { if (active) setState({ slug, Content: module.default(runtime).default }); })
      .catch(() => { if (active) setState({ slug, error: true }); });
    return () => { active = false; };
  }, [slug, post, attempt]);
  if (!post) return <NotFound />;
  if (state.slug !== slug || !state.Content) return <div role="status" style={{ padding: "24px" }}>
    {state.slug === slug && state.error ? <>글을 불러오지 못했습니다. <button onClick={() => { setState({ slug: "" }); setAttempt(n => n + 1); }}>다시 시도</button></> : "글을 불러오는 중…"}
  </div>;
  const Content = state.Content;
  return <PostLayout key={slug}><Content components={mdxComponents} /></PostLayout>;
}
