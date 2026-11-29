import { createHash } from "node:crypto";
import { homedir } from "node:os";
import { agentNames, type AgentName } from "../agent/contract.ts";
import { callIdentifier, readAgentCalls, recordAgentCall, unknownCallValue, type AgentCall, type CallValue } from "./agent-calls.ts";
import { readEvents } from "./event-log.ts";
import type { ProjectRef, Repo } from "./harness.ts";
import { metricDir } from "./metrics.ts";
import { claudeSubagentSegments, collectProjectStats, homeRoots, type SubagentSegment, type TokenTool } from "./tokens.ts";

export interface HostOptions { home?: string; env?: NodeJS.ProcessEnv; }
const engineTool: Record<AgentName, TokenTool> = { claude: "Claude Code", codex: "Codex" };
const tool = <T>(value: T | null): CallValue<T> => value === null ? unknownCallValue : { value, source: "tool" };

/**
 * The worktree PM works as the started session itself, so no hook or `pace agent` call records it.
 * After a successful done, one row per task and role carries the task time and the host's non-child tokens.
 */
export function recordLeadCall(repo: Repo, ref: ProjectRef, task: string, options: HostOptions = {}): AgentCall | null {
  const events = readEvents(metricDir(repo, ref)).filter((event) => event.p === ref.id);
  const firstDone = events.find((event) => event.type === "gate" && event.t === task && event.ok === true && event.data?.done === 1)?.ts;
  if (!firstDone) return null;
  const start = events.filter((event) => event.type === "start" && event.ok === true && event.role?.name && Date.parse(event.ts) <= Date.parse(firstDone)).at(-1);
  if (!start?.role) return null;
  const directory = `projects/${ref.dir}`;
  const id = createHash("sha256").update(`pace-lead-call/v1\0${ref.id}\0${task}\0${start.role.name}`).digest("hex");
  const target = { root: repo.root, directory, task };
  // The first write fixes the row; later stats can differ (late transcripts) and must not conflict with it.
  if (readAgentCalls(target)?.some((row) => row.id === id)) return null;
  const stats = collectProjectStats(repo, ref, { home: options.home ?? homedir(), env: options.env ?? process.env, leadOnly: true });
  const index = stats.tasks.findIndex((entry) => entry.id === task);
  const times = stats.tasks[index];
  const engine = /^start: (\S+)/.exec(start.msg)?.[1];
  const known: AgentName | null = agentNames.includes(engine as AgentName) ? engine as AgentName : null;
  const tokens = known && index >= 0 ? stats.taskTokens[index]!.tokens.find((entry) => entry.tool === engineTool[known]) : undefined;
  const recorded = tokens?.status === "recorded" ? tokens.usage : null;
  const started = times?.source === "events" && times.start ? times.start : null;
  const requested = (value: unknown): CallValue<string> => callIdentifier(value) ? { value, source: "requested" } : unknownCallValue;
  return recordAgentCall(target, {
    version: 1, id, at: started ?? firstDone, task, agent: start.role.name, engine: known,
    // Not a `pace agent` route and not a host child: the PM did the work in its own session.
    route: "manual", status: "completed", reason: null, replacement_reason: null, ref: null,
    model: { requested: requested(start.role.model), actual: unknownCallValue },
    effort: { requested: requested(start.role.effort), actual: unknownCallValue },
    duration_ms: tool(started ? Math.max(0, Date.parse(firstDone) - Date.parse(started)) : null),
    tokens: { input: tool(recorded?.input ?? null), output: tool(recorded?.output ?? null), total: unknownCallValue },
  });
}

/**
 * Background Claude children never report completion to the hook. Fill their unknown time and usage from the host's
 * closed subagent transcript segment with the same call ID. Status, attribution, start time and known values stay as
 * recorded; a later host hook still wins over these values (see `enrich`).
 */
export function fillNativeCalls(repo: Repo, ref: ProjectRef, options: HostOptions = {}, write = true): { candidates: number; filled: AgentCall[]; failed: number } {
  const directory = `projects/${ref.dir}`;
  const open = (readAgentCalls({ root: repo.root, directory }) ?? []).filter((row) => row.route === "native" && row.engine === "claude" &&
    (row.duration_ms.value === null || row.tokens.input.value === null || row.tokens.output.value === null));
  if (!open.length) return { candidates: 0, filled: [], failed: 0 };
  const segments = claudeSubagentSegments(homeRoots(options.home ?? homedir(), options.env ?? process.env, "claude", "CLAUDE_CONFIG_DIR"), [...new Set([repo.root, ref.worktree])]);
  const filled: AgentCall[] = [];
  let failed = 0;
  for (const row of open) {
    const segment: SubagentSegment | undefined = segments.get(row.id);
    if (!segment?.closed) continue;
    const keep = (before: CallValue<number>, value: number | null) => before.value === null ? tool(value) : before;
    const next: AgentCall = {
      ...row,
      duration_ms: keep(row.duration_ms, segment.durationMs),
      tokens: { ...row.tokens, input: keep(row.tokens.input, segment.input), output: keep(row.tokens.output, segment.output) },
    };
    if (JSON.stringify(next) === JSON.stringify(row)) continue;
    if (!write) { filled.push(next); continue; }
    // One row the ledger rejects must not keep the other rows unfilled on this or any later done.
    try { filled.push(recordAgentCall({ root: repo.root, directory, task: row.task }, next, { nativeObservation: true })); }
    catch { failed++; }
  }
  return { candidates: open.length, filled, failed };
}

/** Both writers run after done succeeded; a failure is a warning and never changes done's result. */
export function recordDoneCalls(repo: Repo, ref: ProjectRef, task: string, options: HostOptions = {}): void {
  try { recordLeadCall(repo, ref, task, options); }
  catch { process.stderr.write("pace: 경고: 팀장 호출 행 기록 실패 (done은 계속, 다시 done하면 같은 ID로 쓴다)\n"); }
  try {
    const { failed } = fillNativeCalls(repo, ref, options);
    if (failed) process.stderr.write(`pace: 경고: native 호출 행 ${failed}개 보강 실패 (done은 계속)\n`);
  } catch { process.stderr.write("pace: 경고: native 호출 행 보강 실패 (done은 계속)\n"); }
}
