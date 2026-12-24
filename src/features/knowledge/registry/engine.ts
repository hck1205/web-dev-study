import type { KnowledgeAtom, PlannedAtom } from "./types";

export function validateGraph(atoms: KnowledgeAtom[]) {
  const byId = new Map(atoms.map(atom => [atom.id, atom]));
  if (byId.size !== atoms.length) throw new Error("Duplicate atom ID");
  for (const atom of atoms) {
    if (!atom.id || !atom.title || !atom.source.href) throw new Error("Invalid atom: " + atom.id);
    if (atom.status === "reviewed" && (!atom.summary || !atom.outcome)) throw new Error("Incomplete reviewed atom: " + atom.id);
    for (const id of atom.requires) {
      if (!byId.has(id)) throw new Error("Missing prerequisite: " + id);
      if (atom.status === "reviewed" && byId.get(id)?.status !== "reviewed") throw new Error("Unreviewed prerequisite: " + id);
    }
  }
  const done = new Set<string>();
  const active = new Set<string>();
  function visit(id: string) {
    if (active.has(id)) throw new Error("Prerequisite cycle: " + id);
    if (done.has(id)) return;
    active.add(id);
    for (const dep of byId.get(id)!.requires) visit(dep);
    active.delete(id);
    done.add(id);
  }
  for (const id of byId.keys()) visit(id);
}

export function composeRoadmap(atoms: KnowledgeAtom[], targets: string[]): PlannedAtom[] {
  const byId = new Map(atoms.map(atom => [atom.id, atom]));
  const wanted = new Set(targets);
  const done = new Set<string>();
  const active = new Set<string>();
  const plan: PlannedAtom[] = [];
  function visit(id: string) {
    if (done.has(id)) return;
    if (active.has(id)) throw new Error("Prerequisite cycle: " + id);
    const atom = byId.get(id);
    if (!atom) throw new Error("Unknown atom: " + id);
    active.add(id);
    for (const dep of atom.requires) visit(dep);
    active.delete(id);
    done.add(id);
    plan.push({ atom, role: wanted.has(id) ? "target" : "prerequisite" });
  }
  for (const id of targets) visit(id);
  return plan;
}

const normalize = (value: string) => value.normalize("NFKC").toLowerCase().trim();
export function findAtoms(atoms: KnowledgeAtom[], query: string, limit = 20) {
  const q = normalize(query);
  if (!q) return [];
  const tokens = q.split(/\s+/).filter(Boolean);
  return atoms.flatMap(atom => {
    const title = normalize(atom.title);
    const aliases = atom.aliases.map(normalize);
    const topic = normalize(atom.topic);
    const fields = [title, ...aliases, topic];
    const exact = fields.some(field => field === q);
    const phrase = fields.some(field => field.includes(q));
    const coverage = tokens.filter(token => fields.some(field => field.includes(token))).length;
    if (!exact && !phrase && coverage !== tokens.length) return [];
    const score = (exact ? 100 : phrase ? 30 : 10) + (title.includes(q) ? 12 : 0) + (atom.status === "reviewed" ? 6 : 0);
    return [{ atom, score }];
  }).sort((a, b) => b.score - a.score || a.atom.id.localeCompare(b.atom.id)).slice(0, limit).map(item => item.atom);
}

export function getRoadmapTargets(plan: { targets: string[]; requirements: string[]; requirementMappings: Record<string, string[]> }) {
  return [...new Set([...plan.targets, ...plan.requirements.flatMap(requirement => Object.hasOwn(plan.requirementMappings, requirement) ? plan.requirementMappings[requirement] : [])])];
}
