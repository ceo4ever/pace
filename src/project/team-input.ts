import { inputHash, InputSnapshotError, type InputTrace } from "../core/input-snapshot.ts";
import { join } from "node:path";
import { safeTeamPath } from "../team/store.ts";
import { fields, HandoffError, regularBytes, strictJson, utf8 } from "./handoff-files.ts";
import { hasSecret } from "./secrets.ts";
import { decodeEvent, type ProjectEvent } from "./event-log.ts";

export function metadataJson(path: string, limit = 32768, inputs?: InputTrace): unknown {
  const bytes = regularBytes(path, limit);
  const text = utf8(bytes);
  if (hasSecret(text)) throw new HandoffError("팀 metadata 비밀 후보 거부");
  const value = strictJson(text);
  inputs?.record(path, inputHash(bytes));
  return value;
}

/** Reject the entire history before appending if any persisted row is unreadable. */
export function readTeamEvents(dir: string, project: string, inputs?: InputTrace): ProjectEvent[] | null {
  const path = join(dir, "log.jsonl");
  try {
    const text = utf8(regularBytes(safeTeamPath(dir, "log.jsonl"), 32 * 1024 * 1024));
    const events: ProjectEvent[] = [];
    for (const line of text.split("\n")) {
      if (!line.trim()) continue;
      const value = strictJson(line);
      fields(value, ["ts", "p", "t", "type", "by", "msg", "to", "requestId", "role", "ok", "src", "ref", "data"], ["ts", "p", "type", "by", "msg"]);
      for (const key of ["ts", "p", "t", "type", "by", "msg", "to", "requestId", "src", "ref"]) if (value[key] !== undefined && typeof value[key] !== "string") throw new HandoffError("팀 사건의 문자열 필드에 다른 JSON 타입을 쓸 수 없다");
      const event = decodeEvent(value as unknown as ProjectEvent);
      if (event.p !== project) throw new HandoffError("다른 프로젝트의 사건 행");
      events.push(event);
    }
    inputs?.record(path, inputHash(text));
    return events.sort((a, b) => Date.parse(a.ts) - Date.parse(b.ts));
  } catch (error) {
    if (error instanceof InputSnapshotError) throw error;
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      inputs?.absent?.(path);
      return null;
    }
    throw new HandoffError("사건 로그 손상·미지원 형식");
  }
}
