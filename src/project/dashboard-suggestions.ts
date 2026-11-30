import { lstatSync, readFileSync } from "node:fs";
import { relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { safeTeamPath } from "../team/store.ts";
import type { ProjectEvent } from "./event-log.ts";
import { collectRequestEvents, opensRequest, unlinkedRequestEvent } from "./request-events.ts";
import { completeGateEvent } from "./team-metrics.ts";

type Evidence = { file: string; href: string; at?: string };
export interface DashboardSuggestion {
  kind: "question" | "unlinked" | "gate" | "backlog";
  title: string;
  detail?: string;
  task?: string;
  evidence: Evidence;
}

interface OpenQuestion { event: ProjectEvent; task?: string; }

// A finished project leaves the owner no next action, so it produces no suggestions.
const closed = (state: string) => state === "병합 대기" || state === "완료";

export function dashboardOpenRequests(events: ProjectEvent[], generated: string, state: string): OpenQuestion[] {
  if (closed(state)) return [];
  const limit = Date.parse(generated);
  const inside = (at: string) => Date.parse(at) <= limit;
  // A recorded answer is enough for the local view. The team metrics separately prove receipt coverage.
  const { items } = collectRequestEvents(events, inside, () => true);
  return items.flatMap((request) => {
    if (request.rootAt === null || request.scopeConflict || request.attributionUnconfirmed || request.ownerAnswered || request.coordinatorAnswered) return [];
    const event = events.find((row) => row.requestId === request.requestId && Date.parse(row.ts) === request.rootAt && opensRequest(row));
    return event ? [{ event, task: request.task }] : [];
  }).sort((a, b) => Date.parse(a.event.ts) - Date.parse(b.event.ts));
}

function logSuggestions(events: ProjectEvent[], pending: OpenQuestion[], log: string, generated: string): DashboardSuggestion[] {
  const evidence = (event: ProjectEvent): Evidence => ({ file: `log.jsonl · ${event.type}`, href: log, at: event.ts });
  const open: DashboardSuggestion[] = pending.map(({ event, task }) => ({
    kind: "question", title: event.msg, ...(task ? { task } : {}), evidence: evidence(event),
  }));
  const current = events.filter(({ ts }) => Date.parse(ts) <= Date.parse(generated));
  const legacy: DashboardSuggestion[] = current.filter(unlinkedRequestEvent).map((event) => ({
    kind: "unlinked", title: "연결 확인 안 됨", evidence: evidence(event),
  }));
  const latest = new Map<string, ProjectEvent>();
  for (const event of current) if (event.by === "cli" && completeGateEvent(event)) latest.set(event.t ?? "", event);
  const gates: DashboardSuggestion[] = [...latest.values()].filter((event) => event.ok === false)
    .sort((a, b) => Date.parse(b.ts) - Date.parse(a.ts)).map((event) => ({
      kind: "gate", title: "게이트 실패 뒤 재검증 없음", detail: event.msg, task: event.t, evidence: evidence(event),
    }));
  return [...open, ...legacy, ...gates];
}

function sourceBacklog(root: string, project: string, contract: string): string | null {
  const match = /^- 출처: .*?\]\((?:<([^>\n]+)>|([^)\n]+))\)/m.exec(contract);
  const link = match?.[1] ?? match?.[2];
  if (!link) return null;
  let target: string;
  try { target = decodeURI(link.split("#")[0]!).replaceAll("\\", "/"); }
  catch { return null; }
  if (!/^(?:\.\.\/)+backlogs\//.test(target)) return null;
  const path = relative(root, resolve(root, project, target)).split(sep).join("/");
  if (!/^backlogs\/(?:backup\/)?BL\d{6}_\d{2}_[^/]+(?:\/BACKLOG\.md)?$/.test(path)) return null;
  const file = path.endsWith("/BACKLOG.md") ? path : `${path}/BACKLOG.md`;
  try {
    const validated = safeTeamPath(root, file);
    return lstatSync(validated, { throwIfNoEntry: false })?.isFile() ? validated : null;
  } catch { return null; }
}

function backlogSuggestions(path: string): DashboardSuggestion[] {
  const text = readFileSync(path, "utf8").replaceAll("\r\n", "\n");
  const unresolved = (answer: string | undefined) => !answer || /^(?:—|-|미결|미정|대기)$/.test(answer);
  const suggestions: DashboardSuggestion[] = [];
  for (const heading of ["미결", "정의 질문"]) {
    const section = new RegExp(`^## ${heading}[ \\t]*\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, "m").exec(text)?.[1];
    if (!section) continue;
    // The first table lists current choices. A later table may preserve resolved decisions.
    const table = /^\|[^\n]+(?:\n\|[^\n]+)+/m.exec(section)?.[0];
    if (!table) continue;
    const [header, , ...rows] = table.split("\n").map((line) =>
      line.trim().replace(/^\||(?<!\\)\|$/g, "").split(/(?<!\\)\|/).map((cell) => cell.trim().replaceAll("\\|", "|")));
    const answer = header?.findIndex((cell) => cell === "답" || cell === "상태") ?? -1;
    const topic = header?.findIndex((cell) => ["질문", "미결", "갈림길"].includes(cell)) ?? -1;
    if ((heading === "정의 질문" && answer === -1) || topic === -1) continue;
    for (const row of rows) {
      const id = row[0], title = row[topic];
      if (!id || !/^(?:Q-?)?\d+$/.test(id) || !title || (answer !== -1 && !unresolved(row[answer]))) continue;
      suggestions.push({ kind: "backlog", title: "출처 백로그의 미결", detail: title,
        evidence: { file: `BACKLOG.md · ${heading} ${id}`, href: pathToFileURL(path).href } });
    }
  }
  return suggestions;
}

export function collectDashboardSuggestions(input: {
  root: string; project: string; contract: string; state: string; generated: string;
  events: ProjectEvent[]; pending: OpenQuestion[]; log: string | null;
}): DashboardSuggestion[] {
  const { root, project, contract, state, generated, events, pending, log } = input;
  if (closed(state)) return [];
  const path = sourceBacklog(root, project, contract);
  return [
    ...(log ? logSuggestions(events, pending, log, generated) : []),
    ...(path ? backlogSuggestions(path) : []),
  ];
}
