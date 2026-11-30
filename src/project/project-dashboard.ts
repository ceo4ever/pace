import { spawnSync } from "node:child_process";
import { closeSync, constants, fstatSync, lstatSync, mkdirSync, openSync, readFileSync, readdirSync, unlinkSync, type Stats } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { writeFileAtomic } from "../core/fsutil.ts";
import { commonGitDirectory } from "../core/git-directory.ts";
import { packageRoot } from "../core/paths.ts";
import { safeTeamPath } from "../team/store.ts";
import { readEvents, type ProjectEvent } from "./event-log.ts";
import { findProject, openRepo, readState, statsRepo, tableRows, type Repo } from "./harness.ts";
import { questionIntervals } from "./metrics.ts";
import { collectDashboard, type Dashboard } from "./metrics-report.ts";
import { collectRequestEvents } from "./request-events.ts";

const entryMarker = "<!-- pace:project-dashboard -->";
const snapshotPrefix = "window.PACE_PROJECT_DASHBOARD = ";
const loaderPrefix = "window.PACE_PROJECT_ASSETS = ";
const dashboardDirectory = "pace/project-dashboard";
const assetDirectory = join(packageRoot, "src", "dashboard", "project");

type Metrics = Pick<Dashboard, "project" | "tasks" | "eventCounts" | "reviews" | "reviewLedger" | "gateNotices">;
type TokenSnapshot = Pick<Dashboard, "tokens" | "coordinatorTokens" | "taskTokens" | "agentCalls"> & {
  countedAt: string;
  roles: NonNullable<Dashboard["team"]>["roles"];
};

interface TaskFlow {
  id: string;
  name: string;
  state: "waiting" | "running" | "review" | "done";
  gateFailed: boolean;
  questionPending: boolean;
  periods: { state: "running" | "review" | "question" | "blocked"; start: string; end: string | null }[];
}

interface DashboardProject {
  id: string;
  name: string;
  state: string;
  contract: string;
  log: string | null;
  events: ProjectEvent[];
  flow: TaskFlow[];
  metrics: Metrics;
  tokens: TokenSnapshot | null;
  suggestions: [];
}

interface ProjectDashboard {
  generated: string;
  projects: DashboardProject[];
}

export function dashboardOpenRequests(events: ProjectEvent[], generated: string, state: string) {
  if (state === "병합 대기" || state === "완료") return [];
  const limit = Date.parse(generated);
  return collectRequestEvents(events, (at) => Date.parse(at) <= limit, () => true).items.filter((request) =>
    request.rootAt !== null && !request.scopeConflict && !request.attributionUnconfirmed && !request.ownerAnswered && !request.coordinatorAnswered);
}

function taskFlow(contract: string, events: ProjectEvent[], pendingTasks: Set<string>): TaskFlow[] {
  const tasks = new Map<string, TaskFlow>();
  for (const [id, name] of tableRows(contract, "## 태스크")) {
    if (id && /^T\d{2}$/.test(id)) tasks.set(id, { id, name: name || id, state: "waiting", gateFailed: false, questionPending: pendingTasks.has(id), periods: [] });
  }
  for (const event of events) {
    const id = event.t;
    if (!id) continue;
    const task: TaskFlow = tasks.get(id) ?? { id, name: id, state: "waiting", gateFailed: false, questionPending: pendingTasks.has(id), periods: [] };
    tasks.set(id, task);
    let next = task.state;
    if (event.type === "task_start" && event.ok !== false) { next = "running"; task.gateFailed = false; }
    if (event.type === "task_done" && event.ok !== false) { next = "done"; task.gateFailed = false; }
    if (task.state !== "done" && (event.type === "gate" || event.type === "review")) {
      next = "review";
      if (event.type === "gate" && event.ok !== undefined) task.gateFailed = !event.ok;
    }
    const periodState = task.gateFailed ? "blocked" : next;
    const previous = task.periods.at(-1);
    task.state = next;
    if (previous?.end === null && previous.state === periodState) continue;
    if (previous?.end === null) previous.end = event.ts;
    if (periodState === "running" || periodState === "review" || periodState === "blocked") {
      task.periods.push({ state: periodState, start: event.ts, end: null });
    }
  }
  for (const task of tasks.values()) {
    const done = task.state === "done" ? task.periods.at(-1)?.end : null;
    const date = (epoch: number) => new Date(epoch).toISOString();
    for (const interval of questionIntervals(events, done ? Date.parse(done) : Infinity, task.id)) {
      task.periods.push({ state: "question", start: date(interval.start), end: interval.end === null ? done ?? null : date(interval.end) });
    }
  }
  return [...tasks.values()];
}

export function collectProjectDashboard(repo: Repo, generated: string, recount: boolean): ProjectDashboard {
  const main = { ...repo, root: repo.mainRoot };
  const directory = safeTeamPath(main.root, "projects", true);
  const folders = lstatSync(directory, { throwIfNoEntry: false }) ? readdirSync(directory, { withFileTypes: true }) : [];
  const projectIds = folders.flatMap((entry) => {
    const id = /^(P\d{3})_\d{6}_.+$/.exec(entry.name)?.[1];
    return entry.isDirectory() && id ? [id] : [];
  }).sort();
  const projects = projectIds.map((id) => {
    const ref = findProject(main, id);
    const source = statsRepo(main, ref);
    const directory = `projects/${ref.dir}`;
    const path = safeTeamPath(source.root, `${directory}/PROJECT.md`);
    const contract = readFileSync(path, "utf8");
    const state = readState(contract);
    const log = safeTeamPath(source.root, `${directory}/log.jsonl`);
    const events = readEvents(join(source.root, directory)).filter((event) => event.p === id);
    const stats = collectDashboard(source, ref, { now: generated, includeMainCalls: true, sessionTokens: recount });
    const { project, tasks, eventCounts, reviews, reviewLedger, gateNotices } = stats;
    const metrics = { project, tasks, eventCounts, reviews, reviewLedger, gateNotices };
    const tokens = recount ? {
      countedAt: generated,
      tokens: stats.tokens,
      coordinatorTokens: stats.coordinatorTokens,
      taskTokens: stats.taskTokens,
      roles: stats.team?.roles ?? [],
      agentCalls: stats.agentCalls,
    } : null;
    const pendingTasks = new Set(dashboardOpenRequests(events, generated, state).flatMap(({ task }) => task ? [task] : []));
    return {
      id, name: ref.name, state, contract: pathToFileURL(path).href,
      log: lstatSync(log, { throwIfNoEntry: false }) ? pathToFileURL(log).href : null,
      events, flow: taskFlow(contract, events, pendingTasks), metrics, tokens, suggestions: [] as [],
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

export function publishProjectDashboard(repo: Repo, recount: boolean): string {
  const base = commonGitDirectory(repo.root);
  const directory = safeTeamPath(base, dashboardDirectory, true);
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const candidate = collectProjectDashboard(repo, new Date().toISOString(), recount);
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
      project.tokens = after && (!before || after.countedAt >= before.countedAt) ? after : before ?? null;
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
