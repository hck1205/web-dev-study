// Only the reviewed graph is imported by application code. Full catalog is a static asset.
import generated from "./atoms.generated.json";
import { ROLE_EXAMPLES } from "./roles.generated";
import type { KnowledgeAtom } from "./types";
export type { KnowledgeAtom, KnowledgeRoadmap, PlannedAtom } from "./types";
export { composeRoadmap, findAtoms, getRoadmapTargets, validateGraph } from "./engine";
export const ATOMS = generated as KnowledgeAtom[];
export { ROLE_EXAMPLES };
