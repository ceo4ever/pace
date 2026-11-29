import type { ProjectEvent } from "./event-log.ts";

export function opensRequest(event: ProjectEvent): boolean {
  return event.type === "question" || event.type === "escalation";
}
function answer(event: ProjectEvent): boolean {
  return event.type === "answer" && (event.by === "user" || event.by === "coordinator");
}
export function unlinkedRequestEvent(event: ProjectEvent): boolean {
  return !event.requestId && (opensRequest(event) || answer(event));
}

interface RequestEvent {
  requestId: string;
  rootAt: number | null;
  ownerSignal: boolean;
  scopeConflict: boolean;
  attributionUnconfirmed: boolean;
  coordinatorAnswered: boolean;
  ownerAnswered: boolean;
  task?: string;
  taskOpenedAt?: number;
  taskOpeningLogOrder?: number;
}

export function collectRequestEvents(
  events: readonly ProjectEvent[], inside: (at: string) => boolean, ownerAnswerEvidence: (event: ProjectEvent) => boolean,
): { items: RequestEvent[]; crossBoundaryObserved: number; unlinkedLogEvents: number } {
  const requests = new Map<string, { event: ProjectEvent; index: number; at: number }[]>();
  for (const [index, event] of events.entries()) {
    if (!event.requestId) continue;
    const rows = requests.get(event.requestId) ?? [];
    rows.push({ event, index, at: Date.parse(event.ts) });
    requests.set(event.requestId, rows);
  }

  const items: RequestEvent[] = [];
  let crossBoundaryObserved = 0;
  for (const [requestId, rows] of requests) {
    const openings = rows.filter(({ event }) => opensRequest(event)).sort((a, b) => a.at - b.at || a.index - b.index);
    const first = openings[0];
    const window = rows.filter(({ event }) => inside(event.ts));
    if (window.length === 0) continue;
    if (first && !inside(first.event.ts)) {
      crossBoundaryObserved++;
      continue;
    }
    if (!first && !window.some(({ event }) => answer(event))) continue;

    const tasks = new Set(openings.flatMap(({ event }) => event.t ? [event.t] : []));
    const scopeConflict = tasks.size > 1;
    const opening = openings.find(({ event }) => event.t);
    const answers = window.filter(({ event }) => answer(event));
    const ordered = ({ event, at, index }: typeof rows[number]) => {
      const bound = event.t ? openings.find((row) => row.event.t === event.t) : first;
      return !!bound && (at > bound.at || at === bound.at && index > bound.index);
    };
    const attributionUnconfirmed = answers.some((row) =>
      (!first || tasks.size > 0 || row.event.t !== undefined || row.at === first.at) && !ordered(row));
    const ownerAnswered = !scopeConflict && answers.some((row) => row.event.by === "user" && ordered(row) && ownerAnswerEvidence(row.event));
    const coordinatorAnswered = !scopeConflict && answers.some((row) => row.event.by === "coordinator" && ordered(row));
    const ownerSignal = rows.some(({ event }) => event.type === "answer" && event.by === "user" || opensRequest(event) && event.to !== "coordinator");
    items.push({ requestId, rootAt: first?.at ?? null, ownerSignal, scopeConflict, attributionUnconfirmed, ownerAnswered, coordinatorAnswered,
      ...(!scopeConflict && !attributionUnconfirmed && opening
        ? { task: opening.event.t, taskOpenedAt: opening.at, taskOpeningLogOrder: opening.index }
        : {}) });
  }

  return { items, crossBoundaryObserved, unlinkedLogEvents: events.filter((event) => inside(event.ts) && unlinkedRequestEvent(event)).length };
}
