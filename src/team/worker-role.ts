import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { LEGACY_TEAM_DIR, parseTeamSource, TEAM_AGENTS_DIR, type TeamMember } from "./model.ts";
import { findTeamSource, readTeamFile } from "./store.ts";
import { roleContext } from "./instructions.ts";
import { resolveTeamSettings } from "../core/worker-tiers.ts";
import { resolveWorkerSettings } from "../core/worker-settings.ts";
import { safeRoleName, safeRoleSetting, validStartRole, type StartRoleRecord } from "../project/role-record.ts";
export interface WorkerRole {
  member: TeamMember;
  source: StartRoleRecord["source"];
  settings: { model: string; effort?: string };
  context?: string;
}
/** Definitions are strict. PROJECT discovery preserves legacy reads until a role is selected. */
/** `git` = leading global options; `project new` passes its lazy-fetch policy, start keeps the default. */
function refText(root: string, ref: string, path: string, strict = true, git: string[] = []): string | null {
  const env: NodeJS.ProcessEnv = { ...process.env, GIT_OPTIONAL_LOCKS: "0", GIT_NO_LAZY_FETCH: "1", GIT_TERMINAL_PROMPT: "0" };
  for (const key of ["GIT_DIR", "GIT_WORK_TREE", "GIT_COMMON_DIR", "GIT_INDEX_FILE"]) delete env[key];
  const run = (args: string[], maxBuffer = 65537) => {
    const r = spawnSync("git", [...git, "--literal-pathspecs", "-c", "core.fsmonitor=false", "-C", root, ...args], { env, timeout: 5000, maxBuffer });
    if (r.status !== 0 || r.error) throw new Error(`역할 원본 ref를 읽을 수 없다: ${path}`);
    return r.stdout;
  };
  const entry = run(["ls-tree", "-z", ref, "--", path]).toString("utf8");
  if (!entry) return null;
  const match = /^(100644|100755|120000) blob ([a-f0-9]{40}|[a-f0-9]{64})\t([^\x00]+)\x00$/.exec(entry);
  if (!match || match[3] !== path) {
    if (!strict) return null;
    throw new Error(`역할 ref 원본은 일반 파일이어야 한다: ${path}`);
  }
  if (strict && match[1] === "120000") throw new Error(`역할 ref 원본은 일반 파일이어야 한다: ${path}`);
  const size = Number(run(["cat-file", "-s", match[2]!], 128).toString("utf8").trim());
  if (!Number.isSafeInteger(size) || size < 0 || (strict && size > 65536)) throw new Error(`역할 ref 파일 크기 초과: ${path}`);
  const bytes = run(["cat-file", "blob", match[2]!], strict ? 65537 : Math.max(65537, size + 1));
  const text = bytes.toString("utf8");
  if (strict && !Buffer.from(text).equals(bytes)) throw new Error(`역할 ref UTF-8 오류: ${path}`);
  return text;
}
/** Blob names directly under a committed team folder; strict reading stays in refText. */
function refTeamFiles(root: string, ref: string, dir: string, git: string[]): string[] {
  const env: NodeJS.ProcessEnv = { ...process.env, GIT_OPTIONAL_LOCKS: "0", GIT_NO_LAZY_FETCH: "1", GIT_TERMINAL_PROMPT: "0" };
  for (const key of ["GIT_DIR", "GIT_WORK_TREE", "GIT_COMMON_DIR", "GIT_INDEX_FILE"]) delete env[key];
  const list = (path: string) => {
    const r = spawnSync("git", [...git, "--literal-pathspecs", "-c", "core.fsmonitor=false", "-C", root, "ls-tree", "-z", ref, "--", path], { env, timeout: 5000, maxBuffer: 8 << 20 });
    if (r.status !== 0 || r.error) throw new Error(`팀 원본 목록을 읽을 수 없다: ${dir}`);
    return r;
  };
  // The folder itself must be a tree; a committed link or file in its place is a damaged team, not an empty one.
  const self = list(dir).stdout.toString("utf8").split("\0").filter(Boolean);
  if (self.some((entry) => !/^\d+ tree /.test(entry))) throw new Error(`팀 폴더는 일반 디렉터리여야 한다: ${dir}`);
  const r = list(`${dir}/`);
  return r.stdout.toString("utf8").split("\0").filter(Boolean).flatMap((entry) => {
    const match = /^\d+ (\w+) [a-f0-9]+\t([^\x00]+)$/.exec(entry);
    if (!match || !match[2]!.startsWith(`${dir}/`)) throw new Error(`팀 원본 목록 형식 오류: ${dir}`);
    const file = match[2]!.slice(dir.length + 1);
    if (file.includes("/") || !file.endsWith(".md") || (dir === LEGACY_TEAM_DIR && file === "resources.md")) return [];
    // A member-shaped name that is not a blob (folder, submodule) is a damaged team, never skipped.
    if (match[1] !== "blob") throw new Error(`팀 원본은 일반 파일이어야 한다: ${match[2]}`);
    return [file];
  });
}
function gitEnv(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env, GIT_OPTIONAL_LOCKS: "0", GIT_NO_LAZY_FETCH: "1", GIT_TERMINAL_PROMPT: "0" };
  for (const key of ["GIT_DIR", "GIT_WORK_TREE", "GIT_COMMON_DIR", "GIT_INDEX_FILE"]) delete env[key];
  return env;
}
function gitOut(root: string, args: string[], git: string[]): string {
  const r = spawnSync("git", [...git, "--literal-pathspecs", "-c", "core.fsmonitor=false", "-C", root, ...args], { env: gitEnv(), timeout: 5000, maxBuffer: 8 << 20 });
  if (r.error || r.status !== 0) throw new Error("팀 원본 트리를 읽을 수 없다");
  return r.stdout.toString("utf8");
}
/**
 * `project new` reads objects on its own initiative, so it must never fetch a missing one from a promisor remote.
 * Every object read carries `--no-lazy-fetch` (a missing object then fails → blank; never retried without it).
 * A Git that does not know the option gets no discovery at all (owner decision A-1): blank, `new` still succeeds.
 * Decided per call with the same `git` and environment as the reads; start and shared Git paths are unchanged.
 */
function newReadOptions(): string[] {
  const probe = spawnSync("git", ["--no-lazy-fetch", "--version"], { env: gitEnv(), timeout: 5000, maxBuffer: 1 << 16 });
  if (probe.error || probe.status !== 0) throw new Error("Git이 지연 가져오기 차단(--no-lazy-fetch)을 지원하지 않는다");
  return ["--no-lazy-fetch"];
}
/** Case- and normalization-insensitive key: what a case-folding filesystem (e.g. APFS, NTFS) may treat as the same name. */
const fold = (name: string) => name.normalize("NFC").toUpperCase().toLowerCase().normalize("NFC");
/**
 * `new` reads the commit; start later opens the checked-out files. Fill only when every path start looks up
 * means the same thing in any checkout: no entry beside a looked-up name may fold onto it with another spelling.
 */
function assertLookupNamesUnambiguous(root: string, ref: string, members: string[], git: string[]): void {
  const entries = (dir: string) => gitOut(root, ["ls-tree", "-z", "--name-only", ref, ...(dir ? ["--", `${dir}/`] : [])], git).split("\0").filter(Boolean).map((path) => path.slice(dir ? dir.length + 1 : 0));
  const files = members.map((name) => `${name}.md`);
  for (const [dir, lookups] of [["", [".pace"]], [".pace", ["team"]], [".pace/team", ["agents", ...files]], [TEAM_AGENTS_DIR, files]] as const) {
    const wanted = new Map(lookups.map((name) => [fold(name), name]));
    for (const entry of entries(dir)) {
      const name = wanted.get(fold(entry));
      if (name !== undefined && name !== entry) throw new Error(`팀 원본 경로 별칭: ${dir}/${entry}`);
    }
  }
}
/** `project new` only: the committed team (the HEAD that start checks out) names exactly one lead → its name. None, many, or any unreadable source → undefined. */
export function soleLeadRole(root: string, head = "HEAD"): string | undefined {
  try {
    const git = newReadOptions();
    // One commit for every read: a HEAD that moves mid-discovery must not mix two trees.
    const ref = gitOut(root, ["rev-parse", "--verify", "--quiet", `${head}^{commit}`], git).trim();
    if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(ref)) throw new Error("HEAD 커밋을 확인할 수 없다");
    const names = [...new Set([TEAM_AGENTS_DIR, LEGACY_TEAM_DIR].flatMap((dir) => refTeamFiles(root, ref, dir, git)).map((file) => file.slice(0, -3)))];
    assertLookupNamesUnambiguous(root, ref, names, git);
    const leads = names.flatMap((name) => {
      const source = findTeamSource(name, (path) => refText(root, ref, path, true, git));
      if (!source) throw new Error(`팀 역할 원본이 없다: ${name}`);
      return parseTeamSource(source.text, name, source.path).role === "lead" ? [{ name }] : [];
    });
    return leads.length === 1 && safeRoleName(leads[0]!.name) ? leads[0]!.name : undefined;
  } catch {
    return undefined;
  }
}
function projectRole(project: string): string | undefined {
  const text = project.replace(/<!--[\s\S]*?(?:-->|$)/g, "");
  const at = text.search(/\n## /), head = at < 0 ? text : text.slice(0, at);
  const rows = [...head.matchAll(/^- 작업자 역할:[ \t]*(.*)$/gm)];
  const values = rows.map((row) => row[1]?.trim().replace(/^`([^`]+)`$/, "$1")).filter((value) => value && !["없음", "-", "—"].includes(value));
  if (!values.length) return undefined;
  if (rows.length > 1) throw new Error("PROJECT.md 작업자 역할이 중복됐다");
  return values[0];
}
export function resolveWorkerRole(root: string, projectPath: string, options: { role?: string; ref?: string; projectRef?: string; agent?: string | (() => string); model?: string; effort?: string; env?: NodeJS.ProcessEnv }): WorkerRole | undefined {
  const read = (path: string) => options.ref ? refText(root, options.ref, path) : readTeamFile(root, path);
  if (isAbsolute(projectPath) || projectPath.includes("\\") || projectPath.split("/").some((part) => !part || part === "." || part === "..")) throw new Error("역할 선택 PROJECT 상대 경로 오류");
  let name = options.role;
  if (name === undefined) {
    let project: string | null;
    if (options.projectRef) project = refText(root, options.projectRef, projectPath, false);
    else {
      try { project = readFileSync(join(root, projectPath), "utf8"); }
      catch (error) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined; throw error; }
    }
    name = project === null ? undefined : projectRole(project);
    if (name !== undefined) {
      const checked = options.projectRef ? refText(root, options.projectRef, projectPath) : readTeamFile(root, projectPath);
      if (checked === null || projectRole(checked) !== name) throw new Error("PROJECT 역할 선택이 검증 중 달라졌다");
    }
  }
  if (name === undefined) return undefined;
  if (!safeRoleName(name)) throw new Error("작업자 역할은 비밀 후보 없는 유효한 팀 구성원 이름이어야 한다");
  const agent = typeof options.agent === "function" ? options.agent() : options.agent;
  if (agent !== "claude" && agent !== "codex") throw new Error("팀 역할은 --agent claude|codex에서 지원한다");
  let source: ReturnType<typeof findTeamSource>;
  try { source = findTeamSource(name, read); } catch (error) {
    if (options.ref) throw new Error(`사용할 수 있는 팀 역할이 없다: ${name} (ref 원본 누락·종류·크기·UTF-8 확인)`, { cause: error });
    throw error;
  }
  if (!source) throw new Error(`팀 역할이 없다: ${name}`);
  const member = parseTeamSource(source.text, name, source.path), tier = resolveTeamSettings(agent, member.tier, options.env);
  const resolved = resolveWorkerSettings(agent, options.model ?? tier.model, options.effort ?? tier.effort, options.env);
  if (!safeRoleSetting(resolved.model) || (resolved.effort !== undefined && !safeRoleSetting(resolved.effort))) throw new Error("역할 model·effort는 비밀·선행 대시·제어문자 없는 1024자 이하 문자열이어야 한다");
  // ref 검사는 시작 후보를 확인한다. 실행 직전 실제 checkout에서 컨텍스트도 읽는다.
  const context = options.ref ? undefined : roleContext(root, name);
  return { member, source: options.role === undefined ? "project" : "option", settings: { model: resolved.model, ...(resolved.effort !== undefined ? { effort: resolved.effort } : {}) }, context };
}
export function roleInstruction(role: WorkerRole): string {
  const definition = `먼저 ${role.member.source}를 읽고 팀 구성원 ${role.member.name}의 정의대로 일한다(시작 검증은 CRLF를 LF로 정규화한 UTF-8 텍스트의 SHA256 ${role.member.hash}). 원본을 읽을 수 없거나 이 정규화 지문이 다르거나 역할을 적재하지 못하면 일반 역할로 대신 수행하지 말고 보류하여 코디네이터에게 올린다. model/effort는 실행 인자로 별도 전달한 요청값이며 tools는 안내이고 권한 제한이 적용된 것은 아니다.`;
  return role.context ? `${definition}\n\n${role.context}\n` : definition;
}
export function startRoleRecord(role: WorkerRole, status: StartRoleRecord["settingsStatus"]): StartRoleRecord {
  const record: StartRoleRecord = { name: role.member.name, source: role.source, definition: role.member.source, hash: role.member.hash, method: "prompt", ...role.settings, settingsStatus: status, toolsPermissionApplied: false, runtimeObserved: false };
  if (!validStartRole(record)) throw new Error("시작 역할 기록이 올바르지 않다");
  return record;
}
