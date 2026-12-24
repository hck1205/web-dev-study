import type { Metadata } from "@/common/routing/metadata";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: "글 지도" };

export default function MapLayout({ children }: { children: ReactNode }) {
  return children;
}
