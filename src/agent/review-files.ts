import { realpathSync } from "node:fs";
import { basename, dirname, join, resolve, sep } from "node:path";
import { LEDGER_LIMIT, regularBytes, utf8 } from "../project/handoff-files.ts";
import { safeTeamPath } from "../team/store.ts";
import { AgentError } from "./contract.ts";
import { ledgerPath, lockPath, RECORDS_DIR, RECOVERY_LOCK_FILE } from "./review-log.ts";
import type { ReviewScope } from "./review-scope.ts";

/** 링크 별칭으로 열어도 같은 대상에는 같은 원장을 쓴다 */
export function realTarget(path: string): string {
  try { return realpathSync.native(path); } catch { throw new AgentError("invalid_request", `대상이 없다: ${path}`); }
}

export function readReviewRecord(ledgerTarget: string, record: string): string {
  return utf8(regularBytes(safeTeamPath(dirname(ledgerTarget), record), LEDGER_LIMIT));
}

export function checkOut(out: string, target: string, ledgers: readonly string[], scope?: ReviewScope): void {
  let real: string;
  try { real = join(realpathSync(dirname(resolve(out))), basename(out)); } catch { throw new AgentError("invalid_request", `--out 폴더가 없다: ${out}`); }
  // 쓰기는 rename 교체라 링크·하드링크 너머 파일을 고치지 않는다 — 여기서는 관리 파일의 이름 자체를 바꿔 끼우지 못하게만 막는다
  // 대소문자를 구분하지 않는 볼륨(macOS·Windows 기본)에서는 철자만 다른 경로가 같은 파일이다 — 비교는 대소문자 무시
  const low = real.toLowerCase();
  const managed = ledgers.some((ledger) => {
    const records = join(dirname(ledger), RECORDS_DIR).toLowerCase();
    return [ledgerPath(ledger), lockPath(ledger), join(dirname(ledger), RECOVERY_LOCK_FILE)].some((p) => p.toLowerCase() === low) || low === records || low.startsWith(records + sep);
  });
  const historicalReports = scope && dirname(low) === scope.root.toLowerCase()
    && (["review-followups.jsonl", "pre-review.json", "review-applied.json"].includes(basename(low)) || /^review-(confirmation-[a-f0-9-]+|escalation-(pre|post|backlog))\.json$/.test(basename(low)));
  const parts = low.split(sep);
  const calls = parts.some((part, index) => {
    if (part !== "calls") return false;
    const owner = parts[index - 1] ?? "", group = parts[index - 2];
    return group === "projects" && /^p\d{3}_/.test(owner) || group === "backlogs" && /^bl\d{6}_\d{2}_/.test(owner);
  });
  if (calls) throw new AgentError("invalid_request", "--out이 에이전트 호출 원장 폴더를 가리킨다");
  // 검토 단위의 루트 TASK.md는 계약 입력이다 — 사본으로 바꿔 끼우지 않는다.
  const contract = scope !== undefined && low === scope.lockTarget.toLowerCase();
  if (target.toLowerCase() === low || managed || historicalReports || contract) {
    throw new AgentError("invalid_request", "--out이 대상·검토 원장·잠금 파일·기록 파일·폴더·태스크 계약을 가리킨다");
  }
}
