// 검토 원장과 판정 증거에 남아 있는 옛 필드를 읽는다.
export type LineRange = { from: number; to: number };
export type PermissionInput = { mode: "probe" | "implementation"; paths: string[]; protected: LineRange[] };
export type ReviewPermission = PermissionInput & { base: string; task_mode: "100644" | "100755" };
export type PermissionBasis = Pick<ReviewPermission, "base" | "task_mode">;

export function isGitObject(value: unknown): value is string {
  return typeof value === "string" && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(value);
}

export function permissionPath(value: unknown): value is string {
  return typeof value === "string" && value.isWellFormed() && !/[\\:\p{Cc}\p{Cf}]/u.test(value) &&
    value.split("/").every((part) => part !== "" && part !== "." && part !== ".." && part.toLowerCase() !== ".git");
}

function validRange(value: unknown): value is LineRange {
  if (!value || typeof value !== "object") return false;
  const { from, to } = value as Record<string, unknown>;
  return Number.isSafeInteger(from) && Number.isSafeInteger(to) && Number(from) > 0 && Number(to) >= Number(from);
}

export function parsePermission(value: unknown): PermissionInput | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const { mode, paths, protected: protectedLines } = value as Record<string, unknown>;
  if ((mode !== "probe" && mode !== "implementation") || !Array.isArray(paths) || !paths.every(permissionPath) ||
      new Set(paths.map((path) => path.toLowerCase())).size !== paths.length ||
      !Array.isArray(protectedLines) || !protectedLines.every(validRange)) return null;
  return { mode, paths, protected: protectedLines.map(({ from, to }) => ({ from, to })) };
}

export function parsePermissionBasis(value: unknown): PermissionBasis | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const { base, task_mode } = value as Record<string, unknown>;
  return isGitObject(base) && (task_mode === "100644" || task_mode === "100755") ? { base, task_mode } : null;
}

export function matchesPermissionBasis(expected: PermissionBasis | undefined, value: unknown): boolean {
  if (!expected) return value === undefined;
  const parsed = parsePermissionBasis(value);
  return parsed?.base === expected.base && parsed.task_mode === expected.task_mode;
}

export function parseGrantedPermission(value: unknown): ReviewPermission | null {
  const permission = parsePermission(value);
  const basis = parsePermissionBasis(value);
  return permission && basis ? { ...permission, ...basis } : null;
}

export function samePermission(first: ReviewPermission, second: ReviewPermission): boolean {
  return JSON.stringify(first) === JSON.stringify(second);
}
