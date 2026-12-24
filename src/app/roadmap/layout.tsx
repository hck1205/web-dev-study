import type { Metadata } from "@/common/routing/metadata";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: "로드맵" };

export default function RoadmapLayout({ children }: { children: ReactNode }) {
  return children;
}
