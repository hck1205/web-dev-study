import type { PlaygroundLanguage, TestCase } from "@/common/runtime";
export type { PlaygroundLanguage, TestCase, TestResult, RunResult } from "@/common/runtime";

export interface CodePlaygroundProps {
  initialCode: string;
  language?: PlaygroundLanguage;
  /** tests를 돌릴 함수 이름. 없으면 코드만 실행하고 console 출력을 보여 준다 */
  functionName?: string;
  tests?: TestCase[];
  /** "풀이 보기"로 바꿔 넣을 코드 */
  solution?: string;
  caption?: string;
  /** 무한 루프를 끊는 시간 (ms). 기본 2000 */
  timeoutMs?: number;
}
