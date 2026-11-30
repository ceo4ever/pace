import { lstatSync } from "node:fs";
import { basename, dirname, join, relative, sep } from "node:path";

export type ReviewStage = "pre" | "post" | "backlog";
type ReviewUnit = "task" | "backlog";

export interface ReviewScope {
  unit: ReviewUnit;
  root: string;
  stage: ReviewStage;
  ledgerTarget: string;
  lockTarget: string;
  ledgerTargets: string[];
  kind: "task" | "goal";
  name: string;
}

export function recordedStage(scope: ReviewScope, ledgerTarget: string, entry: { target: string }): ReviewStage {
  if (scope.unit === "backlog") return "backlog";
  return ledgerTarget === scope.lockTarget && entry.target.toLowerCase() === "task.md" ? "pre" : "post";
}

function findUnit(target: string): { unit: ReviewUnit; root: string } | undefined {
  let found: { unit: ReviewUnit; root: string } | undefined;
  for (let dir = dirname(target); dir !== dirname(dir); dir = dirname(dir)) {
    const parent = dirname(dir);
    if (basename(parent) === "backlogs" && /^BL\d{6}_\d{2}(?:_|$)/.test(basename(dir))) {
      found = { unit: "backlog", root: dir };
    }
    const project = dirname(parent);
    if (basename(parent) === "tasks" && /^T\d{2,}(?:_|$)/.test(basename(dir)) &&
        basename(dirname(project)) === "projects" && /^P\d{3,}(?:_|$)/.test(basename(project))) {
      found = { unit: "task", root: dir };
    }
  }
  return found;
}

/** 대상은 realpath로 정규화한 뒤 전달한다. 새 하위 경로도 루트·evidence 두 원장 중 하나에 귀속한다. */
export function reviewScope(target: string): ReviewScope | undefined {
  const found = findUnit(target);
  if (!found) return undefined;
  const { unit, root } = found;
  const evidence = join(root, "evidence");
  const taskRelative = relative(root, target);
  const ledgerDir = unit === "task" && taskRelative.startsWith("evidence" + sep) ? evidence : root;
  const ledgerTarget = join(ledgerDir, "TASK.md");
  const lockTarget = join(root, "TASK.md");
  const ledgerTargets = [lockTarget];
  if (unit === "task") {
    try {
      if (lstatSync(evidence).isDirectory()) ledgerTargets.push(join(evidence, "TASK.md"));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
  const name = relative(ledgerDir, target).split(sep).join("/");
  const stage = unit === "backlog" ? "backlog" : taskRelative.toLowerCase() === "task.md" ? "pre" : "post";
  return { unit, root, stage, ledgerTarget, lockTarget, ledgerTargets, kind: stage === "pre" ? "task" : "goal", name };
}
