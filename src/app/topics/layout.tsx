import type { Metadata } from "@/common/routing/metadata";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: "Topics" };

export default function TopicsLayout({ children }: { children: ReactNode }) {
  return children;
}
