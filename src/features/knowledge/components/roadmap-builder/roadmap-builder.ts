"use client";

import { useEffect, useMemo, useState } from "react";
import { ROLE_EXAMPLES, composeRoadmap, findAtoms, getRoadmapTargets } from "../../registry";
import type { KnowledgeAtom, KnowledgeRoadmap } from "../../registry";

import { useRecruiting } from "@/common/private-study/recruiting";
import { toRoadmap } from "@/features/recruiting/registry";

const KEY = "web-dev-study:knowledge-roadmaps:v1";
const DONE_KEY = "web-dev-study:knowledge-completed:v1";
const blank = (): KnowledgeRoadmap => ({ version: 1, title: "", company: "", sourceUrl: "", requirements: [], targets: [], requirementMappings: {} });

function isPlan(value: unknown, atomIds: ReadonlySet<string>): value is KnowledgeRoadmap {
  if (!value || typeof value !== "object") return false;
  const plan = value as KnowledgeRoadmap;
  return plan.version === 1 && [plan.title, plan.company, plan.sourceUrl].every(v => typeof v === "string")
    && Array.isArray(plan.requirements) && plan.requirements.every(v => typeof v === "string")
    && Array.isArray(plan.targets) && plan.targets.every(v => typeof v === "string" && atomIds.has(v))
    && !!plan.requirementMappings && typeof plan.requirementMappings === "object" && !Array.isArray(plan.requirementMappings)
    && Object.entries(plan.requirementMappings).every(([key, ids]) => plan.requirements.includes(key) && Array.isArray(ids) && ids.every(id => typeof id === "string" && atomIds.has(id)));
}

export function useRoadmapBuilder(atoms: KnowledgeAtom[]) {
  const { jobs } = useRecruiting();
  const atomIds = useMemo(() => new Set(atoms.map(atom => atom.id)), [atoms]);
  const [plan, setPlan] = useState<KnowledgeRoadmap>(blank);
  const [saved, setSaved] = useState<KnowledgeRoadmap[]>([]);
  const [completed, setCompleted] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [requirementText, setRequirementText] = useState("");
  const [importText, setImportText] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    try {
      const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      if (Array.isArray(raw)) setSaved(raw.filter((value): value is KnowledgeRoadmap => isPlan(value, atomIds)));
      const done: unknown = JSON.parse(localStorage.getItem(DONE_KEY) ?? "[]");
      if (Array.isArray(done)) setCompleted(done.filter((x): x is string => typeof x === "string" && atomIds.has(x)));
    } catch { setMessage("저장된 로드맵을 읽을 수 없습니다."); }
  }, [atomIds]);

  const requirements = useMemo(() => [...new Set(requirementText.split("\n").map(v => v.trim()).filter(Boolean))], [requirementText]);
  const roadmap = useMemo(() => composeRoadmap(atoms, getRoadmapTargets({ ...plan, requirements })), [atoms, plan, requirements]);
  const matches = useMemo(() => requirements.map(requirement => ({ requirement, atoms: findAtoms(atoms, requirement, 5) })), [atoms, requirements]);
  const results = useMemo(() => findAtoms(atoms, query, 30), [atoms, query]);
  const snapshot = { ...plan, requirements, requirementMappings: Object.fromEntries(Object.entries(plan.requirementMappings).filter(([key]) => requirements.includes(key))) };
  const done = roadmap.filter(({ atom }) => completed.includes(atom.id)).length;

  function load(value: KnowledgeRoadmap) {
    setPlan(value);
    setRequirementText(value.requirements.join("\n"));
    setMessage("");
  }
  function field(key: "title" | "company" | "sourceUrl", value: string) {
    setPlan(prev => ({ ...prev, [key]: value }));
  }
  function toggle(id: string) {
    setPlan(prev => ({ ...prev, targets: prev.targets.includes(id) ? prev.targets.filter(x => x !== id) : [...prev.targets, id] }));
  }
  function toggleMapping(requirement: string, id: string) {
    setPlan(prev => {
      const selected = Object.hasOwn(prev.requirementMappings, requirement) ? prev.requirementMappings[requirement] : [];
      return { ...prev, requirementMappings: { ...prev.requirementMappings, [requirement]: selected.includes(id) ? selected.filter(x => x !== id) : [...selected, id] } };
    });
  }
  function removeTarget(id: string) {
    setPlan(prev => ({ ...prev, targets: prev.targets.filter(x => x !== id), requirementMappings: Object.fromEntries(Object.entries(prev.requirementMappings).map(([key, ids]) => [key, ids.filter(x => x !== id)])) }));
  }
  function persist() {
    if (!plan.title.trim()) { setMessage("로드맵 이름을 입력하세요."); return; }
    const next = [...saved.filter(item => item.title !== plan.title || item.company !== plan.company), snapshot];
    try { localStorage.setItem(KEY, JSON.stringify(next)); setSaved(next); setMessage("이 브라우저에 로드맵을 저장했습니다."); }
    catch { setMessage("저장 실패: JSON으로 내보내세요."); }
  }
  function removeSaved() {
    const next = saved.filter(item => item.title !== plan.title || item.company !== plan.company);
    try { localStorage.setItem(KEY, JSON.stringify(next)); setSaved(next); setMessage("저장 목록에서 제거했습니다."); }
    catch { setMessage("저장 목록을 변경할 수 없습니다."); }
  }
  function toggleDone(id: string) {
    const next = completed.includes(id) ? completed.filter(x => x !== id) : [...completed, id];
    setCompleted(next);
    try { localStorage.setItem(DONE_KEY, JSON.stringify(next)); } catch { setMessage("진도는 현재 세션에만 유지됩니다."); }
  }
  function exportPlan() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url; link.download = "knowledge-roadmap.json"; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function importPlan() {
    try {
      const value: unknown = JSON.parse(importText);
      if (!isPlan(value, atomIds)) throw new Error("invalid");
      load(value); setImportText(""); setMessage("로드맵을 불러왔습니다.");
    } catch { setMessage("JSON 형식 또는 지식 ID가 올바르지 않습니다."); }
  }
  return { plan, saved, completed, query, setQuery, requirementText, setRequirementText, importText, setImportText, message, roadmap, matches, results, done, field, toggle, toggleMapping, removeTarget, persist, removeSaved, toggleDone, exportPlan, importPlan, load, blank, examples: [...ROLE_EXAMPLES, ...(jobs ?? []).map(toRoadmap)], atomCount: atoms.length, reviewedCount: atoms.filter(a => a.status === "reviewed").length };
}
