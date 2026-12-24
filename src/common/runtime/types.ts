export type PlaygroundLanguage = "javascript" | "typescript";
export interface TestCase {
  args: unknown[];
  expected: unknown;
  label?: string;
  compare?: "exact" | "unordered";
}
export interface TestResult {
  label: string; expected: string; actual?: string; error?: string; pass: boolean; ms: number;
}
export type RunResult =
  | { status: "done"; tests: TestResult[]; logs: string[]; ms: number }
  | { status: "error"; message: string; logs: string[] }
  | { status: "timeout"; logs: string[] }
  | { status: "cancelled"; logs: string[] };
