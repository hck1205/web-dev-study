// Only these learning records may be synced. Never include arbitrary browser storage.
const keys = new Set(["bookmarks","study-progress","vocab-progress","web-dev-study:advanced-study:completed","web-dev-study:knowledge-roadmaps:v1","web-dev-study:knowledge-completed:v1","web-dev-study:algorithm-progress:v1","web-dev-study:algorithm-mock:v1","web-dev-study:algorithm-language"]);
export function allowedKey(key: string) {
  return keys.has(key) || /^web-dev-study:algorithm-draft:(?:leetcode-[a-z0-9-]{1,120}|scratch):(javascript|typescript)$/.test(key) || /^web-dev-study:algorithm-assisted:leetcode-[a-z0-9-]{1,120}$/.test(key);
}
export type Snapshot = Record<string, string>;
export const MAX_BYTES = 1_000_000;
export function validSnapshot(value: unknown): value is Snapshot {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const entries = Object.entries(value);
  return entries.length <= 650 && entries.every(([key, val]) => {
    if (!allowedKey(key) || typeof val !== "string" || val.length > 220000) return false;
    try { JSON.parse(val); return true; } catch { return false; }
  }) && new TextEncoder().encode(JSON.stringify(value)).length <= MAX_BYTES;
}
