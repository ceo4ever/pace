import { packageRoot } from "../core/paths.ts";
import { roleMemoryInstructions } from "../memory/role-memory.ts";
import { hasSecret } from "../project/secrets.ts";
import { normalizeLines, type TeamMember } from "./model.ts";
import { readTeamFile } from "./store.ts";

export function roleContext(root: string, name: string, memory?: string): string {
  const common = readTeamFile(packageRoot, "templates/team/common.md")?.trim();
  if (!common || hasSecret(common)) throw new Error("팀 공통 지시 파일을 확인하세요");
  return [normalizeLines(common), memory ?? roleMemoryInstructions(root, name)].filter(Boolean).join("\n\n");
}

export function teamRoleInstructions(member: TeamMember, context: string): string {
  const { body } = member;
  return `${body}${body.endsWith("\n") ? "\n" : "\n\n"}${context}\n`;
}
