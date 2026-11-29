import { createHash } from "node:crypto";
import { getList, getString, parseFrontmatter } from "../core/frontmatter.ts";
import { isWorkerTier, type WorkerTier } from "../core/worker-tiers.ts";

export const TEAM_ROLES = ["lead", "maker", "reviewer", "coordinator"] as const;
export type TeamRole = typeof TEAM_ROLES[number];
export const TEAM_AGENTS_DIR = ".pace/team/agents";
export const LEGACY_TEAM_DIR = ".pace/team";
export function teamSourcePath(name: string, legacy = false): string {
  return `${legacy ? LEGACY_TEAM_DIR : TEAM_AGENTS_DIR}/${name}.md`;
}
export interface TeamMember {
  name: string; role: TeamRole; stage: string[]; tier: WorkerTier; resources: string[]; tools: string[];
  body: string; source: string; hash: string;
}
export const normalizeLines = (text: string): string => text.replace(/\r\n/g, "\n");
export const sha256 = (text: string): string => createHash("sha256").update(text).digest("hex");
export function validTeamName(name: string): boolean {
  return name.length <= 64 && /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(name) && !/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/.test(name);
}
export function isTeamRole(role: string): role is TeamRole { return TEAM_ROLES.some((value) => value === role); }
const KEYS = ["name", "role", "stage", "tier", "resources", "tools"];
function validateListItem(rawItem: string): void {
  const value = rawItem.trim();
  if (value.startsWith('"') || value.startsWith("'")) {
    // 공용 YAML-lite가 지원하는 문자열 인용만 허용한다. escape 확장은 하지 않는다.
    if (value.startsWith('"')) {
      if (!/^"(?:[^"\\]|\\["\\])*"$/.test(value)) throw new Error("목록 문자열 인용 오류");
    } else if (!/^'(?:[^']|'')*'$/.test(value)) throw new Error("목록 문자열 인용 오류");
  } else if (!value || /[[\]{}"']|:\s/.test(value) || /^(?:true|false|yes|no|on|off|null|~|[-+]?\d+(?:\.\d+)?)$/i.test(value)) {
    throw new Error("목록에는 문자열만 쓸 수 있다. 숫자·불리언 모양은 인용하세요");
  }
}
function rawSection(body: string, heading: string): string {
  const lines = body.split("\n"), at = lines.findIndex((line) => line.trim() === `## ${heading}`);
  if (at < 0) return "";
  const end = lines.findIndex((line, index) => index > at && /^##\s/.test(line));
  return lines.slice(at + 1, end < 0 ? undefined : end).join("\n");
}
export function section(body: string, heading: string): string { return rawSection(body, heading).trim(); }
export function parseTeamSource(input: string, expectedName: string, source = teamSourcePath(expectedName)): TeamMember {
  if (!validTeamName(expectedName)) throw new Error("팀 이름은 64자 이하 소문자 kebab 이름이어야 한다(예약명 제외)");
  const text = normalizeLines(input);
  if (!text.isWellFormed() || Buffer.byteLength(text) > 65536 || /[\x00-\x08\x0b-\x1f\x7f]/.test(text)) throw new Error("팀 원본 크기·Unicode 또는 제어문자 오류");
  const header = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(text);
  if (!header) throw new Error("팀 frontmatter가 필요하다");
  const seen = new Set<string>(); let activeList = false;
  for (const raw of header[1]!.split("\n")) {
    if (!raw.trim() || raw.trimStart().startsWith("#")) continue;
    const pair = /^([a-z]+):\s*(.*)$/.exec(raw);
    if (pair) {
      const key = pair[1]!, value = pair[2]!;
      if (!KEYS.includes(key) || seen.has(key)) throw new Error("알 수 없거나 중복된 팀 필드");
      seen.add(key); activeList = ["stage", "resources", "tools"].includes(key) && value === "";
      // YAML-lite는 따옴표 안 쉼표를 나누므로, 모호한 배열 표현을 허용하지 않는다.
      if (value.startsWith("[") && (!value.endsWith("]") || /["']/.test(value))) throw new Error("인라인 목록은 따옴표 없는 문자열 목록을 쓰거나 줄 목록을 쓰세요");
      if (["stage", "resources", "tools"].includes(key) && value.startsWith("[") && value !== "[]") value.slice(1, -1).split(",").forEach(validateListItem);
    } else if (activeList && /^\s*-\s+\S/.test(raw)) validateListItem(raw.replace(/^\s*-\s+/, ""));
    else throw new Error("팀 frontmatter 줄 형식 오류");
  }
  if (KEYS.some((key) => !seen.has(key))) throw new Error("팀 필수 필드 누락");
  const parsed = parseFrontmatter(text);
  const name = getString(parsed.data, "name"), role = getString(parsed.data, "role"), tier = getString(parsed.data, "tier");
  if (name !== expectedName || !isTeamRole(role) || !isWorkerTier(tier)) throw new Error("팀 이름·역할·등급 오류");
  for (const key of ["stage", "resources", "tools"]) {
    const value = parsed.data[key];
    if (!Array.isArray(value) || value.some((item) => !item.trim() || item !== item.trim() || item.length > 256 || /[\x00-\x1f\x7f]/.test(item)) || new Set(value).size !== value.length) throw new Error(`팀 ${key}는 중복 없는 문자열 배열이어야 한다`);
  }
  if (!parsed.body.replace(/<!--[\s\S]*?(?:-->|$)/g, "").trim()) throw new Error("팀 본문이 필요하다");
  return { name, role, tier, stage: getList(parsed.data, "stage"), resources: getList(parsed.data, "resources"), tools: getList(parsed.data, "tools"), body: parsed.body, source, hash: sha256(text) };
}
export function teamDescription(member: TeamMember): string {
  const duties = section(member.body, "맡는 일") || member.body.replace(/^#+ .*$/gm, "").trim();
  const paragraph = duties.split(/\n\s*\n/)[0]!.split("\n").map((line) => line.trim()).join(" ");
  return Array.from(`${member.role} · ${member.stage.join(", ") || "단계 미지정"} · ${paragraph}`).slice(0, 500).join("");
}
