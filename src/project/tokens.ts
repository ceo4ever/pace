import { StringDecoder } from "node:string_decoder";
import type { InputTrace } from "../core/input-snapshot.ts";
import { closeSync, constants, existsSync, fstatSync, lstatSync, openSync, readFileSync, readSync, readdirSync, realpathSync } from "node:fs";
import { basename, dirname, join, resolve, sep } from "node:path";
import { homedir } from "node:os";
import type { ProjectRef, Repo } from "./harness.ts";
import { collectStats, formatStats } from "./metrics.ts";
import { callIdentifier, nativeCallId } from "./agent-calls.ts";
import { validTeamName } from "../team/model.ts";
import type { ProjectStats, TimeStats } from "./metrics.ts";

export interface TokenUsage {
  input: number; cachedInput: number; cacheCreationInput: number;
  output: number; reasoningOutput: number; tool: number;
}
export type TokenTool = "Claude Code" | "Codex" | "Gemini CLI" | "Cursor" | "Antigravity";
export interface TokenStats { tool: TokenTool; status: "recorded" | "missing"; usage: TokenUsage; samples: number; }
interface Sample { tool: TokenTool; ts: number; usage: TokenUsage; }
interface CodexSession { samples: { ts: number; usage: TokenUsage }[]; }
export interface TokenOptions {
  home?: string; env?: NodeJS.ProcessEnv; now?: string; finishing?: boolean; inputTrace?: InputTrace;
  sessionTokens?: boolean;
  /** For the team lead's call row. The ordinary project totals include child usage. */
  leadOnly?: boolean;
}
export interface FullStats extends ProjectStats { coordinatorTokens: TokenStats[]; tokens: TokenStats[]; taskTokens: { id: string; tokens: TokenStats[] }[]; }
const zero = (): TokenUsage => ({ input: 0, cachedInput: 0, cacheCreationInput: 0, output: 0, reasoningOutput: 0, tool: 0 });
const count = (n: unknown): number => typeof n === "number" && Number.isSafeInteger(n) && n >= 0 ? n : 0;
const object = (v: unknown): Record<string, any> => v !== null && typeof v === "object" && !Array.isArray(v) ? v as Record<string, any> : {};
function add(a: TokenUsage, b: TokenUsage): void { for (const k of Object.keys(a) as (keyof TokenUsage)[]) a[k] += b[k]; }
function normalPath(path: string): string { try { return realpathSync(path); } catch { return resolve(path); } }
function matches(path: unknown, cwd: string): boolean { return typeof path === "string" && normalPath(path) === normalPath(cwd); }
function plain(path: string): boolean { try { return !lstatSync(path).isSymbolicLink(); } catch { return false; } }
function children(dir: string): string[] { try { return plain(dir) ? readdirSync(dir).map((n) => join(dir, n)) : []; } catch { return []; } }
function* files(dir: string, suffix: string, depth = 8): Generator<string> {
  if (depth < 0) return;
  for (const file of children(dir)) {
    try {
      const stat = lstatSync(file);
      if (stat.isSymbolicLink()) continue;
      if (stat.isDirectory()) yield* files(file, suffix, depth - 1);
      else if (stat.isFile() && file.endsWith(suffix)) yield file;
    } catch { /* Inaccessible or concurrently removed history. */ }
  }
}
/**
 * Opens a host history file only when the opened handle is the same single-link regular file the path names:
 * a link swapped in after the directory walk, or a hard link to another file, is not read.
 */
function openPlain(file: string): number | undefined {
  let fd: number | undefined;
  try {
    const before = lstatSync(file);
    fd = openSync(file, constants.O_RDONLY | constants.O_NONBLOCK | (constants.O_NOFOLLOW ?? 0));
    const opened = fstatSync(fd);
    if (before.isFile() && opened.isFile() && opened.nlink === 1 && opened.dev === before.dev && opened.ino === before.ino) return fd;
  } catch { /* Missing or unreadable history. */ }
  if (fd !== undefined) closeSync(fd);
  return undefined;
}
/** Bounded line buffering; a malformed/oversized line cannot discard other sessions. */
function* jsonLines(file: string): Generator<Record<string, any>> {
  let fd: number | undefined;
  try {
    fd = openPlain(file);
    if (fd === undefined) return;
    const buffer = Buffer.alloc(64 * 1024); const decoder = new StringDecoder("utf8"); let pending = ""; let oversized = false;
    for (;;) {
      const size = readSync(fd, buffer); if (!size) break;
      // Keep multibyte paths intact when a character spans chunks.
      pending += decoder.write(buffer.subarray(0, size));
      let index: number;
      while ((index = pending.indexOf("\n")) !== -1) {
        const line = pending.slice(0, index); pending = pending.slice(index + 1);
        if (!oversized) { try { yield object(JSON.parse(line)); } catch { /* damaged line */ } }
        oversized = false;
      }
      if (pending.length > 8 * 1024 * 1024) { pending = ""; oversized = true; }
    }
    pending += decoder.end();
    if (pending && !oversized) { try { yield object(JSON.parse(pending)); } catch { /* incomplete write */ } }
  } catch { /* Missing/unreadable history is not a harness failure. */ }
  finally { if (fd !== undefined) closeSync(fd); }
}
export function homeRoots(home: string, env: NodeJS.ProcessEnv, prefix: string, setting: string): string[] {
  const roots = children(home).filter((path) => new RegExp(`[/\\\\]\\.${prefix}(?:$|[_-])`).test(path));
  if (env[setting]) roots.push(env[setting]!);
  return [...new Set(roots.filter(plain).map(normalPath))];
}
function isSavedCall(sessions: string, agent: "claude" | "codex", id: string, cwd: string): boolean {
  if (!callIdentifier(id) || !/^[A-Za-z0-9_-]+$/.test(id) || !plain(sessions)) return false;
  // The p executors record completed calls for resume under agent-sessions/<agent>-<id>.json.
  for (const metadata of jsonLines(join(sessions, `${agent}-${id}.json`))) {
    return metadata.agent === agent && matches(metadata.cwd, cwd) &&
      (metadata.access === "read-only" || metadata.access === "write");
  }
  return false;
}
function claudeSamples(roots: string[], cwd: string, leadOnly: boolean, sessions: string): Sample[] {
  const messages = new Map<string, Sample>();
  const savedCalls = new Map<string, boolean>();
  for (const root of roots) for (const project of children(join(root, "projects"))) {
    // Claude encodes every non-alphanumeric worktree path character as '-'.
    if (project.split(/[\/\\]/).at(-1) !== cwd.replace(/[^a-zA-Z0-9]/g, "-")) continue;
    for (const file of files(project, ".jsonl")) {
      if (leadOnly && file.slice(project.length + 1).split(sep).slice(0, -1).includes("subagents")) continue;
      let row = 0;
      for (const entry of jsonLines(file)) {
        row++;
        if (entry.cwd !== undefined && !matches(entry.cwd, cwd)) continue;
        const message = object(entry.message); const usage = object(message.usage);
        if (!Object.keys(usage).length || !Number.isFinite(Date.parse(entry.timestamp))) continue;
        if (leadOnly && typeof entry.sessionId === "string") {
          const id = entry.sessionId;
          if (!savedCalls.has(id)) savedCalls.set(id, isSavedCall(sessions, "claude", id, cwd));
          if (savedCalls.get(id)) continue;
        }
        const sample: Sample = { tool: "Claude Code", ts: Date.parse(entry.timestamp), usage: { ...zero(), input: count(usage.input_tokens), cachedInput: count(usage.cache_read_input_tokens), cacheCreationInput: count(usage.cache_creation_input_tokens), output: count(usage.output_tokens) } };
        const key = typeof message.id === "string" ? message.id : `${file}:${row}`;
        const previous = messages.get(key);
        if (previous) {
          for (const k of Object.keys(sample.usage) as (keyof TokenUsage)[]) sample.usage[k] = Math.max(sample.usage[k], previous.usage[k]);
          sample.ts = Math.max(sample.ts, previous.ts);
        }
        messages.set(key, sample);
      }
    }
  }
  return [...messages.values()];
}
export interface SubagentSegment { durationMs: number | null; input: number | null; output: number | null; finished: boolean; closed: boolean; }
/** Whole-file read through the same identity check as the line reader. */
function plainText(file: string): string | null {
  const fd = openPlain(file);
  if (fd === undefined) return null;
  try { return readFileSync(fd, "utf8"); } catch { return null; } finally { closeSync(fd); }
}
function finishedMeta(file: string): boolean {
  const fd = openPlain(file);
  if (fd === undefined) return false;
  try {
    if (fstatSync(fd).size > 64 * 1024) return false;
    return object(JSON.parse(readFileSync(fd, "utf8"))).finished === true;
  } catch { return false; }
  finally { closeSync(fd); }
}
/** Token fields stay unknown unless the host wrote a valid count; a missing field is not zero. */
const known = (n: unknown): number | null => typeof n === "number" && Number.isSafeInteger(n) && n >= 0 ? n : null;
// Streaming repeats one message; it is known when any repeat carried the field.
const larger = (a: number | null, b: number | null | undefined): number | null => b === undefined || b === null ? a : a === null ? b : Math.max(a, b);
const total = (values: (number | null)[]): number | null => {
  if (values.some((v) => v === null)) return null;
  const sum = (values as number[]).reduce((a, v) => a + v, 0);
  return Number.isSafeInteger(sum) ? sum : null;
};
/**
 * Claude subagent transcripts (`projects/<cwd>/<session>/subagents/agent-<id>.jsonl`) split into the parent-prompt
 * segments the host hook keys native call IDs by. Only timing and usage numbers leave this function; links are skipped.
 */
export function claudeSubagentSegments(roots: string[], cwds: string[]): Map<string, SubagentSegment> {
  const names = new Set(cwds.map((cwd) => cwd.replace(/[^a-zA-Z0-9]/g, "-")));
  // The folder name is lossy ('app.wt' and 'app-wt' share one); each line's own cwd decides which worktree it belongs to.
  const places = cwds.map(normalPath);
  const inside = (cwd: unknown) => typeof cwd === "string" && places.some((place) => { const path = normalPath(cwd); return path === place || path.startsWith(place + sep); });
  const segments = new Map<string, SubagentSegment & { file: string; usage: Map<string, { input: number | null; output: number | null }> }>();
  for (const root of roots) for (const project of children(join(root, "projects"))) {
    if (!names.has(project.split(/[\/\\]/).at(-1)!)) continue;
    for (const session of children(project)) {
      try { if (!lstatSync(session).isDirectory()) continue; } catch { continue; }
      for (const file of children(join(session, "subagents"))) {
        if (!/[\/\\]agent-[A-Za-z0-9_-]{1,128}\.jsonl$/.test(file)) continue;
        try { if (!lstatSync(file).isFile()) continue; } catch { continue; }
        // One child runs in one worktree: the whole file counts only when some line names this worktree and none another.
        let owned = false; let foreign = false;
        for (const entry of jsonLines(file)) if (entry.cwd !== undefined) { if (inside(entry.cwd)) owned = true; else { foreign = true; break; } }
        if (!owned || foreign) continue;
        const finished = finishedMeta(file.replace(/\.jsonl$/, ".meta.json"));
        let prompt: string | undefined; let row = 0;
        // Host lines are not written in time order; a segment lasts from its earliest to its latest timestamp.
        let run: { id: string; first: number; last: number } | undefined;
        const flush = () => {
          const segment = run && segments.get(run.id);
          if (!segment || segment.file !== file || !Number.isFinite(run!.first)) return;
          segment.durationMs = (segment.durationMs ?? 0) + run!.last - run!.first;
        };
        for (const entry of jsonLines(file)) {
          row++;
          if (typeof entry.promptId === "string") prompt = entry.promptId;
          const id = nativeCallId("claude", entry.sessionId, entry.agentId, prompt);
          if (!id) continue;
          const ts = typeof entry.timestamp === "string" ? Date.parse(entry.timestamp) : NaN;
          if (run?.id !== id) {
            flush();
            run = { id, first: NaN, last: NaN };
            if (!segments.has(id)) segments.set(id, { durationMs: null, input: null, output: null, finished, closed: true, file, usage: new Map() });
          }
          // A copy of the same transcript under another config root is counted once.
          if (segments.get(id)!.file !== file) continue;
          if (Number.isFinite(ts)) {
            run.first = Number.isFinite(run.first) ? Math.min(run.first, ts) : ts;
            run.last = Number.isFinite(run.last) ? Math.max(run.last, ts) : ts;
          }
          const message = object(entry.message); const usage = object(message.usage);
          if (entry.type !== "assistant" || !Object.keys(usage).length) continue;
          // Streaming repeats one message ID with growing usage; keep the largest value once.
          const key = typeof message.id === "string" ? message.id : `${file}:${row}`;
          const usages = segments.get(id)!.usage; const previous = usages.get(key);
          usages.set(key, { input: larger(known(usage.input_tokens), previous?.input), output: larger(known(usage.output_tokens), previous?.output) });
        }
        flush();
        // The last segment of a running child can still grow; earlier segments ended when the next prompt arrived.
        if (run && !finished && segments.get(run.id)!.file === file) segments.get(run.id)!.closed = false;
      }
    }
  }
  return new Map([...segments].map(([id, { usage, file: _file, ...segment }]) => {
    const values = [...usage.values()];
    const durationMs = segment.durationMs !== null && !Number.isSafeInteger(segment.durationMs) ? null : segment.durationMs;
    return [id, values.length ? { ...segment, durationMs, input: total(values.map((v) => v.input)), output: total(values.map((v) => v.output)) } : { ...segment, durationMs }];
  }));
}
export function codexHomes(home: string, env: NodeJS.ProcessEnv): string[] {
  const roots = homeRoots(home, env, "codex", "CODEX_HOME");
  const orca = join(home, "Library", "Application Support", "orca", "codex-runtime-home", "home");
  if (existsSync(orca) && plain(orca)) roots.push(normalPath(orca));
  return [...new Set(roots)];
}

function codexUsage(payload: Record<string, unknown>): Record<string, unknown> {
  return object(object(payload.info).total_token_usage);
}
function* codexRollouts(roots: string[], cwd: string, directories: string[], transcriptPath?: string) {
  const place = normalPath(cwd);
  const transcript = transcriptPath === undefined ? undefined : join(normalPath(dirname(transcriptPath)), basename(transcriptPath));
  for (const root of roots) for (const directory of directories) for (const file of files(join(root, directory), ".jsonl")) {
    if (transcript !== undefined && resolve(file) !== transcript) continue;
    const lines = jsonLines(file);
    try {
      for (const entry of lines) {
        if (entry.type !== "session_meta") continue;
        // Child rollouts may repeat parent metadata. Only the first metadata identifies a rollout.
        const meta = object(entry.payload);
        if (typeof meta.cwd === "string" && normalPath(meta.cwd) === place) yield { file, meta, lines };
        break;
      }
    } finally { lines.return(undefined); }
  }
}

export interface CodexChildTurn {
  id: string; agentId: string; parentId: string; turnId: string; parentTurnId: string | null; rootTurnId: string | null; role: string;
  at: string; status: "unknown" | "completed" | "interrupted"; durationMs: number | null; model: string | null; effort: string | null;
  tokens: { input: number | null; output: number | null; total: number | null };
}
interface CodexChildFilter { parentId?: string; agentId?: string; since?: string; transcriptPath?: string; }
const unknownCodexUsage = Object.freeze({ input: null, output: null, total: null });
function codexCallUsage(payload: Record<string, unknown>): CodexChildTurn["tokens"] {
  const usage = codexUsage(payload);
  return { input: known(usage.input_tokens), output: known(usage.output_tokens), total: known(usage.total_tokens) };
}
function counterDelta(final: number | null, baseline: number | null): number | null {
  return final !== null && baseline !== null && final >= baseline ? final - baseline : null;
}
/** Only validated routing metadata, timing and counters leave the host's existing rollouts. */
export function codexChildTurns(roots: string[], cwd: string, filter: CodexChildFilter = {}): CodexChildTurn[] {
  const turns = new Map<string, CodexChildTurn>();
  const since = filter.since === undefined ? -Infinity : Date.parse(filter.since);
  for (const { meta, lines } of codexRollouts(roots, cwd, ["sessions", "archived_sessions"], filter.transcriptPath)) {
    const spawn = object(object(object(meta.source).subagent).thread_spawn);
    const agentId = meta.id, parentId = spawn.parent_thread_id, role = spawn.agent_role;
    if (typeof agentId !== "string" || typeof parentId !== "string" || agentId === parentId || typeof role !== "string" || !validTeamName(role)) continue;
    if ((filter.agentId !== undefined && filter.agentId !== agentId) || (filter.parentId !== undefined && filter.parentId !== parentId)) continue;
    let active: CodexChildTurn | undefined;
    let baseline: CodexChildTurn["tokens"] = { input: 0, output: 0, total: 0 };
    let previous = baseline;
    for (const entry of lines) {
      const payload = object(entry.payload);
      const ts = typeof entry.timestamp === "string" ? Date.parse(entry.timestamp) : NaN;
      if (!Number.isFinite(ts)) continue;
      if (entry.type === "turn_context" && active && payload.turn_id === active.turnId) {
        if (callIdentifier(payload.model)) active.model = payload.model;
        if (callIdentifier(payload.effort)) active.effort = payload.effort;
      }
      if (entry.type !== "event_msg") continue;
      if (payload.type === "task_started") {
        const turnId = payload.turn_id;
        const id = typeof turnId === "string" ? nativeCallId("codex", parentId, agentId, turnId) : null;
        if (!id || typeof turnId !== "string") { active = undefined; continue; }
        const attribution = object(payload.turn_attribution);
        const parentTurn = attribution.parent_turn_id, rootTurn = attribution.root_turn_id;
        active = { id, agentId, parentId, role, turnId, parentTurnId: callIdentifier(parentTurn) ? parentTurn : null,
          rootTurnId: callIdentifier(rootTurn) ? rootTurn : null,
          at: new Date(ts).toISOString(), status: "unknown", durationMs: null, model: null, effort: null,
          tokens: unknownCodexUsage };
        baseline = previous;
        if (ts >= since && !turns.has(id)) turns.set(id, active);
      } else if (payload.type === "token_count") {
        const sample = codexCallUsage(payload);
        if (sample.input === null && sample.output === null && sample.total === null) continue;
        previous = sample;
        if (active) active.tokens = {
          input: counterDelta(sample.input, baseline.input), output: counterDelta(sample.output, baseline.output),
          total: counterDelta(sample.total, baseline.total),
        };
      } else if ((payload.type === "task_complete" || payload.type === "turn_aborted") &&
        active && payload.turn_id === active.turnId && ts >= Date.parse(active.at)) {
        active.status = payload.type === "task_complete" ? "completed" : "interrupted";
        active.durationMs = active.status === "completed" ? known(payload.duration_ms) : ts - Date.parse(active.at);
        if (turns.get(active.id)?.status === "unknown") turns.set(active.id, active);
        active = undefined;
      }
    }
  }
  return [...turns.values()].sort((a, b) => Date.parse(a.at) - Date.parse(b.at)).map((turn) =>
    // The ledger only accepts stable values. An active Codex turn's counters can still grow.
    turn.status === "unknown" ? { ...turn, tokens: unknownCodexUsage } : turn);
}

function codexSessions(roots: string[], cwd: string, leadOnly: boolean, saved: string): CodexSession[] {
  const sessions = new Map<string, Map<number, TokenUsage>>();
  for (const { file, meta, lines } of codexRollouts(roots, cwd, ["sessions"])) {
    if (leadOnly && object(meta.source).subagent !== undefined) continue;
    // codex -p calls made through pace agent keep a rollout (no --ephemeral); they are separate calls, not the lead.
    if (leadOnly && typeof meta.id === "string" && isSavedCall(saved, "codex", meta.id, cwd)) continue;
    const id = typeof meta.id === "string" ? meta.id : file;
    const session = sessions.get(id) ?? new Map<number, TokenUsage>(); sessions.set(id, session);
    for (const entry of lines) {
      const payload = object(entry.payload);
      if (entry.type !== "event_msg" || payload.type !== "token_count") continue;
      const usage = codexUsage(payload);
      const ts = Date.parse(entry.timestamp);
      if (!Object.keys(usage).length || !Number.isFinite(ts)) continue;
      if (!["input_tokens", "output_tokens"].every((key) => typeof usage[key] === "number" && Number.isSafeInteger(usage[key]) && usage[key] >= 0)) continue;
      if (["cached_input_tokens", "reasoning_output_tokens"].some((key) => usage[key] !== undefined && (typeof usage[key] !== "number" || !Number.isSafeInteger(usage[key]) || usage[key] < 0))) continue;
      session.set(ts, { ...zero(), input: count(usage.input_tokens), cachedInput: count(usage.cached_input_tokens), output: count(usage.output_tokens), reasoningOutput: count(usage.reasoning_output_tokens) });
    }
  }
  return [...sessions.values()].map((session) => ({ samples: [...session.entries()].sort(([a], [b]) => a - b).map(([ts, usage]) => ({ ts, usage })) }));
}
function geminiSamples(roots: string[], cwd: string): Sample[] {
  const samples = new Map<string, Sample>();
  for (const root of roots) for (const project of children(join(root, "tmp"))) {
    try {
      if (!plain(project) || !lstatSync(project).isDirectory()) continue;
      const rootFile = join(project, ".project_root");
      if (!matches(plainText(rootFile)?.trim(), cwd)) continue;
      for (const file of files(join(project, "chats"), ".json")) {
        try {
          const text = plainText(file);
          if (text === null) continue;
          const data = object(JSON.parse(text));
          const session = typeof data.sessionId === "string" ? data.sessionId : file;
          for (const [i, value] of (Array.isArray(data.messages) ? data.messages : []).entries()) {
            const message = object(value); const usage = object(message.tokens); const ts = Date.parse(message.timestamp);
            if (!Object.keys(usage).length || !Number.isFinite(ts)) continue;
            samples.set(`${session}:${message.id ?? i}`, { tool: "Gemini CLI", ts, usage: { ...zero(), input: count(usage.input), cachedInput: count(usage.cached), output: count(usage.output), reasoningOutput: count(usage.thoughts), tool: count(usage.tool) } });
          }
        } catch { /* Invalid individual chat. */ }
      }
    } catch { /* Missing project marker. */ }
  }
  return [...samples.values()];
}
function aggregate(samples: Sample[], codex: CodexSession[], range: TimeStats, now: string): TokenStats[] {
  const start = range.start ? Date.parse(range.start) : Infinity;
  const end = Date.parse(range.done ?? range.finish ?? range.merge ?? now);
  return (["Claude Code", "Codex", "Gemini CLI", "Cursor", "Antigravity"] as TokenTool[]).map((tool) => {
    if (tool === "Codex") {
      const usage = zero(); let samples = 0;
      for (const session of codex) {
        const inside = session.samples.filter((s) => s.ts >= start && s.ts <= end);
        const last = inside.at(-1); if (!last) continue;
        const baseline = session.samples.findLast((s) => s.ts < start)?.usage ?? zero();
        const delta = zero();
        for (const key of Object.keys(delta) as (keyof TokenUsage)[]) delta[key] = Math.max(0, last.usage[key] - baseline[key]);
        add(usage, delta); samples += inside.length;
      }
      return { tool, status: samples ? "recorded" : "missing", usage, samples };
    }
    const matching = samples.filter((s) => s.tool === tool && s.ts > start && s.ts <= end);
    const usage = zero(); for (const s of matching) add(usage, s.usage);
    return { tool, status: matching.length ? "recorded" : "missing", usage, samples: matching.length };
  });
}
export function collectProjectStats(repo: Repo, ref: ProjectRef, options: TokenOptions = {}): FullStats {
  const now = options.now ?? new Date().toISOString();
  const stats = collectStats(repo, ref, now, options.finishing, options.inputTrace);
  if (options.finishing) {
    stats.project.finish = now;
    stats.project.durationMs = stats.project.start ? Math.max(0, Date.parse(now) - Date.parse(stats.project.start)) : null;
  }
  if (options.sessionTokens === false) return { ...stats, coordinatorTokens: [], tokens: [], taskTokens: [] };
  const home = options.home ?? homedir(); const env = options.env ?? process.env;
  const codex = codexHomes(home, env);
  const leadOnly = options.leadOnly ?? false;
  const savedSessions = join(env.PACE_HOME || join(home, ".pace"), "agent-sessions");
  const header = readFileSync(join(repo.root, "projects", ref.dir, "PROJECT.md"), "utf8");
  const declared = /worktree:\s*`([^`]+)`/.exec(header)?.[1];
  // Resolve against the main checkout even when the worktree no longer exists.
  const workerPath = declared ? resolve(repo.mainRoot, declared) : ref.worktree;
  const samplesAt = (cwd: string) => [
    ...claudeSamples(homeRoots(home, env, "claude", "CLAUDE_CONFIG_DIR"), cwd, leadOnly, savedSessions),
    ...geminiSamples(homeRoots(home, env, "gemini", "GEMINI_CLI_HOME"), cwd),
  ];
  const samples = samplesAt(workerPath);
  const cumulative = codexSessions(codex, workerPath, leadOnly, savedSessions);
  const coordinatorTokens = normalPath(workerPath) === normalPath(repo.mainRoot) ? [] : aggregate(samplesAt(repo.mainRoot), codexSessions(codex, repo.mainRoot, leadOnly, savedSessions), { ...stats.project, finish: stats.project.merge ?? now }, now);
  return { ...stats, coordinatorTokens, tokens: aggregate(samples, cumulative, stats.project, now), taskTokens: stats.tasks.map((task) => ({ id: task.id, tokens: aggregate(samples, cumulative, task, now) })) };
}
export function formatProjectStats(stats: FullStats): string {
  const rows = (id: string, tokens: TokenStats[]) => tokens.map((t) => `| ${id} | ${t.tool} | ${t.status === "missing" ? "기록 없음" : `${t.usage.input} | ${t.usage.cachedInput} | ${t.usage.cacheCreationInput} | ${t.usage.output} | ${t.usage.reasoningOutput} | ${t.usage.tool}`} |`);
  return `${formatStats(stats)}\n\n| 대상 | 도구 | 입력 | 캐시 읽기 | 캐시 생성 | 출력 | 추론 | 도구 |\n|---|---|---|---|---|---|---|---|\n${[...rows(`${stats.project.id} 작업자`, stats.tokens), ...rows(`${stats.project.id} 코디네이터`, stats.coordinatorTokens), ...stats.taskTokens.flatMap((t) => rows(t.id, t.tokens))].join("\n")}\n\n캐시·추론은 도구별 의미가 다르므로 필드끼리 더하지 않습니다. Codex는 [착수, 완료] 마지막 누적값−착수 전 누적값을 rollout별로 계산하고, Claude/Gemini는 (착수, 완료] 메시지별 사용량입니다. 진행 중은 조회 시각까지. 작업 경과는 러닝 시간에서 답이 연결된 질의 대기를 뺀 값이며, 승인/질의 대기는 이 질의 대기와 finish→merge 대기의 합입니다. 미응답 추가 가능 대기는 답이 연결된 구간과의 겹침을 뺀 값입니다. 계약 승인 전 대기는 기록 없음(start에서 과거 승인 확인).`;
}
