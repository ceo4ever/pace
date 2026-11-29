import { lstatSync, readdirSync, realpathSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { regularBytes, utf8 } from "../project/handoff-files.ts";
import { AgentError } from "./contract.ts";
import { reviewBudgetScope, type ReviewBudgetScope } from "./review-budget.ts";
import { FOLLOWUPS_FILE } from "./review-followup.ts";
import { acquireLock, ledgerPath, lockPath, RECORDS_DIR } from "./review-log.ts";

const TEXT_LIMIT = 16 * 1024 * 1024;

function reject(message: string): never { throw new AgentError("invalid_request", message); }

export function reviewIdentity(value: unknown): value is string {
  return typeof value === "string" && /^[a-z][a-z0-9_-]{0,63}$/.test(value);
}

export function reviewInput(file: string): string {
  try { return utf8(regularBytes(file, TEXT_LIMIT)); }
  catch { return reject("검토 입력을 안전한 일반 UTF-8 파일로 읽을 수 없다"); }
}

export function assertManagedFile(file: string, directory = false): boolean {
  try {
    const stat = lstatSync(file);
    if (directory ? stat.isDirectory() : stat.isFile() && stat.nlink === 1) return true;
    return reject("검토 관리 경로가 일반 파일·디렉터리가 아니다");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
    throw error;
  }
}

export function reviewTarget(input?: string) {
  if (!input) return reject("--target이 필요하다");
  const lexical = resolve(input);
  try {
    const scope = reviewBudgetScope(lexical);
    if (!scope || !lstatSync(lexical).isFile()) throw new Error();
    const parent = scope.unit === "task" ? dirname(dirname(scope.root)) : scope.root;
    const root = dirname(dirname(parent));
    const candidate = realpathSync.native(lexical);
    if (join(realpathSync.native(root), relative(root, lexical)) !== candidate) throw new Error();
    return candidate;
  } catch { return reject("검토 대상은 단위 안의 링크 없는 일반 파일이어야 한다"); }
}

export function lockReviewScope(scope: ReviewBudgetScope): () => void {
  for (const target of scope.ledgerTargets) {
    assertManagedFile(ledgerPath(target));
    const records = join(dirname(target), RECORDS_DIR);
    if (assertManagedFile(records, true)) {
      for (const name of readdirSync(records)) {
        if (/^R\d+\.json$/.test(name)) assertManagedFile(join(records, name));
      }
    }
  }
  assertManagedFile(join(scope.root, FOLLOWUPS_FILE));
  assertManagedFile(lockPath(scope.lockTarget));
  return acquireLock(scope.lockTarget);
}
