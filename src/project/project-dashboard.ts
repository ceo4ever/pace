import { spawnSync } from "node:child_process";
import { closeSync, constants, fstatSync, lstatSync, mkdirSync, mkdtempSync, openSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, unlinkSync, writeFileSync, type Stats } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { writeFileAtomic } from "../core/fsutil.ts";
import { commonGitDirectory } from "../core/git-directory.ts";
import { inputHash, InputSnapshot, InputSnapshotError } from "../core/input-snapshot.ts";
import { assertSafeGitPath, packageRoot } from "../core/paths.ts";
import type { TeamMember } from "../team/model.ts";
import { loadTeamMember, safeTeamPath } from "../team/store.ts";
import { summarizeAgentCalls, type AgentCallLedger, type AgentCallTotals } from "./agent-calls.ts";
import { collectDashboardSuggestions, dashboardOpenRequests, type DashboardSuggestion } from "./dashboard-suggestions.ts";
import { readEvents, type ProjectEvent } from "./event-log.ts";
import { findProject, openRepo, readState, statsRepo, tableRows, type Repo } from "./harness.ts";
import { metricGateCommand, questionIntervals } from "./metrics.ts";
import { collectDashboard, type Dashboard } from "./metrics-report.ts";

const entryMarker = "<!-- pace:project-dashboard -->";
const snapshotPrefix = "window.PACE_PROJECT_DASHBOARD = ";
const loaderPrefix = "window.PACE_PROJECT_ASSETS = ";
const dashboardDirectory = "projects/dashboard";
const dashboardIgnore = "*\n";
const assetDirectory = join(packageRoot, "src", "dashboard", "project");

type Metrics = Pick<Dashboard, "project" | "tasks" | "eventCounts" | "reviews" | "reviewLedger" | "gateNotices"> & {
  gates: { task: string | null; passed: number; total: number }[];
};
type TokenSnapshot = Pick<Dashboard, "tokens" | "coordinatorTokens" | "taskTokens"> & {
  countedAt: string;
};

interface TaskPeriod { state: "running" | "question"; start: string; end: string | null; through?: string }
interface EventMarker { kind: "review" | "gate"; at: string; result: "pass" | "fail" | null }

interface DashboardAgent {
  name: string;
  periods: { task: string | null; start: string; durationMs: number; reviewer: boolean }[];
  tasks: { task: string | null; totals: AgentCallTotals }[];
  totals: AgentCallTotals;
}
type DashboardCalls = { state: "recorded"; agents: DashboardAgent[] } | { state: "missing" | "unreadable" };

interface TaskFlow {
  id: string;
  name: string;
  state: "waiting" | "running" | "review" | "done";
  gateFailed: boolean;
  questionPending: boolean;
  timeline: { periods: TaskPeriod[]; markers: EventMarker[] };
}

interface DashboardProject {
  id: string;
  name: string;
  state: string;
  contract: string;
  log: string | null;
  events: ProjectEvent[];
  flow: TaskFlow[];
  markers: EventMarker[];
  metrics: Metrics;
  tokens: TokenSnapshot | null;
  calls: DashboardCalls;
  suggestions: DashboardSuggestion[];
}

interface ProjectDashboard {
  generated: string;
  projects: DashboardProject[];
}

function eventMarker(event: ProjectEvent): EventMarker | null {
  if (event.type !== "review" && event.type !== "gate") return null;
  const pass = event.data?.pass === 1, fail = event.data?.fail === 1;
  const ok = event.type === "gate" ? event.ok : pass !== fail ? pass : event.ok;
  return { kind: event.type, at: event.ts, result: ok === undefined ? null : ok ? "pass" : "fail" };
}

function taskFlow(contract: string, events: ProjectEvent[], pendingTasks: Set<string>, generated: string): TaskFlow[] {
  const tasks = new Map<string, TaskFlow>();
  const completed = new Map<string, string>();
  const waiting = (id: string, name = id): TaskFlow => ({ id, name, state: "waiting", gateFailed: false, questionPending: pendingTasks.has(id), timeline: { periods: [], markers: [] } });
  for (const [id, name] of tableRows(contract, "## 태스크")) {
    if (id && /^T\d{2}$/.test(id)) tasks.set(id, waiting(id, name || id));
  }
  for (const event of events) {
    const id = event.t;
    if (!id) continue;
    const task = tasks.get(id) ?? waiting(id);
    tasks.set(id, task);
    const { periods, markers } = task.timeline;
    const period = periods.at(-1);
    if (event.type === "task_start" && event.ok !== false) {
      task.state = "running";
      task.gateFailed = false;
      completed.delete(id);
      if (period?.end !== null) periods.push({ state: "running", start: event.ts, end: null });
    }
    if (event.type === "task_done" && event.ok !== false) {
      task.state = "done";
      task.gateFailed = false;
      if (!completed.has(id)) completed.set(id, event.ts);
      if (period?.end === null) period.end = event.ts;
    }
    if (task.state !== "done" && (event.type === "gate" || event.type === "review")) {
      task.state = "review";
      if (event.type === "gate" && event.ok !== undefined) task.gateFailed = !event.ok;
    }
    const marker = eventMarker(event);
    if (marker) markers.push(marker);
  }
  for (const task of tasks.values()) {
    const done = completed.get(task.id);
    for (const interval of questionIntervals(events, Date.parse(done ?? generated), task.id)) {
      task.timeline.periods.push({ state: "question", start: new Date(interval.start).toISOString(),
        end: interval.end === null ? null : new Date(interval.end).toISOString(), ...(interval.end === null && done ? { through: done } : {}),
      });
    }
  }
  return [...tasks.values()];
}

function dashboardCalls(ledger: AgentCallLedger, isReviewer: (name: string, roots: readonly string[]) => boolean): DashboardCalls {
  if (ledger.state !== "recorded") return { state: ledger.state };
  const agents = [...Map.groupBy(ledger.rows, (call) => call.agent)].sort(([left], [right]) => left.localeCompare(right, "en"));
  return { state: "recorded", agents: agents.map(([name, rows]) => ({
    name, totals: summarizeAgentCalls(rows),
    tasks: [...Map.groupBy(rows, (row) => row.task)].map(([task, calls]) => ({ task, totals: summarizeAgentCalls(calls) })),
    periods: rows.toSorted((left, right) => left.at.localeCompare(right.at) || left.id.localeCompare(right.id)).flatMap((row) =>
      row.duration_ms.value === null ? [] : [{ task: row.task, start: row.at, durationMs: row.duration_ms.value, reviewer: isReviewer(name, ledger.sources.get(row.id)!) }]),
  })) };
}

function gateCounts(events: ProjectEvent[]): Metrics["gates"] {
  const scopes = Map.groupBy(events.filter(metricGateCommand), (event) => event.t ?? null);
  return [...scopes].map(([task, rows]) => ({ task, total: rows.length, passed: rows.filter((event) => event.ok === true).length }));
}

export function collectProjectDashboard(repo: Repo, generated: string, recount: boolean): ProjectDashboard {
  const main = { ...repo, root: repo.mainRoot };
  const directory = safeTeamPath(main.root, "projects", true);
  const folders = lstatSync(directory, { throwIfNoEntry: false }) ? readdirSync(directory, { withFileTypes: true }) : [];
  const projectIds = folders.flatMap((entry) => {
    const id = /^(P\d{3})_\d{6}_.+$/.exec(entry.name)?.[1];
    return entry.isDirectory() && id ? [id] : [];
  }).sort();
  const inputs = new InputSnapshot();
  const roles = new Map<string, TeamMember["role"] | undefined>();
  const roleFor = (root: string, name: string) => {
    const key = `${root}\0${name}`;
    if (!roles.has(key)) {
      try {
        roles.set(key, loadTeamMember(root, name, inputs).role);
      } catch (error) {
        if (error instanceof InputSnapshotError) throw error;
        roles.set(key, undefined);
      }
    }
    return roles.get(key);
  };
  const isReviewer = (name: string, roots: readonly string[]) => {
    const knownRoles = roots.map((root) => roleFor(root, name)).filter((role) => role !== undefined);
    return knownRoles.length > 0 && knownRoles.every((role) => role === "reviewer");
  };
  const projects = projectIds.map((id) => {
    const ref = findProject(main, id);
    const source = statsRepo(main, ref);
    const directory = `projects/${ref.dir}`;
    const path = safeTeamPath(source.root, `${directory}/PROJECT.md`);
    const bytes = readFileSync(path);
    inputs.record(path, inputHash(bytes));
    const contract = bytes.toString("utf8");
    const state = readState(contract);
    const logPath = safeTeamPath(source.root, `${directory}/log.jsonl`);
    const events = readEvents(join(source.root, directory), inputs).filter((event) => event.p === id);
    const log = inputs.files.has(logPath) ? pathToFileURL(logPath).href : null;
    let calls: DashboardCalls = { state: "missing" };
    const stats = collectDashboard(source, ref, {
      now: generated, includeMainCalls: true, sessionTokens: recount,
      onAgentCallLedger: (ledger) => { calls = dashboardCalls(ledger, isReviewer); },
    }, inputs);
    const { project, tasks, eventCounts, reviews, reviewLedger, gateNotices } = stats;
    const metrics = { project, tasks, eventCounts, reviews, reviewLedger, gateNotices, gates: gateCounts(events) };
    const tokens = recount ? {
      countedAt: generated,
      tokens: stats.tokens,
      coordinatorTokens: stats.coordinatorTokens,
      taskTokens: stats.taskTokens,
    } : null;
    const pending = dashboardOpenRequests(events, generated, state);
    const pendingTasks = new Set(pending.flatMap(({ task }) => task ? [task] : []));
    const suggestions = collectDashboardSuggestions({ root: main.root, project: directory, contract, state, generated, events, pending, log });
    return {
      id, name: ref.name, state, contract: pathToFileURL(path).href, log,
      events, flow: taskFlow(contract, events, pendingTasks, generated),
      markers: events.filter((event) => !event.t).flatMap((event) => eventMarker(event) ?? []),
      metrics, tokens, calls, suggestions,
    };
  });
  return { generated, projects };
}

function readSnapshot(path: string, repair: boolean): ProjectDashboard | null {
  if (!lstatSync(path, { throwIfNoEntry: false })) return null;
  const text = readFileSync(path, "utf8");
  if (!text.startsWith(snapshotPrefix)) {
    if (repair) return null;
    throw new Error("기존 프로젝트 자료 파일을 보존했습니다");
  }
  try {
    const snapshot = JSON.parse(text.slice(snapshotPrefix.length, -2)) as ProjectDashboard;
    if (Number.isFinite(Date.parse(snapshot.generated)) && Array.isArray(snapshot.projects) &&
      snapshot.projects.every((project) => project && /^P\d{3}$/.test(project.id) && Array.isArray(project.events) && Array.isArray(project.flow) && project.metrics?.project)) return snapshot;
  } catch { /* Generated data can be recovered by a manual refresh. */ }
  return null;
}

function sameFile(left: { dev: number; ino: number }, right: { dev: number; ino: number } | undefined): boolean {
  return right !== undefined && left.dev === right.dev && left.ino === right.ino;
}

const lockMarker = "pace-project-dashboard ";

function deadOwner(path: string, observed: Stats): boolean {
  if (!observed.isFile() || observed.size > 64) return false;
  let fd: number | undefined;
  try {
    fd = openSync(path, constants.O_RDONLY | constants.O_NONBLOCK | (constants.O_NOFOLLOW ?? 0));
    if (!sameFile(observed, fstatSync(fd))) return false;
    const text = readFileSync(fd, "utf8");
    if (!text.startsWith(lockMarker)) return false;
    const owner = text.slice(lockMarker.length);
    if (!/^[1-9]\d{0,9}\n$/.test(owner) || Number(owner) <= 1 || Number(owner) > 2_147_483_647) return false;
    try { process.kill(Number(owner), 0); }
    catch (error) { return (error as NodeJS.ErrnoException).code === "ESRCH"; }
    return false;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return false;
  } finally { if (fd !== undefined) closeSync(fd); }
}

function withDashboardLock<T>(directory: string, action: () => T): T {
  const path = join(directory, ".write-lock");
  const recovery = join(directory, ".recover-lock");
  const owner = `${lockMarker}${process.pid}\n`;
  const wait = new Int32Array(new SharedArrayBuffer(4));
  const until = performance.now() + 3000;
  const release = (file: string, identity: Stats) => {
    if (sameFile(identity, lstatSync(file, { throwIfNoEntry: false }))) unlinkSync(file);
  };
  for (;;) {
    try { writeFileAtomic(path, owner, { exclusive: true }); break; }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error; }
    const observed = lstatSync(path, { throwIfNoEntry: false });
    if (observed && deadOwner(path, observed)) {
      let guard: Stats | undefined;
      try {
        writeFileAtomic(recovery, owner, { exclusive: true });
        guard = lstatSync(recovery);
      } catch (error) { if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error; }
      if (guard) {
        try { if (deadOwner(path, observed)) release(path, observed); }
        finally { release(recovery, guard); }
        continue;
      }
    }
    if (performance.now() >= until) {
      throw new Error(`프로젝트 대시보드 쓰기 잠금: ${path} — 실행 중인 PACE가 없음을 확인한 뒤 ${path} 및 ${recovery}의 남은 잠금을 확인·정리하고 다시 실행하세요`);
    }
    Atomics.wait(wait, 0, 0, 20);
  }
  const identity = lstatSync(path);
  try { return action(); }
  finally { release(path, identity); }
}

function dashboardGit(root: string, args: string[]) {
  const env = { ...process.env, GIT_OPTIONAL_LOCKS: "0", GIT_TERMINAL_PROMPT: "0", GIT_NO_LAZY_FETCH: "1" };
  for (const key of ["GIT_DIR", "GIT_WORK_TREE", "GIT_COMMON_DIR", "GIT_INDEX_FILE"]) delete (env as NodeJS.ProcessEnv)[key];
  return spawnSync("git", ["-c", "core.fsmonitor=false", "-C", root, ...args], {
    env, encoding: "utf8", timeout: 5000, windowsHide: true,
  });
}

function dashboardMainRoot(gitDirectory: string): string {
  const unavailable = () => new Error("이 저장소의 main 작업 트리를 확인할 수 없습니다");
  const configured = dashboardGit(gitDirectory, ["--git-dir=.", "config", "--path", "--get", "core.worktree"]);
  const path = configured.stdout?.replace(/\n$/, "");
  const parent = dirname(gitDirectory);
  const root = configured.status === 0 && path ? resolve(gitDirectory, path)
    : configured.status === 1 && join(parent, ".git") === gitDirectory ? parent : null;
  if (!root) throw unavailable();
  assertSafeGitPath(root);
  const verified = dashboardGit(root, ["rev-parse", "--is-inside-work-tree", "--show-prefix", "--absolute-git-dir"]);
  const prefix = "true\n\n"; // A working tree with an empty prefix is at its root.
  if (verified.status !== 0 || !verified.stdout.startsWith(prefix) ||
      realpathSync.native(verified.stdout.slice(prefix.length, -1)) !== gitDirectory) throw unavailable();
  return realpathSync.native(root);
}

function ensureDashboardDirectory(base: string, directory: string, gitDirectory: string): void {
  if (!lstatSync(directory, { throwIfNoEntry: false })) {
    mkdirSync(dirname(directory), { recursive: true });
    // Publish the directory and its complete ignore rule together. A concurrent
    // Git traversal must never see the directory before it can read the rule.
    const staging = mkdtempSync(join(gitDirectory, "pace-dashboard-ignore-"));
    try {
      writeFileSync(join(staging, ".gitignore"), dashboardIgnore, { mode: 0o600 });
      try { renameSync(staging, directory); }
      catch (error) {
        // A concurrent publisher can have installed the nonempty directory first.
        if (!lstatSync(directory, { throwIfNoEntry: false })) throw error;
      }
    } finally { rmSync(staging, { recursive: true, force: true }); }
  }
  const ignore = safeTeamPath(base, `${dashboardDirectory}/.gitignore`);
  const stat = lstatSync(ignore, { throwIfNoEntry: false });
  if (stat?.isFile() && stat.size === dashboardIgnore.length) {
    const fd = openSync(ignore, constants.O_RDONLY | constants.O_NONBLOCK | (constants.O_NOFOLLOW ?? 0));
    try {
      if (sameFile(stat, fstatSync(fd)) && readFileSync(fd, "utf8") === dashboardIgnore) return;
    } finally { closeSync(fd); }
  }
  throw new Error(`기존 프로젝트 대시보드의 무시 규칙을 확인할 수 없어 폴더를 보존했습니다: ${ignore}`);
}

/** main 체크아웃에 `projects/`가 없으면(백로그만 쓰는 저장소) 아무것도 만들지 않고 null */
export function publishProjectDashboard(repo: Repo, recount: boolean): string | null {
  const gitDirectory = commonGitDirectory(repo.root);
  const base = dashboardMainRoot(gitDirectory);
  if (!lstatSync(safeTeamPath(base, "projects", true), { throwIfNoEntry: false })) return null;
  const directory = safeTeamPath(base, dashboardDirectory, true);
  const tracked = dashboardGit(base, ["ls-files", "--cached", "-z", "--", `:(top,icase)${dashboardDirectory}`]);
  if (tracked.status !== 0) throw new Error("프로젝트 대시보드 경로의 Git 인덱스를 확인하지 못했습니다");
  if (tracked.stdout || [dirname(directory), directory].some((path) => lstatSync(join(path, ".git"), { throwIfNoEntry: false }))) {
    throw new Error(`기존 Git 경로를 보존했습니다: ${directory}`);
  }
  ensureDashboardDirectory(base, directory, gitDirectory);
  const candidate = collectProjectDashboard({ ...repo, mainRoot: base }, new Date().toISOString(), recount);
  return withDashboardLock(directory, () => {
    const entry = safeTeamPath(base, `${dashboardDirectory}/index.html`);
    const data = safeTeamPath(base, `${dashboardDirectory}/data.js`);
    const loader = safeTeamPath(base, `${dashboardDirectory}/local.js`);
    const page = readFileSync(join(assetDirectory, "page.html"), "utf8").replaceAll("\r\n", "\n");
    const current = lstatSync(entry, { throwIfNoEntry: false }) ? readFileSync(entry, "utf8") : null;
    if (current !== null && !current.startsWith(entryMarker)) throw new Error("기존 프로젝트 대시보드 화면 파일을 보존했습니다");
    const currentLoader = lstatSync(loader, { throwIfNoEntry: false }) ? readFileSync(loader, "utf8") : null;
    if (currentLoader !== null && !currentLoader.startsWith(loaderPrefix)) throw new Error("기존 프로젝트 대시보드의 자산 연결 파일을 보존했습니다");
    const assetLink = `${loaderPrefix}${JSON.stringify(pathToFileURL(assetDirectory + "/").href)};\n`;
    const previous = readSnapshot(data, recount && current !== null && currentLoader !== null);
    const snapshot = previous && previous.generated > candidate.generated ? previous : candidate;
    const oldTokens = new Map(previous?.projects.map(({ id, tokens }) => [id, tokens]));
    const newTokens = new Map(candidate.projects.map(({ id, tokens }) => [id, tokens]));
    for (const project of snapshot.projects) {
      const before = oldTokens.get(project.id);
      const after = newTokens.get(project.id);
      const latest = after && (!before || after.countedAt >= before.countedAt) ? after : before;
      project.tokens = latest ? {
        countedAt: latest.countedAt,
        tokens: latest.tokens,
        coordinatorTokens: latest.coordinatorTokens,
        taskTokens: latest.taskTokens,
      } : null;
    }
    const json = JSON.stringify(snapshot).replaceAll("<", "\\u003c").replaceAll("\u2028", "\\u2028").replaceAll("\u2029", "\\u2029");
    if (currentLoader !== assetLink) writeFileAtomic(loader, assetLink);
    if (current !== page) writeFileAtomic(entry, page);
    writeFileAtomic(data, `${snapshotPrefix}${json};\n`);
    return entry;
  });
}

export function refreshProjectDashboard(cwd: string, base?: string): void {
  try { publishProjectDashboard(openRepo(cwd, base), false); }
  catch (error) {
    process.stderr.write(`pace: 경고: 프로젝트 대시보드 갱신 실패: ${(error as Error).message}\n`);
  }
}

export function openProjectDashboard(entry: string): void {
  const url = pathToFileURL(entry).href;
  const [opener, ...args] = process.platform === "win32" ? ["rundll32.exe", "url.dll,FileProtocolHandler", url]
    : process.platform === "darwin" ? ["open", url] : ["xdg-open", url];
  const result = spawnSync(opener, args, { stdio: "ignore", timeout: 5000, windowsHide: true });
  if (result.status !== 0) throw new Error(`프로젝트 대시보드 파일을 열 수 없습니다: ${entry}`);
}
