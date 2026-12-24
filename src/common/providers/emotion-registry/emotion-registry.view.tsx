"use client";
import { CacheProvider } from "@emotion/react";
import createCache from "@emotion/cache";
import { useState } from "react";
import type { EmotionRegistryProps } from "./emotion-registry.type";

export function EmotionRegistry({ children }: EmotionRegistryProps) {
  const [cache] = useState(() => createCache({ key: "css" }));
  return <CacheProvider value={cache}>{children}</CacheProvider>;
}
