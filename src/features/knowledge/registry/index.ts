// Only the reviewed graph is imported by application code. Full catalog is a static asset.
import generated from "./atoms.generated.json";
import roleData from "./roles.generated.json";
import type { KnowledgeAtom, KnowledgeRoadmap } from "./types";
export type { KnowledgeAtom, KnowledgeRoadmap, PlannedAtom } from "./types";
export { composeRoadmap, findAtoms, getRoadmapTargets, validateGraph } from "./engine";
export const ATOMS = generated as KnowledgeAtom[];
export const ROLE_EXAMPLES = roleData as KnowledgeRoadmap[];
