import type { Metadata } from "@/common/routing/metadata";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: "심화 학습" };

export default function AdvancedStudyLayout({ children }: { children: ReactNode }) {
  return children;
}
