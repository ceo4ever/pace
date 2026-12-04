import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { recordAgentCall, unknownCallValue, type AgentCall } from "../src/project/agent-calls.ts";
import { recordEvent } from "../src/project/event-log.ts";
import { findProject, openRepo, statsRepo } from "../src/project/harness.ts";
import { collectDashboard } from "../src/project/metrics-report.ts";
import { completeGateEvent } from "../src/project/event-log.ts";
import { collectDashboardSuggestions } from "../src/project/dashboard-suggestions.ts";
import { collectProjectDashboard } from "../src/project/project-dashboard.ts";
import { loadTeamMember } from "../src/team/store.ts";
import { packageRoot } from "../src/core/paths.ts";
import { runPace, sessionFreeEnv, tempDir } from "./helpers.ts";

const active = "projects/P002_260101_진행";
const finished = "projects/P001_260101_완료";
const at = (n: number) => new Date(Date.UTC(2026, 0, 1, 0, 0, n)).toISOString();
type Snapshot = ReturnType<typeof collectProjectDashboard>;

function write(file: string, text: string): void {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
}

function call(id: number, start: number, fields: Partial<AgentCall> = {}): AgentCall {
  const configuration = { requested: unknownCallValue, actual: unknownCallValue };
  return {
    version: 1, id: id.toString(16).padStart(32, "0"), at: at(start), task: "T01", agent: "team-checker",
    engine: "codex", route: "manual", status: "completed", reason: null, replacement_reason: null, ref: null,
    model: configuration, effort: configuration, duration_ms: unknownCallValue,
    tokens: { input: unknownCallValue, output: unknownCallValue, total: unknownCallValue }, ...fields,
  };
}

function fixture() {
  const home = tempDir(), root = tempDir(), worktree = join(tempDir(), "작업 사본");
  const configEnv = { GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: join(home, "gitconfig") };
  const env: NodeJS.ProcessEnv = { ...sessionFreeEnv(), ...configEnv, HOME: home, USERPROFILE: home };
  const git = (cwd: string, ...args: string[]) => {
    const result = spawnSync("git", ["-C", cwd, ...args], { encoding: "utf8", env });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  };
  const pace = (cwd: string, ...args: string[]) => runPace(args, { cwd, home, env: { ...configEnv, PATH: join(home, "bin") + (process.platform === "win32" ? ";" : ":") + env.PATH } });
  git(root, "init", "-q", "-b", "main");
  git(root, "config", "user.name", "Fixture");
  git(root, "config", "user.email", "fixture@example.test");
  write(join(root, "backlogs", "README.html"), "<p>기존 현황판</p>\n");
  write(join(root, "backlogs", "dashboard", "data.js"), "");
  write(join(root, finished, "PROJECT.md"), "# P001\n- 상태: 완료\n");
  write(join(root, active, "PROJECT.md"), "# P002\n\n- 상태: 정의\n\n## 태스크\n\n| T | 이름 | 상태 | 커밋 |\n|---|---|---|---|\n| T01 | 관측 | 대기 | |\n| T02 | 후속 | 대기 | |\n");
  git(root, "add", ".");
  git(root, "commit", "-qm", "fixture");
  git(root, "worktree", "add", "-qb", "project/P002", worktree);
  const dir = join(worktree, active), contract = join(dir, "PROJECT.md");
  write(contract, readFileSync(contract, "utf8").replace("상태: 정의", `상태: 진행\n- worktree: \`${relative(root, worktree)}\``));
  const event = (time: number, type: Parameters<typeof recordEvent>[1]["type"], fields: Partial<Parameters<typeof recordEvent>[1]> = {}) => {
    assert.ok(recordEvent(dir, { p: "P002", ts: at(time), type, by: "cli", msg: type, ...fields }));
  };
  event(0, "start", { ok: true });
  event(1, "task_start", { t: "T01", ok: true });
  event(2, "question", { t: "T01", requestId: "one", by: "agent" });
  event(3, "gate", { t: "T01", msg: "check: contract", ok: false, data: { check: 1, notices: 2, notice_contract: 2 } });
  event(4, "answer", { t: "T01", requestId: "one", by: "coordinator" });
  event(4, "review", { t: "T01", by: "agent", msg: "reviewer fail blocking 1 should_fix 0", data: { reviewer: 1, fail: 1, blocking: 1, should_fix: 0 } });
  event(5, "gate", { t: "T01", msg: "check", ok: true, data: { check: 1 } });
  event(6, "task_done", { t: "T01", ok: true });
  event(7, "note", { t: "T01", by: "agent", msg: "<script>document.title='예제'</script>" });
  const cache = join(root, "projects", "dashboard");
  const raw = () => readFileSync(join(cache, "data.js"), "utf8");
  const snapshot = (): Snapshot => JSON.parse(raw().slice("window.PACE_PROJECT_DASHBOARD = ".length, -2));
  const addCall = (row: AgentCall, checkout = worktree) => recordAgentCall({ root: checkout, directory: active, task: row.task }, row);
  return { home, configEnv, root, worktree, pace, git, dir, contract, event, addCall, cache, raw, snapshot };
}

function projectAssets(cache: string): string {
  const loader = readFileSync(join(cache, "local.js"), "utf8");
  const dir = /^window\.PACE_PROJECT_ASSETS = "(\.\/pace-assets\/[a-f0-9]{64}\/)";\n$/.exec(loader)?.[1];
  assert.ok(dir, loader);
  return join(cache, dir);
}

test("project dashboard reads the owning worktree and uses stats and the recorded task sequence", () => {
  const f = fixture();
  f.event(7, "gate", { ok: false, msg: "finish: contract", data: { finish: 1 } });
  f.event(3, "question", { t: "T01", by: "agent", requestId: "unanswered" });
  const repo = openRepo(f.root), ref = findProject(repo, "P002"), now = at(9);
  const dashboard = collectProjectDashboard(repo, now, false);
  assert.deepEqual(dashboard.projects.map(({ id, state }) => [id, state]), [["P001", "완료"], ["P002", "진행"]]);
  const project = dashboard.projects[1]!;
  const stats = collectDashboard(statsRepo(repo, ref), ref, { now, includeMainCalls: true, sessionTokens: false });
  const { gates, ...metrics } = project.metrics;
  assert.deepEqual(metrics, {
    project: stats.project, tasks: stats.tasks, eventCounts: stats.eventCounts,
    reviews: stats.reviews, reviewLedger: stats.reviewLedger, gateNotices: stats.gateNotices,
  });
  assert.equal(project.tokens, null);
  assert.deepEqual(gates, [{ task: "T01", passed: 1, total: 2 }, { task: null, passed: 0, total: 1 }]);
  assert.deepEqual(project.flow.map(({ id, state }) => [id, state]), [["T01", "done"], ["T02", "waiting"]]);
  assert.deepEqual(project.flow[0]!.timeline.periods, [
    { state: "running", start: at(1), end: at(6) },
    { state: "question", start: at(2), end: at(4) },
    { state: "question", start: at(3), end: null, through: at(6) },
  ]);
  assert.deepEqual(project.flow[0]!.timeline.markers, [
    { kind: "gate", at: at(3), result: "fail" }, { kind: "review", at: at(4), result: "fail" }, { kind: "gate", at: at(5), result: "pass" },
  ]);
  assert.deepEqual(project.markers, [{ kind: "gate", at: at(7), result: "fail" }]);
  assert.ok(project.events.some((event) => event.type === "note"));
  assert.equal(project.metrics.gateNotices.total, 2);
});

test("project dashboard uses one merged call ledger for measured periods, task cells and stats totals", () => {
  const f = fixture();
  const measured = (value: number) => ({ value, source: "pm" as const });
  for (const [root, role] of [[f.worktree, "maker"], [f.root, "reviewer"]] as const) {
    write(join(root, ".pace/team/agents/team-checker.md"), [
      "---", "name: team-checker", `role: ${role}`, "tier: high", "stage: [검토]", "resources: []", "tools: []", "---", "", "시험 역할.", "",
    ].join("\n"));
  }
  f.addCall(call(1, 2, { duration_ms: measured(4000) }));
  recordAgentCall({ root: f.root, directory: active, task: "T01" }, call(1, 2, {
    definition: loadTeamMember(f.root, "team-checker").hash, tokens: { input: measured(8), output: measured(2), total: measured(10) },
  }), { applyDefinition: true });
  f.addCall(call(2, 3, { engine: "claude", duration_ms: measured(2000) }));
  f.addCall(call(3, 7, { task: null }));
  recordAgentCall({ root: f.root, directory: active, task: "T01" }, call(4, 4, {
    definition: loadTeamMember(f.worktree, "team-checker").hash, duration_ms: measured(1000),
  }), { applyDefinition: true });
  const repo = openRepo(f.root), ref = findProject(repo, "P002"), now = at(9);
  const collect = () => collectProjectDashboard(repo, now, false);
  const dashboard = collect();
  assert.deepEqual(dashboard, collect());
  const [missing, recorded] = dashboard.projects;
  assert.equal(missing!.calls.state, "missing");
  assert.equal(recorded!.calls.state, "recorded");
  if (recorded!.calls.state !== "recorded") assert.fail("calls missing");
  const [reviewer] = recorded!.calls.agents;
  assert.deepEqual(reviewer!.periods, [
    { task: "T01", start: at(2), durationMs: 4000, reviewer: false },
    { task: "T01", start: at(3), durationMs: 2000, reviewer: false },
    { task: "T01", start: at(4), durationMs: 1000, reviewer: true },
  ]);
  assert.deepEqual(reviewer!.tasks.map(({ task, totals }) => [task, totals.attempts, totals.durationMs, totals.totalTokens]), [
    ["T01", 3, { known: 7000, unknown: 0 }, { known: 10, unknown: 2 }],
    [null, 1, { known: null, unknown: 1 }, { known: null, unknown: 1 }],
  ]);
  const stats = collectDashboard(statsRepo(repo, ref), ref, { now, includeMainCalls: true, sessionTokens: false });
  assert.equal(stats.agentCalls?.state, "recorded");
  if (stats.agentCalls?.state !== "recorded") assert.fail("stats missing");
  assert.equal(reviewer!.totals.attempts, stats.agentCalls.groups.reduce((n, group) => n + group.attempts, 0));
  for (const key of ["durationMs", "inputTokens", "outputTokens", "totalTokens"] as const) {
    const amounts: { known: number | null; unknown: number }[] = stats.agentCalls.groups.map((group) => group[key]);
    assert.deepEqual(reviewer!.totals[key], { known: amounts.reduce((n, value) => n + (value.known ?? 0), 0), unknown: amounts.reduce((n, value) => n + value.unknown, 0) });
  }
  write(join(f.dir, "calls/log.jsonl"), "{손상\n");
  const damaged = collect().projects[1]!;
  assert.deepEqual(damaged.calls, { state: "unreadable" });
  assert.deepEqual(damaged.flow, recorded!.flow);
  assert.deepEqual(damaged.metrics, recorded!.metrics);
});

test("project dashboard CLI opens the shared main entry, freezes tokens and isolates publication failure", { skip: process.platform === "win32" }, () => {
  const f = fixture();
  const refresh = () => f.pace(f.root, "backlog", "refresh");
  const state = () => [f.git(f.root, "status", "--porcelain"), f.git(f.worktree, "status", "--porcelain")];
  const prime = refresh();
  assert.equal(prime.status, 0, prime.stderr);
  assert.doesNotMatch(prime.stderr, /프로젝트 대시보드 갱신 실패/);
  assert.equal(f.snapshot().projects[1]!.tokens, null);
  assert.ok(f.raw().includes("\\u003cscript>"));
  assert.ok(!f.raw().includes("<script>"));

  const opener = join(f.home, "bin", process.platform === "darwin" ? "open" : "xdg-open");
  mkdirSync(dirname(opener));
  writeFileSync(opener, '#!/bin/sh\nprintf "%s\\n" "$1" > "$HOME/opened"\n', { mode: 0o700 });
  const history = join(f.home, ".codex", "sessions", "test.jsonl");
  const setTokens = (value: number) => write(history, [
    { type: "session_meta", payload: { id: "test", cwd: f.worktree } },
    { type: "event_msg", timestamp: at(9), payload: { type: "token_count", info: { total_token_usage: { input_tokens: value, output_tokens: value } } } },
  ].map((row) => JSON.stringify(row)).join("\n") + "\n");
  setTokens(7);
  writeFileSync(f.contract, readFileSync(f.contract, "utf8").replace("| T02 | 후속 |", "| T02 | 직접 편집 |"));
  const before = state();
  const manual = () => f.pace(f.worktree, "backlog", "refresh", "--project-dashboard");
  const first = manual();
  assert.equal(first.status, 0, first.stderr);
  const entry = join(f.cache, "index.html");
  assert.equal(readFileSync(join(f.home, "opened"), "utf8").trim(), pathToFileURL(entry).href);
  assert.equal(readFileSync(entry, "utf8"), readFileSync(new URL("../src/dashboard/project/page.html", import.meta.url), "utf8").replaceAll("\r\n", "\n"));
  const assets = projectAssets(f.cache);
  for (const name of ["style.css", "app.js"]) {
    assert.deepEqual(readFileSync(join(assets, name)), readFileSync(join(packageRoot, "src/dashboard/project", name)));
  }
  assert.deepEqual(readFileSync(join(assets, "backlog.css")), readFileSync(join(packageRoot, "src/dashboard/backlog/style.css")));
  assert.match(readFileSync(join(assets, "style.css"), "utf8"), /^@import "\.\/backlog\.css";/);
  for (const file of [entry, join(f.cache, "local.js"), join(assets, "style.css"), join(assets, "backlog.css"), join(assets, "app.js")]) {
    assert.doesNotMatch(readFileSync(file, "utf8"), /(?:file|https?):\/\/|["'](?:\/\/|[a-z]:[/\\])[^"']|(?:src|href)\s*=\s*["']\/|(?:url\(|@import\s+)\s*["']?\//i);
  }
  assert.deepEqual(state(), before);
  const tokens = f.snapshot().projects[1]!.tokens;
  assert.equal(f.snapshot().projects[1]!.flow[1]?.name, "직접 편집");
  assert.equal(tokens?.tokens.find(({ tool }) => tool === "Codex")?.usage.output, 7);
  assert.equal(Object.hasOwn(tokens!, "roles"), false);
  setTokens(19);
  f.addCall(call(4, 8, { duration_ms: { value: 2000, source: "pm" } }));
  f.event(8, "note", { msg: "자동 갱신 관측", by: "agent" });
  const auto = refresh();
  assert.equal(auto.status, 0, auto.stderr);
  assert.deepEqual(f.snapshot().projects[1]!.tokens, tokens);
  assert.equal(f.snapshot().projects[1]!.calls.state, "recorded");
  assert.equal(f.snapshot().projects[1]!.events.at(-1)?.msg, "자동 갱신 관측");
  const second = manual();
  assert.equal(second.status, 0, second.stderr);
  assert.equal(f.snapshot().projects[1]!.tokens?.tokens.find(({ tool }) => tool === "Codex")?.usage.output, 19);
  const fromMain = f.pace(f.root, "backlog", "refresh", "--project-dashboard");
  assert.equal(fromMain.status, 0, fromMain.stderr);
  assert.equal(fromMain.stdout, second.stdout);
  assert.equal(readFileSync(join(f.home, "opened"), "utf8").trim(), pathToFileURL(entry).href);

  for (const corrupt of ["", "window.PACE_PROJECT_DASHBOARD = {\"generated\":\"2026-02-01T00:00:00.000Z\",\"projects\":[null]};\n"]) {
    write(join(f.cache, "data.js"), corrupt);
    const repaired = manual();
    assert.equal(repaired.status, 0, repaired.stderr);
    assert.equal(f.snapshot().projects[1]!.id, "P002");
  }

  const beforeFailure = state();
  const log = readFileSync(join(f.dir, "log.jsonl"), "utf8");
  const head = f.git(f.root, "rev-parse", "HEAD");
  const data = join(f.cache, "data.js");
  const original = f.raw();
  renameSync(data, data + ".previous");
  mkdirSync(data);
  const failed = refresh();
  assert.equal(failed.status, auto.status);
  assert.equal(failed.stdout, auto.stdout);
  assert.match(failed.stderr, /프로젝트 대시보드 갱신 실패/);
  assert.equal(f.git(f.root, "rev-parse", "HEAD"), head);
  assert.equal(readFileSync(join(f.dir, "log.jsonl"), "utf8"), log);
  assert.deepEqual(state(), beforeFailure);
  assert.ok(existsSync(data));
  assert.equal(readFileSync(data + ".previous", "utf8"), original);
});

test("project dashboard refresh updates local copies and protects user edits during migration", () => {
  const f = fixture();
  assert.equal(f.pace(f.worktree, "backlog", "refresh").status, 0);
  const previous = projectAssets(f.cache);
  const loader = join(f.cache, "local.js");
  const old = `window.PACE_PROJECT_ASSETS = ${JSON.stringify(pathToFileURL(join(tempDir(), "외부 설치 #", "src/dashboard/project") + "/").href)};\n`;
  write(loader, old + "// edited by user\n");
  const rejected = f.pace(f.worktree, "backlog", "refresh");
  assert.match(rejected.stderr, /연결 파일을 보존/);
  assert.equal(readFileSync(loader, "utf8"), old + "// edited by user\n");
  write(loader, old);
  assert.equal(f.pace(f.worktree, "backlog", "refresh").status, 0);
  assert.equal(projectAssets(f.cache), previous);

  const app = tempDir();
  for (const name of ["bin", "src", "package.json"]) cpSync(join(packageRoot, name), join(app, name), { recursive: true });
  const source = join(app, "src/dashboard/project");
  const run = () => spawnSync(process.execPath, [join(app, "bin/pace.ts"), "backlog", "refresh"], {
    cwd: f.worktree, encoding: "utf8", env: { ...sessionFreeEnv(), ...f.configEnv, PACE_HOME: f.home },
  });
  write(join(source, "retired.css"), "/* next version will remove this */");
  const entry = join(f.cache, "index.html");
  const page = readFileSync(entry, "utf8");
  write(entry, page + "<!-- user edit -->\n");
  const rejectedPage = run();
  assert.match(rejectedPage.stderr, /화면 파일을 보존/);
  assert.equal(readFileSync(entry, "utf8"), page + "<!-- user edit -->\n");
  write(entry, page);
  const updated = run();
  assert.equal(updated.status, 0, updated.stderr);
  assert.doesNotMatch(updated.stderr, /프로젝트 대시보드 갱신 실패/);
  const next = projectAssets(f.cache);
  assert.ok(existsSync(join(next, "retired.css")));
  assert.ok(!existsSync(previous));
  assert.equal(f.git(f.root, "status", "--porcelain", "--", "projects/dashboard"), "");
  unlinkSync(join(source, "retired.css"));
  const pruned = run();
  assert.equal(pruned.status, 0, pruned.stderr);
  assert.doesNotMatch(pruned.stderr, /프로젝트 대시보드 갱신 실패/);
  assert.ok(!existsSync(next), "retired release is removed");
  assert.ok(!existsSync(join(projectAssets(f.cache), "retired.css")));
});

test("project dashboard auto refresh shares one Git-ignored main directory from two worktrees", () => {
  const f = fixture();
  const second = join(tempDir(), "second checkout");
  f.git(f.root, "worktree", "add", "-qb", "second", second);
  const legacy = join(f.root, ".git", "pace", "project-dashboard", "data.js");
  write(legacy, "previous dashboard\n");
  const prior = statSync(legacy);

  let generated = "";
  for (const cwd of [f.worktree, second, f.root]) {
    const result = f.pace(cwd, "backlog", "refresh");
    assert.equal(result.status, 0, result.stderr);
    assert.doesNotMatch(result.stderr, /프로젝트 대시보드 갱신 실패/);
    const snapshot = f.snapshot();
    assert.ok(snapshot.generated > generated);
    assert.deepEqual(snapshot.projects.map(({ id }) => id), ["P001", "P002"]);
    generated = snapshot.generated;
  }
  for (const worktree of [f.worktree, second]) assert.ok(!existsSync(join(worktree, "projects", "dashboard")));
  assert.equal(readFileSync(join(f.cache, ".gitignore"), "utf8"), "*\n");
  assert.equal(f.git(f.root, "status", "--porcelain", "--untracked-files=all", "--", "projects/dashboard"), "");
  assert.equal(f.git(f.root, "status", "--short", "--ignored", "--", "projects/dashboard").trim(), "!! projects/dashboard/");
  f.git(f.root, "add", "-A");
  assert.equal(f.git(f.root, "diff", "--cached", "--name-only", "--", "projects/dashboard"), "");
  const backlogData = readFileSync(join(f.root, "backlogs", "dashboard", "data.js"), "utf8");
  assert.doesNotMatch(backlogData, /projects\/dashboard\/index\.html/);
  assert.equal(readFileSync(legacy, "utf8"), "previous dashboard\n");
  assert.equal(statSync(legacy).mtimeMs, prior.mtimeMs);
});

test("project dashboard is not created in a backlog-only repository without projects/", () => {
  const home = tempDir(), root = tempDir();
  const configEnv = { GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: join(home, "gitconfig") };
  const git = (...args: string[]) => {
    const result = spawnSync("git", ["-C", root, "-c", "user.name=Fixture", "-c", "user.email=fixture@example.test", ...args], { encoding: "utf8", env: { ...sessionFreeEnv(), ...configEnv, HOME: home } });
    assert.equal(result.status, 0, result.stderr);
  };
  git("init", "-q", "-b", "main");
  const pace = (...args: string[]) => runPace(args, { cwd: root, home, env: configEnv });
  const installed = pace("backlog", "init");
  assert.equal(installed.status, 0, installed.stderr);
  git("add", ".");
  git("commit", "-qm", "backlog");

  const auto = pace("backlog", "refresh");
  assert.equal(auto.status, 0, auto.stderr);
  assert.doesNotMatch(auto.stderr, /프로젝트 대시보드/);
  const manual = pace("backlog", "refresh", "--project-dashboard");
  assert.equal(manual.status, 0, manual.stderr);
  assert.match(manual.stdout, /^프로젝트 없음/);
  assert.doesNotMatch(manual.stdout, /프로젝트 대시보드: /);
  assert.ok(!existsSync(join(root, "projects")));

  write(join(root, "projects"), "not a directory\n");
  const refused = pace("backlog", "refresh", "--project-dashboard");
  assert.equal(refused.status, 1, refused.stdout + refused.stderr);
  assert.match(refused.stderr, /디렉터리/);
  assert.equal(readFileSync(join(root, "projects"), "utf8"), "not a directory\n");
});

test("project dashboard refuses separate Git metadata without a primary path and bare repositories", () => {
  const f = fixture();
  const parent = tempDir(), primary = join(tempDir(), "primary"), metadata = join(parent, "metadata");
  mkdirSync(primary);
  f.git(primary, "init", "-q", "-b", "main", "--separate-git-dir", metadata);
  f.git(primary, "fetch", "-q", f.root, "main");
  f.git(primary, "reset", "-q", "--hard", "FETCH_HEAD");
  const bare = join(tempDir(), ".git");
  f.git(f.root, "clone", "-q", "--bare", f.root, bare);

  for (const initial of [primary, bare]) {
    const worktree = join(tempDir(), "linked");
    f.git(initial, "worktree", "add", "-qb", "linked", worktree);
    const auto = f.pace(worktree, "backlog", "refresh");
    assert.equal(auto.status, 0, auto.stderr);
    assert.match(auto.stderr, /프로젝트 대시보드 갱신 실패: .*main 작업 트리/);
    for (const cwd of [initial, worktree]) {
      const manual = f.pace(cwd, "backlog", "refresh", "--project-dashboard");
      assert.equal(manual.status, 1, manual.stdout + manual.stderr);
      assert.match(manual.stderr, /main 작업 트리|work tree/);
      assert.ok(!existsSync(join(cwd, "projects", "dashboard")));
    }
  }
  for (const path of [parent, metadata, dirname(bare)]) assert.ok(!existsSync(join(path, "projects", "dashboard")));
});

test("project dashboard ignores every file even if the first ignore installation is interrupted", { skip: process.platform === "win32" }, () => {
  for (const published of [false, true]) {
    const f = fixture();
    const preload = join(f.home, "kill-on-dashboard-directory.mjs");
    write(preload, `
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
const rename = fs.renameSync;
fs.renameSync = function (from, to) {
  if (!to.endsWith("/projects/dashboard")) return rename(from, to);
  if (${published}) rename(from, to);
  process.kill(process.pid, "SIGKILL");
};
syncBuiltinESMExports();
`);
    const killed = runPace(["backlog", "refresh"], { cwd: f.root, home: f.home,
      env: { ...f.configEnv, NODE_OPTIONS: `--import=${pathToFileURL(preload)}` } });
    assert.equal(killed.signal, "SIGKILL", killed.stderr);
    assert.equal(existsSync(f.cache), published);
    assert.equal(existsSync(join(f.cache, ".gitignore")), published);
    assert.ok(!existsSync(join(f.cache, "index.html")));
    assert.equal(f.git(f.root, "status", "--porcelain", "--untracked-files=all", "--", "projects/dashboard"), "");
    f.git(f.root, "add", "-A");
    assert.equal(f.git(f.root, "diff", "--cached", "--name-only", "--", "projects/dashboard"), "");
    const retry = f.pace(f.worktree, "backlog", "refresh");
    assert.equal(retry.status, 0, retry.stderr);
    assert.doesNotMatch(retry.stderr, /프로젝트 대시보드 갱신 실패/);
    assert.ok(existsSync(join(f.cache, "index.html")));
  }
});

test("project dashboard preserves unrelated ignore rules and Git-tracked lock files", () => {
  const f = fixture();
  const rule = join(f.cache, ".gitignore");
  write(rule, "*.tmp\n");
  const refresh = () => f.pace(f.worktree, "backlog", "refresh");
  const rejectedRule = refresh();
  assert.equal(rejectedRule.status, 0, rejectedRule.stderr);
  assert.match(rejectedRule.stderr, /무시 규칙을 확인할 수 없어 폴더를 보존/);
  assert.equal(readFileSync(rule, "utf8"), "*.tmp\n");
  assert.ok(!existsSync(join(f.cache, "index.html")));

  write(rule, "*\n");
  const lock = join(f.cache, ".write-lock");
  write(lock, "pace-project-dashboard 2147483647\n");
  f.git(f.root, "add", "-f", "--", "projects/dashboard/.write-lock");
  const rejectedLock = refresh();
  assert.equal(rejectedLock.status, 0, rejectedLock.stderr);
  assert.match(rejectedLock.stderr, /기존 Git 경로를 보존/);
  assert.equal(readFileSync(lock, "utf8"), "pace-project-dashboard 2147483647\n");
  assert.ok(!existsSync(join(f.cache, "index.html")));
});

test("project dashboard retains the published snapshot if events change between display and stats reads", () => {
  const f = fixture();
  assert.equal(f.pace(f.root, "backlog", "refresh").status, 0);
  const before = f.raw();
  const log = join(f.dir, "log.jsonl");
  const event = { p: "P002", t: "T01", ts: at(8), type: "gate", by: "cli", ok: false, msg: "check: contract", data: { check: 1 } };
  const preload = join(f.home, "add-gate.mjs");
  write(preload, `
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
const log = ${JSON.stringify(log)};
const { dev, ino } = fs.statSync(log);
const read = fs.readFileSync;
let written = false;
fs.readFileSync = function (file, ...args) {
  const data = read(file, ...args);
  if (!written && typeof file === "number") {
    const stat = fs.fstatSync(file);
    if (stat.dev === dev && stat.ino === ino) {
      written = true;
      fs.appendFileSync(log, ${JSON.stringify(JSON.stringify(event) + "\n")});
    }
  }
  return data;
};
syncBuiltinESMExports();
`);
  const refresh = runPace(["backlog", "refresh"], { cwd: f.root, home: f.home, env: { NODE_OPTIONS: `--import=${pathToFileURL(preload).href}` } });
  assert.equal(refresh.status, 0, refresh.stderr);
  assert.match(refresh.stderr, /프로젝트 대시보드 갱신 실패: 검증 중 입력이 바뀌었다/);
  assert.equal(f.raw(), before);
  assert.equal(f.pace(f.root, "backlog", "refresh").status, 0);
  const updated = f.snapshot().projects[1]!;
  assert.deepEqual(updated.metrics.gates.find((gate) => gate.task === "T01"), { task: "T01", passed: 1, total: 3 });
  assert.equal(updated.metrics.project.gateFailures, 2);
  assert.equal(updated.flow[0]!.timeline.markers.at(-1)?.at, at(8));
});

test("project dashboard CLI recovers a dead owner's lock after a killed publisher", { skip: process.platform === "win32" }, () => {
  const f = fixture();
  assert.equal(f.pace(f.root, "backlog", "refresh").status, 0);
  const before = f.snapshot().generated;
  const hook = join(f.home, "kill-publisher.mjs");
  write(hook, `
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
const rename = fs.renameSync;
fs.renameSync = function (from, to) {
  if (to.endsWith("/projects/dashboard/data.js")) process.kill(process.pid, "SIGKILL");
  return rename(from, to);
};
syncBuiltinESMExports();
`);
  const killed = runPace(["backlog", "refresh"], { cwd: f.worktree, home: f.home,
    env: { ...f.configEnv, NODE_OPTIONS: `--import=${pathToFileURL(hook)}` } });
  assert.equal(killed.signal, "SIGKILL", killed.stderr);
  assert.equal(f.snapshot().generated, before);
  const lock = join(f.cache, ".write-lock");
  assert.match(readFileSync(lock, "utf8"), /^pace-project-dashboard \d+\n$/);
  assert.equal(f.git(f.root, "status", "--porcelain", "--untracked-files=all", "--", "projects/dashboard"), "");
  const recovered = f.pace(f.root, "backlog", "refresh");
  assert.equal(recovered.status, 0, recovered.stderr);
  assert.doesNotMatch(recovered.stderr, /프로젝트 대시보드 갱신 실패/);
  assert.ok(f.snapshot().generated > before);
  assert.ok(!existsSync(lock));
  assert.ok(!existsSync(join(f.cache, ".recover-lock")));
  const opener = join(f.home, "bin", process.platform === "darwin" ? "open" : "xdg-open");
  mkdirSync(dirname(opener));
  writeFileSync(opener, '#!/bin/sh\nprintf "%s\\n" "$1" > "$HOME/opened"\n', { mode: 0o700 });
  const manual = f.pace(f.worktree, "backlog", "refresh", "--project-dashboard");
  assert.equal(manual.status, 0, manual.stderr);
  assert.equal(readFileSync(join(f.home, "opened"), "utf8").trim(), pathToFileURL(join(f.cache, "index.html")).href);
});

test("project dashboard rejects a special project file without delaying the triggering command", { skip: process.platform === "win32" }, () => {
  const f = fixture();
  const prime = f.pace(f.root, "backlog", "refresh");
  assert.equal(prime.status, 0, prime.stderr);
  const old = f.raw();
  const project = join(f.root, "projects", "P003_260101_예외");
  mkdirSync(project);
  assert.equal(spawnSync("mkfifo", [join(project, "PROJECT.md")]).status, 0);
  const result = f.pace(f.root, "backlog", "refresh");
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stderr, /프로젝트 대시보드 갱신 실패/);
  assert.equal(result.stdout, prime.stdout);
  assert.equal(f.raw(), old);
});

test("project dashboard suggestions follow valid gates, linked questions and open source decisions", () => {
  const f = fixture();
  const rel = "backlogs/BL260101_01_검증/BACKLOG.md";
  const source = join(f.root, rel);
  const staleSource = join(f.worktree, rel);
  const contract = readFileSync(f.contract, "utf8");
  write(f.contract, contract + `\n- 출처: [검증](../../${rel})\n`);
  const definitions = (answer: string) => `## 정의 질문\n\n| # | 갈림길 | 답 |\n|---|---|---|\n| 1 | 한 화면 \\| 두 화면 | ${answer} |\n| 2 | 이미 결정 | A |\n`;
  write(source, "## 미결\n\n| # | 질문 | 결정 주체 |\n|---|---|---|\n| Q1 | 화면 검토 | 허브 |\n\n해결 기록\n\n| # | 질문 | 결정 주체 |\n|---|---|---|\n| Q2 | 끝난 결정 | 허브 |\n\n" + definitions("—"));
  write(staleSource, readFileSync(source, "utf8"));
  f.event(8, "gate", { t: "T02", msg: "check: contract", ok: false, data: { check: 1 } });
  f.event(9, "gate", { t: "T01", msg: "check", ok: true, data: { check: 1 } });
  f.event(10, "gate", { t: "T02", msg: "check", ok: true });
  f.event(10, "gate", { t: "T02", by: "agent", msg: "check", ok: true, data: { check: 1 } });
  f.event(11, "question", { by: "agent", t: "T02", requestId: "old", msg: "오래된 질문" });
  f.event(12, "escalation", { by: "agent", requestId: "new", msg: "새 질문" });
  f.event(13, "question", { by: "agent", msg: "ID 없는 질문 내용" });
  const refresh = () => {
    const result = f.pace(f.root, "backlog", "refresh");
    assert.equal(result.status, 0, result.stderr);
    assert.doesNotMatch(result.stderr, /프로젝트 대시보드 갱신 실패/);
    return f.snapshot().projects[1]!.suggestions;
  };
  const initial = refresh();
  assert.deepEqual(initial.map(({ kind }) => kind), ["question", "question", "unlinked", "gate", "backlog", "backlog"]);
  assert.deepEqual(initial.slice(0, 2).map(({ title, evidence }) => [title, evidence.at]), [["오래된 질문", at(11)], ["새 질문", at(12)]]);
  assert.equal(initial[2]!.title, "연결 확인 안 됨");
  assert.equal(initial[3]!.task, "T02");
  assert.equal(initial[3]!.evidence.at, at(8));
  assert.deepEqual(initial.slice(4).map(({ detail }) => detail), ["화면 검토", "한 화면 | 두 화면"]);
  for (const suggestion of initial) {
    const file = fileURLToPath(suggestion.evidence.href);
    assert.equal(file, suggestion.kind === "backlog" ? source : join(f.dir, "log.jsonl"));
    const record = readFileSync(file, "utf8");
    assert.ok(record.replaceAll("\\|", "|").includes(suggestion.evidence.at ?? suggestion.detail!));
  }
  f.event(14, "answer", { by: "user", t: "T02", requestId: "old", msg: "확인" });
  f.event(15, "gate", { t: "T02", msg: "check", ok: true, data: { check: 1 } });
  write(source, "## 미결\n\n없음\n\n" + definitions("결정 완료"));
  assert.deepEqual(refresh().map(({ kind, title }) => [kind, title]), [["question", "새 질문"], ["unlinked", "연결 확인 안 됨"]]);
  assert.match(readFileSync(staleSource, "utf8"), /화면 검토/);
  write(f.contract, readFileSync(f.contract, "utf8").replace("상태: 진행", "상태: 병합 대기"));
  assert.deepEqual(refresh(), []);
});

test("project dashboard suggests gate and source decisions only while the project is open", () => {
  const root = tempDir(), project = "projects/P003_260101_게이트";
  write(join(root, "backlogs", "BL260101_02_출처", "BACKLOG.md"), "## 미결\n\n| # | 질문 | 결정 주체 |\n|---|---|---|\n| Q1 | 남은 결정 | 허브 |\n");
  const contract = "# P003\n- 출처: [출처](../../backlogs/BL260101_02_출처/BACKLOG.md)\n";
  const events = [{ p: "P003", ts: at(1), type: "gate", by: "cli", t: "T01", msg: "check: contract", ok: false, data: { check: 1, notices: 1, notice_contract: 1 } }] as Parameters<typeof collectDashboardSuggestions>[0]["events"];
  assert.ok(events.every(completeGateEvent));
  const suggest = (state: string) => collectDashboardSuggestions({
    root, project, contract, state, generated: at(2), events, pending: [], log: "file:///log.jsonl",
  }).map(({ kind }) => kind);
  assert.deepEqual(suggest("진행"), ["gate", "backlog"]);
  assert.deepEqual(suggest("병합 대기"), []);
  assert.deepEqual(suggest("완료"), []);
});
