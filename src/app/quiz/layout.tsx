import type { Metadata } from "@/common/routing/metadata";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: "퀴즈" };

export default function QuizLayout({ children }: { children: ReactNode }) {
  return children;
}
