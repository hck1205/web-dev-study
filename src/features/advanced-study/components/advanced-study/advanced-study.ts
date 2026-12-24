"use client";

import { useEffect, useState } from "react";
import { ADVANCED_UNITS } from "../../registry";

const STORAGE_KEY = "web-dev-study:advanced-study:completed";

export function useAdvancedStudy() {
  const [category, setCategory] = useState("");
  const [completed, setCompleted] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
      if (Array.isArray(saved)) setCompleted(saved.filter((value): value is string => typeof value === "string"));
    } catch {
      // 저장소를 읽을 수 없어도 학습 내용은 사용할 수 있다.
    }
  }, []);

  const units = [...ADVANCED_UNITS].sort((a, b) => b.date.localeCompare(a.date));
  const categories = [...new Set(units.map((unit) => unit.category))];
  const total = units.reduce((count, unit) => count + unit.tasks.length, 0);
  const done = units.reduce((count, unit) => count + unit.tasks.filter((_, index) => completed.includes(`${unit.id}:${index}`)).length, 0);

  function toggle(key: string) {
    const next = completed.includes(key) ? completed.filter((item) => item !== key) : [...completed, key];
    setCompleted(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // 브라우저 저장소를 쓸 수 없으면 현재 세션에서만 유지한다.
    }
  }

  return { category, setCategory, categories, units: category ? units.filter((unit) => unit.category === category) : units, completed, toggle, done, total };
}
