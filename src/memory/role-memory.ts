import { mkdirSync, rmdirSync, rmSync } from "node:fs";
import { writeFileAtomic } from "../core/fsutil.ts";
import { hasSecret } from "../project/secrets.ts";
import { safeRoleName } from "../project/role-record.ts";
import { normalizeLines } from "../team/model.ts";
import { readTeamFile, safeTeamPath, teamFiles } from "../team/store.ts";
import { assertMemoryType, assertRoleMemoryText, assertSlug, parseEntry, ROLE_MEMORY_LIMIT } from "./memory.ts";

function roleMemoryPath(name: string): string {
  if (!safeRoleName(name)) throw new Error("유효한 팀 구성원 이름으로 역할 메모리를 선택하세요");
  return `.pace/team/memory/${name}`;
}

function readRoleMemories(root: string, rel: string) {
  return teamFiles(root, rel, ".md").flatMap((file) => {
    const path = `${rel}/${file}`;
    if (file === "INDEX.md") {
      safeTeamPath(root, path);
      return [];
    }
    const text = readTeamFile(root, path);
    if (text === null) return [];
    assertRoleMemoryText(text);
    if (hasSecret(text)) throw new Error("역할 메모리에 비밀로 보이는 값이 있다 — 내용을 정리한 뒤 다시 시도하세요");
    const entry = parseEntry(assertSlug(file.slice(0, -3).normalize("NFC")), normalizeLines(text));
    assertMemoryType("role", entry.type);
    return [{ entry, file }];
  });
}

/** 메모리 명령과 native 동기화는 같은 역할의 쓰기 잠금을 공유한다. */
export function withRoleMemoryLock<T>(root: string, name: string, action: (lock: string) => T): T {
  const rel = roleMemoryPath(name);
  mkdirSync(safeTeamPath(root, rel, true), { recursive: true });
  const lock = safeTeamPath(root, `${rel}/.write-lock`, true);
  try { mkdirSync(lock); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") throw new Error("역할 메모리 쓰기가 진행 중이다 — 작업 상태를 확인하고 다시 시도하세요");
    throw error;
  }
  try { return action(`${rel}/.write-lock`); }
  finally { rmdirSync(lock); }
}

function memoryFiles(root: string, rel: string): Map<string, string> {
  const files = new Map<string, string>();
  for (const file of teamFiles(root, rel, ".md")) {
    const text = readTeamFile(root, `${rel}/${file}`);
    if (text !== null) files.set(file, text);
  }
  return files;
}

export interface TeamFileChange { path: string; before: string | null; after: string | null }

export function readRoleMemory<T>(root: string, name: string, action: (dir: string) => T): T {
  const rel = roleMemoryPath(name);
  readRoleMemories(root, rel);
  return action(safeTeamPath(root, rel, true));
}

/** 기존 메모리 명령을 잠금 안의 복사본에서 실행해 실제 저장 전 전달할 내용을 계산한다. */
export function stageRoleMemory<T>(root: string, name: string, lock: string, action: (dir: string) => T) {
  const rel = roleMemoryPath(name);
  readRoleMemories(root, rel);
  const before = memoryFiles(root, rel);
  const staging = `${lock}/candidate`;
  const dir = safeTeamPath(root, staging, true);
  mkdirSync(dir);
  try {
    for (const [file, text] of before) writeFileAtomic(safeTeamPath(root, `${staging}/${file}`), text);
    const result = action(dir);
    const memory = roleMemoryContent(root, name, staging);
    const after = memoryFiles(root, staging);
    const changes: TeamFileChange[] = [...new Set([...before.keys(), ...after.keys()])].map((file) => ({
      path: `${rel}/${file}`, before: before.get(file) ?? null, after: after.get(file) ?? null,
    }));
    return { result, memory, changes };
  } finally { rmSync(dir, { recursive: true }); }
}

export function roleMemoryInstructions(root: string, name: string): string {
  return roleMemoryContent(root, name).text;
}

export function roleMemoryContent(root: string, name: string, rel = roleMemoryPath(name)): { text: string; sources: string[] } {
  const entries = readRoleMemories(root, rel);
  if (entries.length > ROLE_MEMORY_LIMIT) throw new Error(`역할 메모리 상한 ${ROLE_MEMORY_LIMIT}건 — ${name} 메모리를 정리하세요`);
  if (!entries.length) return { text: "", sources: [] };
  const text = ["## 역할 메모리", ...entries.map(({ entry: { name, description, body } }) =>
    [`- **${name}** — ${description}`, ...(body ? [body.split("\n").map((line) => `  ${line}`).join("\n")] : [])].join("\n"))].join("\n\n");
  const sourceDir = roleMemoryPath(name);
  return { text, sources: entries.map(({ file }) => `${sourceDir}/${file}`) };
}
