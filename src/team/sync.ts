import { unlinkSync } from "node:fs";
import { join } from "node:path";
import { writeFileAtomic } from "../core/fsutil.ts";
import { resolveTeamSettings, validateTeamSettings, type TeamExecutionSettings } from "../core/worker-tiers.ts";
import { normalizeLines, sha256, teamDescription, teamSourcePath, type TeamMember } from "./model.ts";
import { loadTeam, loadTeamMember, readTeamFile, safeTeamPath, teamFiles } from "./store.ts";
import { roleContext, teamRoleInstructions } from "./instructions.ts";
import { assertMemoryVisibility, projectMemoryDir } from "../memory/memory.ts";
import { readRoleMemory, roleMemoryContent, stageRoleMemory, withRoleMemoryLock, type TeamFileChange } from "../memory/role-memory.ts";

export type TeamHost = "claude" | "codex";
export interface TeamDifference { path: string; kind: "missing" | "source" | "settings" | "content" | "orphan" }
const MARKER = "# pace-team-generated: ";
const sourceLine = "# pace-team-source-sha256: ";
const mappingLine = "# pace-team-mapping: ";
const mappingHashLine = "# pace-team-mapping-sha256: ";
const encoded = (settings: TeamExecutionSettings) => JSON.stringify({ model: settings.model, effort: settings.effort });
function instructions(member: TeamMember, context: string): string {
  const { name, role, stage, tier, resources, tools } = member;
  return `생성물 — 원본 ${member.source}\n역할 메타: ${JSON.stringify({ name, role, stage, tier, resources, tools })}\n도구 안내는 권한 제한이 아니다. 부모 도구를 상속하며 실행 측 권한 설정을 따른다.\n\n${teamRoleInstructions(member, context)}`;
}
export function renderTeamMember(member: TeamMember, host: TeamHost, settings: TeamExecutionSettings, context: string): string {
  validateTeamSettings(settings);
  const mapping = encoded(settings);
  const comments = [MARKER + member.source, sourceLine + member.hash, mappingLine + mapping, mappingHashLine + sha256(mapping)];
  const quote = JSON.stringify;
  if (host === "claude") return ["---", ...comments, `name: ${quote(member.name)}`, `description: ${quote(teamDescription(member))}`, `model: ${quote(settings.model)}`, `effort: ${quote(settings.effort)}`, "---", instructions(member, context)].join("\n") + "\n";
  return [...comments, `name = ${quote(member.name)}`, `description = ${quote(teamDescription(member))}`, `model = ${quote(settings.model)}`, `model_reasoning_effort = ${quote(settings.effort)}`, `developer_instructions = ${quote(instructions(member, context))}`, ""].join("\n");
}
function metadata(text: string): { source: string; hash?: string; settings?: TeamExecutionSettings } | null {
  const lines = normalizeLines(text).split("\n");
  const offset = lines[0] === "---" ? 1 : 0;
  const first = lines[offset];
  if (!first?.startsWith(MARKER)) return null;
  const source = first.slice(MARKER.length);
  const result: { source: string; hash?: string; settings?: TeamExecutionSettings } = { source };
  if (lines[offset + 1]?.startsWith(sourceLine)) result.hash = lines[offset + 1]!.slice(sourceLine.length);
  try {
    if (!lines[offset + 2]?.startsWith(mappingLine) || !lines[offset + 3]?.startsWith(mappingHashLine)) return result;
    const settings: unknown = JSON.parse(lines[offset + 2]!.slice(mappingLine.length));
    validateTeamSettings(settings);
    if (sha256(encoded(settings)) === lines[offset + 3]!.slice(mappingHashLine.length)) result.settings = settings;
  } catch { /* 표지가 손상되면 내용 차이로 판정한다. */ }
  return result;
}
function planTeamMember(root: string, member: TeamMember, memory: ReturnType<typeof roleMemoryContent>, env?: NodeJS.ProcessEnv) {
  const context = roleContext(root, member.name, memory.text);
  const differences: TeamDifference[] = [];
  const sources = [member.source];
  if (member.source === teamSourcePath(member.name)) sources.push(teamSourcePath(member.name, true));
  const changes: TeamFileChange[] = (["claude", "codex"] as const).map((host) => {
    const path = `.${host}/agents/${member.name}.${host === "claude" ? "md" : "toml"}`;
    const settings = resolveTeamSettings(host, member.tier, env);
    const after = renderTeamMember(member, host, settings, context);
    if (Buffer.byteLength(after) > 65536) throw new Error(`생성물 크기 초과: ${path}`);
    const before = readTeamFile(root, path);
    if (before === null) differences.push({ path, kind: "missing" });
    else {
      const meta = metadata(before);
      if (!meta || !sources.includes(meta.source)) throw new Error(`사용자 소유 출력과 충돌한다: ${path}`);
      if (meta.source !== member.source || meta.hash !== member.hash) differences.push({ path, kind: "source" });
      if (meta.settings && encoded(meta.settings) !== encoded(settings)) differences.push({ path, kind: "settings" });
      // 이전 매핑으로 비교하여 설정 차이가 손수정을 가리지 않게 한다.
      if (!meta.settings || normalizeLines(before) !== renderTeamMember({ ...member, source: meta.source }, host, meta.settings, context)) differences.push({ path, kind: "content" });
    }
    return { path, before, after };
  });
  assertMemoryVisibility(projectMemoryDir(root), changes.flatMap(({ path, before, after }) =>
    before === after ? [] : memory.sources.map((source) => ({ source: join(root, source), destination: join(root, path) }))));
  return { changes, differences };
}

function replaceTeamFile(root: string, { path, before, after }: TeamFileChange): void {
  if (readTeamFile(root, path) !== before) throw new Error(`팀 파일이 동기화 준비 중 변경되었다: ${path}`);
  const destination = safeTeamPath(root, path);
  if (after === null) unlinkSync(destination);
  else writeFileAtomic(destination, after);
}

function applyTeamChanges(root: string, changes: TeamFileChange[]): void {
  const applied: TeamFileChange[] = [];
  try {
    for (const change of changes) {
      if (change.before === change.after) continue;
      replaceTeamFile(root, change);
      applied.push(change);
    }
  } catch (error) {
    const failed: string[] = [];
    for (const { path, before, after } of applied.reverse()) {
      try { replaceTeamFile(root, { path, before: after, after: before }); }
      catch { failed.push(path); }
    }
    if (failed.length) throw new Error(`팀 파일 복원 실패: ${failed.join(", ")}`, { cause: error });
    throw error;
  }
}

export function withRoleMemory<T>(root: string, name: string, write: boolean, action: (dir: string) => T): T {
  if (!write) return readRoleMemory(root, name, action);
  return withRoleMemoryLock(root, name, (lock) => {
    const candidate = stageRoleMemory(root, name, lock, action);
    const member = loadTeamMember(root, name);
    const output = planTeamMember(root, member, candidate.memory);
    applyTeamChanges(root, [...output.changes, ...candidate.changes]);
    return candidate.result;
  });
}

export function syncTeam(root: string, options: { check?: boolean; env?: NodeJS.ProcessEnv } = {}): { members: number; differences: TeamDifference[] } {
  const members = loadTeam(root);
  const plans = members.map((member) => ({
    name: member.name,
    ...planTeamMember(root, member, roleMemoryContent(root, member.name), options.env),
  }));
  const differences = plans.flatMap((plan) => plan.differences);
  const expected = new Set(plans.flatMap((plan) => plan.changes.map(({ path }) => path)));
  for (const host of ["claude", "codex"] as const) {
    const dir = `.${host}/agents`, extension = host === "claude" ? ".md" : ".toml";
    for (const file of teamFiles(root, dir, extension)) {
      const path = `${dir}/${file}`;
      if (expected.has(path)) continue;
      const text = readTeamFile(root, path);
      if (text !== null && metadata(text)) differences.push({ path, kind: "orphan" });
    }
  }
  if (!options.check && differences.some((item) => item.kind === "orphan")) throw new Error("원본 없는 관리 생성물이 있다 — 자동 삭제하지 않는다. sync --check로 확인하세요");
  if (!options.check) for (const { name, changes } of plans) {
    if (changes.every(({ before, after }) => before === after)) continue;
    withRoleMemoryLock(root, name, () => {
      // 전체 사전 검사 뒤 다른 메모리 명령이 먼저 끝났을 수 있다.
      const member = loadTeamMember(root, name);
      const latest = planTeamMember(root, member, roleMemoryContent(root, name), options.env);
      applyTeamChanges(root, latest.changes);
    });
  }
  return { members: members.length, differences };
}
