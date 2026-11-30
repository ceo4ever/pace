import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { delimiter, dirname, join } from "node:path";
import { once } from "node:events";
import { setTimeout } from "node:timers/promises";
import { nativeCallId, parseAgentCall, type AgentCall } from "../src/project/agent-calls.ts";
import { createTeamMember } from "../src/team/store.ts";
import { runPace, sessionFreeEnv, spawnTestChild, PACE_BIN, tempDir } from "./helpers.ts";

const unknown = { value: null, source: "unknown" } as const;
const sourcePM = <T extends number | string>(value: T) => ({ value, source: "pm" } as const);
const isWindows = process.platform === "win32";
const POSIX = { skip: isWindows ? "POSIX 에이전트 실행 fixture" : false };

function fixture() {
  const cwd = tempDir("pace-call-repo-"), home = tempDir("pace-call-home-"), bin = tempDir("pace-call-bin-");
  const git = (...args: string[]) => {
    const result = spawnSync("git", ["-c", "user.name=fixture", "-c", "user.email=fixture@example.invalid", ...args], { cwd, encoding: "utf8", env: sessionFreeEnv() });
    assert.equal(result.status, 0, result.stderr);
  };
  git("init", "-q", "-b", "main");
  const path = (...parts: string[]) => join(cwd, ...parts);
  const project = path("projects", "P001_260101_fixture"), backlog = path("backlogs", "BL260101_01_fixture");
  const task = join(project, "tasks", "T01_fixture");
  mkdirSync(task, { recursive: true }); mkdirSync(backlog, { recursive: true });
  writeFileSync(join(project, "PROJECT.md"), "# P001 fixture\n\n- 상태: 진행\n\n## 태스크\n\n| T01 | fixture | 진행 | |\n");
  writeFileSync(join(task, "TASK.md"), "# T01 fixture\n\n- 상태: 진행\n");
  writeFileSync(join(backlog, "BACKLOG.md"), "# BL260101_01 fixture\n\n- 상태: 대기\n");
  const artifact = join(project, "fixture.md");
  writeFileSync(artifact, "synthetic artifact\n");
  // `--call-agent` applies a committed member (P018 T02), so the fixture carries the members its calls name.
  createTeamMember(cwd, "pace-reviewer", "reviewer");
  createTeamMember(cwd, "pace-backlog-planner", "maker");
  git("add", "--all"); git("commit", "-qm", "fixture");
  const file = join(project, "calls", "log.jsonl");
  const env = { PATH: [bin, dirname(process.execPath), sessionFreeEnv().PATH].join(delimiter) };
  const run = (args: string[], input?: string) => runPace(args, { cwd, home, env, input });
  const start = (args: string[]) => spawnTestChild(process.execPath, [PACE_BIN, ...args], {
    cwd, env: { ...sessionFreeEnv(), ...env, USERPROFILE: home, HOME: home, PACE_HOME: home }, stdio: "ignore",
  });
  const rows = (dir = project): AgentCall[] => readFileSync(join(dir, "calls", "log.jsonl"), "utf8").trimEnd().split("\n").map((s) => parseAgentCall(JSON.parse(s)));
  const cli = (name: string, text: string) => {
    const command = join(bin, name);
    writeFileSync(command, "#!/usr/bin/env node\n" + text);
    chmodSync(command, 0o755);
    return command;
  };
  return { cwd, project, backlog, task, artifact, file, bin, home, git, run, start, rows, cli };
}

function row(extra: Partial<AgentCall> = {}): AgentCall {
  return { version: 1, id: "b".repeat(32), at: "2026-01-01T00:00:00.000Z", task: "T01", agent: "pace-reviewer", engine: "claude", route: "native",
    status: "completed", reason: null, replacement_reason: null, model: { requested: unknown, actual: unknown }, effort: { requested: unknown, actual: unknown },
    duration_ms: unknown, tokens: { input: unknown, output: unknown, total: unknown }, ref: null, ...extra };
}

function callFile(f: ReturnType<typeof fixture>, value: unknown, target = ["P001", "T01"], name = "input.json") {
  const path = join(f.home, name);
  writeFileSync(path, JSON.stringify(value));
  return ["project", "log", ...target, "--type", "agent_call", "--call-file", path, "--json"];
}

test("T05: Codex hooks keep linked turns together and scope a new root from its own start", () => {
  const f = fixture();
  f.git("checkout", "-qb", "project/P001");
  const sessions = join(f.home, ".codex", "sessions");
  mkdirSync(sessions, { recursive: true });
  const path = (agent: string) => join(sessions, `${agent}.jsonl`);
  const hook = (input: object) => {
    const result = f.run(["agent", "call-hook", "--host", "codex"], JSON.stringify({ cwd: f.cwd, ...input }));
    assert.deepEqual([result.status, result.stdout, result.stderr], [0, "", ""]);
  };
  const parent = (event: string, session_id = "parent") => hook({ hook_event_name: event, session_id });
  const metadata = (id: string, parent_thread_id = "parent", agent_role = "pace-reviewer") => ({
    type: "session_meta", payload: { id, cwd: f.cwd, source: { subagent: { thread_spawn: { parent_thread_id, agent_role } } } },
  });
  const event = (ms: number, type: string, payload: object) => ({
    type: "event_msg", timestamp: new Date(Date.UTC(2026, 0, 1) + ms).toISOString(), payload: { type, ...payload },
  });
  const started = (turn_id: string, ms = 0, root_turn_id = turn_id, parent_turn_id: string | null = null) =>
    event(ms, "task_started", { turn_id, turn_attribution: { turn_id, root_turn_id, parent_turn_id } });
  const aborted = (turn_id: string, ms: number) => event(ms, "turn_aborted", { turn_id, reason: "interrupted" });
  const finished = (turn_id: string, ms: number, total_token_usage: object, duration_ms = 500) => [
    event(ms - 1, "token_count", { info: { total_token_usage } }),
    event(ms, "task_complete", { turn_id, duration_ms, last_agent_message: "PRIVATE_RESPONSE" }),
  ];
  const history = (agent: string, entries: object[]) => writeFileSync(path(agent), entries.map((entry) => JSON.stringify(entry)).join("\n") + "\n");
  const child = (agent: string, hook_event_name: string, turn_id: string, startPath: string | null = path(agent)) => hook({
    hook_event_name, session_id: agent, agent_id: agent, agent_type: "pace-reviewer", turn_id,
    transcript_path: hook_event_name === "SubagentStart" ? startPath : path("parent"),
    agent_transcript_path: path(agent), last_assistant_message: "PRIVATE_HOOK_PAYLOAD",
  });
  // The short child's start callback can precede creation of its rollout.
  child("short", "SubagentStart", "first");
  const late = [metadata("late"), started("first")];
  history("late", late);
  child("late", "SubagentStart", "first");
  const lateId = nativeCallId("codex", "parent", "late", "first");
  assert.deepEqual(f.rows().map(({ id, status, task }) => ({ id, status, task })), [{ id: lateId, status: "unknown", task: "T01" }]);
  const usage = { input_tokens: 15, output_tokens: 5, total_tokens: 20 };
  history("short", [metadata("short"), started("first"), ...finished("first", 500, usage)]);
  history("other", [metadata("other", "independent"), started("first"), ...finished("first", 500, usage)]);
  history("unbound", [metadata("unbound"), started("first"), ...finished("first", 500, usage)]);
  parent("Stop", "independent");
  assert.equal(f.rows().length, 1);
  parent("Stop");
  assert.equal(f.rows().length, 2);
  const short = f.rows().find(({ id }) => id === nativeCallId("codex", "parent", "short", "first"));
  assert.deepEqual([short?.status, short?.task, short?.tokens.total.value], ["completed", "T01", 20]);

  // Codex 0.171 rollout: the first turn aborts after 4 ms. The linked turn starts 28 ms later.
  const resumed = [...late, aborted("first", 4), started("second", 32, "first", "first")];
  history("late", resumed);
  child("late", "SubagentStop", "second");
  const resumedId = nativeCallId("codex", "parent", "late", "second");
  const outcome = (id: string | null) => {
    const row = f.rows().find((entry) => entry.id === id);
    return [row?.task, row?.status, row?.duration_ms.value, row?.tokens.total.value];
  };
  assert.deepEqual(outcome(lateId), ["T01", "interrupted", 4, null]);
  assert.deepEqual(outcome(resumedId), ["T01", "unknown", null, null]);

  // If the startup hook first runs on the resumed turn, its scope also reaches the interrupted ancestor.
  history("active", [metadata("active"), ...resumed.slice(1)]);
  child("active", "SubagentStart", "second", null);
  assert.deepEqual(outcome(nativeCallId("codex", "parent", "active", "first")), ["T01", "interrupted", 4, null]);
  assert.deepEqual(outcome(nativeCallId("codex", "parent", "active", "second")), ["T01", "unknown", null, null]);

  // Completion may be flushed only after the child stop hook and the task status change.
  const projectFile = join(f.project, "PROJECT.md");
  const secondTask = join(f.project, "tasks", "T02_parallel");
  mkdirSync(secondTask);
  writeFileSync(join(secondTask, "TASK.md"), "# T02 parallel\n");
  writeFileSync(projectFile, readFileSync(projectFile, "utf8").replace("| 진행 |", "| 완료 |") + "| T02 | parallel | 진행 | |\n");
  child("late", "SubagentStart", "second");
  const firstRoots = [...resumed, ...finished("second", 23074, usage, 23042),
    started("different-root", 24000, "different-root", "second"),
    ...finished("different-root", 24500, { input_tokens: 22, output_tokens: 8, total_tokens: 30 })];
  history("late", firstRoots);
  child("late", "SubagentStart", "different-root");
  history("late", [...firstRoots,
    started("missing-parent", 25000, "first", "unseen"),
    ...finished("missing-parent", 25500, { input_tokens: 26, output_tokens: 9, total_tokens: 35 }),
    started("no-start-hook", 26000, "no-start-hook", "different-root"),
    ...finished("no-start-hook", 26500, { input_tokens: 30, output_tokens: 10, total_tokens: 40 })]);
  parent("SessionEnd");
  const ledger = readFileSync(f.file, "utf8");
  parent("Stop");
  assert.equal(readFileSync(f.file, "utf8"), ledger);
  assert.deepEqual(outcome(lateId), ["T01", "interrupted", 4, null]);
  assert.deepEqual(outcome(resumedId), ["T01", "completed", 23042, 20]);
  assert.deepEqual(outcome(nativeCallId("codex", "parent", "late", "different-root")), ["T02", "completed", 500, 10]);
  assert.deepEqual(outcome(nativeCallId("codex", "parent", "late", "missing-parent")), [null, "completed", 500, 5]);
  assert.deepEqual(outcome(nativeCallId("codex", "parent", "late", "no-start-hook")), [null, "completed", 500, 5]);
  assert.equal(f.rows().length, 8);
  assert.doesNotMatch(ledger, /PRIVATE_|transcript_path|root_turn_id|parent_turn_id/);
});

test("T05: PM 측정은 신고값이며 기존 native 측정은 보존한다", () => {
  const f = fixture();
  const host = { value: 8, source: "host" } as const;
  const tool = { value: 0, source: "tool" } as const;
  const legacy = row({ duration_ms: host, tokens: { input: tool, output: unknown, total: unknown } });
  mkdirSync(dirname(f.file));
  writeFileSync(f.file, JSON.stringify(legacy) + "\n");
  const replay = f.run(callFile(f, { ...legacy, tokens: { ...legacy.tokens, output: tool } }));
  assert.equal(replay.status, 0, replay.stderr);
  assert.deepEqual(f.rows(), [{ ...legacy, tokens: { ...legacy.tokens, output: sourcePM(0) } }]);

  const input = { ...legacy, id: "f".repeat(32), model: { requested: unknown, actual: { value: "reported-model", source: "host" } } };
  const newRow = f.run(callFile(f, input));
  assert.equal(newRow.status, 0, newRow.stderr);
  assert.deepEqual(f.rows()[1], {
    ...input, duration_ms: sourcePM(8), tokens: { ...input.tokens, input: sourcePM(0) },
    model: { ...input.model, actual: sourcePM("reported-model") },
  });
});

test("T05: merge CLI 안내는 실행자를 표시하고 잘못 명시한 값은 거부한다", () => {
  const f = fixture();
  const help = f.run(["--help"]);
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /pace project merge <P###> \[--yes --by coordinator\|user\]/);
  for (const actor of ["hub", "owner", ""]) {
    const result = f.run(["project", "merge", "P001", "--yes", `--by=${actor}`]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /project merge --by는 coordinator 또는 user다/);
  }
  assert.equal(existsSync(join(f.project, "log.jsonl")), false);
});

test("T03 S-1: PM 보강·역순·병렬 입력과 백로그 귀속", async () => {
  const f = fixture();
  const minimal = row(), rich = row({ duration_ms: sourcePM(0), ref: "fixture.md" });
  for (const [id, order] of [[minimal.id, [minimal, rich]], ["c".repeat(32), [rich, minimal]]] as const) {
    for (const value of order) {
      const r = f.run(callFile(f, { ...value, id }));
      assert.equal(r.status, 0, r.stderr);
      assert.equal(JSON.parse(r.stdout).id, id);
    }
  }
  const old = f.rows();
  assert.equal(old.length, 2);
  assert.deepEqual(old[0], { ...old[1], id: minimal.id });
  assert.deepEqual(old[0]?.duration_ms, sourcePM(0));
  assert.equal(old[0]?.ref, "fixture.md");
  const newId = "d".repeat(32);
  const children = [
    f.start(callFile(f, { ...minimal, id: newId }, undefined, "one.json")),
    f.start(callFile(f, { ...rich, id: newId }, undefined, "two.json")),
    f.start(callFile(f, { ...minimal, id: "e".repeat(32) }, undefined, "three.json")),
  ];
  assert.deepEqual(await Promise.all(children.map(async (child) => (await once(child, "exit"))[0])), [0, 0, 0]);
  assert.equal(f.rows().length, 4);
  assert.equal(f.rows().find(({ id }) => id === newId)?.duration_ms.value, 0);
  const previousOwner = spawnSync(process.execPath, ["-e", ""], { encoding: "utf8" });
  assert.equal(previousOwner.status, 0);
  const abandoned = join(dirname(f.file), ".write.local.json");
  writeFileSync(abandoned, `pace-agent-calls-v1 ${previousOwner.pid}\n`);
  assert.equal(f.run(callFile(f, minimal)).status, 0);
  assert.equal(existsSync(abandoned), false);
  const backlog = f.run(callFile(f, row({ id: "f".repeat(32), task: null }), ["BL260101_01"]));
  assert.equal(backlog.status, 0, backlog.stderr);
  assert.equal(f.rows(f.backlog).length, 1);
  assert.equal(existsSync(join(f.project, "log.jsonl")), false);
});

test("T03 S-2: 잘못된 입력·충돌·손상 뒤 안전한 재시도", POSIX, () => {
  const f = fixture();
  assert.equal(f.run(callFile(f, row({ duration_ms: sourcePM(11) }))).status, 0);
  const before = readFileSync(f.file, "utf8");
  for (const invalid of [
    { ...row(), prompt: "synthetic text" }, { ...row(), response: "synthetic text" }, { ...row(), extra: 1 }, row({ duration_ms: sourcePM(-1) }),
    row({ model: { requested: sourcePM("sk-" + "x".repeat(50)), actual: unknown } }),
    row({ ref: "../outside" }), row({ ref: f.artifact }), row({ ref: ".git/config" }), row({ duration_ms: sourcePM(8) }),
    row({ at: "2025-01-01T00:00:00.000Z" }),
  ]) {
    assert.notEqual(f.run(callFile(f, invalid)).status, 0);
    assert.equal(readFileSync(f.file, "utf8"), before);
  }
  const duplicate = callFile(f, row());
  writeFileSync(duplicate[7]!, before.replace('"version":1', '"version":1,"version":1'));
  assert.notEqual(f.run(duplicate).status, 0);
  const outer = join(f.home, "outer");
  writeFileSync(outer, "outside");
  renameSync(f.file, f.file + ".backup");
  symlinkSync(outer, f.file);
  assert.notEqual(f.run(callFile(f, row())).status, 0);
  assert.equal(readFileSync(outer, "utf8"), "outside");
  unlinkSync(f.file);
  renameSync(f.file + ".backup", f.file);
  assert.equal(f.run(callFile(f, row())).status, 0);
  writeFileSync(f.file, before.slice(0, -1));
  assert.notEqual(f.run(callFile(f, row())).status, 0);
  const stats = f.run(["project", "stats", "P001", "--json"]);
  assert.equal(stats.status, 0, stats.stderr);
  assert.equal(JSON.parse(stats.stdout).agentCalls.state, "unreadable");
});

test("호출 로그의 옛 review_claim은 읽고 보존하며 추가하거나 교체할 수 없다", () => {
  const f = fixture();
  const claim = "a".repeat(64);
  const previous = row({ review_claim: claim });
  mkdirSync(dirname(f.file), { recursive: true });
  writeFileSync(f.file, JSON.stringify(previous) + "\n");
  assert.deepEqual(f.rows(), [previous]);

  const repeated = f.run(callFile(f, previous));
  assert.equal(repeated.status, 0, repeated.stderr);
  const enriched = f.run(callFile(f, row({ duration_ms: sourcePM(11) })));
  assert.equal(enriched.status, 0, enriched.stderr);
  assert.deepEqual(f.rows(), [{ ...previous, duration_ms: sourcePM(11) }]);

  const before = readFileSync(f.file, "utf8");
  for (const invalid of [row({ review_claim: "c".repeat(64) }), row({ id: "d".repeat(32), review_claim: claim })]) {
    const result = f.run(callFile(f, invalid));
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /기존 외부 검토 예약은 보존만 할 수 있다/);
    assert.equal(readFileSync(f.file, "utf8"), before);
  }
});

const claudeOK = (text = "synthetic assistant text") => `
require("fs").readFileSync(0);
console.log(JSON.stringify({type:"result", result:${JSON.stringify(text)}, modelUsage:{"claude-fixture":{}}, usage:{input_tokens:0,output_tokens:23}, is_error:false}));
`;
function codexOK(text = "pass") {
  const stderr = `OpenAI Codex\n--------\nmodel: gpt-6-fixture\nprovider: openai\nsandbox: read-only\nreasoning effort: medium\n--------\nuser\nfixture\n\ncodex\n${text}\ntokens used\n18\n`;
  return `require("fs").readFileSync(0);process.stdout.write(${JSON.stringify(text + "\n")});process.stderr.write(${JSON.stringify(stderr)});`;
}

test("T03 S-3: p·ACP·chain 정상 진입, 건너뜀·쓰기 스냅샷과 구분", POSIX, () => {
  const f = fixture();
  f.cli("claude", claudeOK());
  f.cli("codex", codexOK());
  const acp = new URL("./fake-acp-agent.mjs", import.meta.url).href;
  f.cli("claude-agent-acp", `process.argv = [process.argv[0], process.argv[1], 'ok', '', '', '0.81.1']; import(${JSON.stringify(acp)});`);
  const p = f.run(["agent", "run", "--agent", "claude", "--mode", "p", "--call-scope", "P001", "--call-task", "T01", "--call-agent", "pace-reviewer",
    "--model", "claude-request", "--effort", "high"], "synthetic user input");
  assert.equal(p.status, 0, p.stderr);
  assert.deepEqual(f.rows()[0]?.model, { requested: { value: "claude-request", source: "requested" }, actual: { value: "claude-fixture", source: "host" } });
  assert.deepEqual(f.rows()[0]?.effort.actual, unknown);
  assert.deepEqual(f.rows()[0]?.tokens.input, { value: 0, source: "tool" });
  const direct = f.rows()[0]!;
  assert.equal(f.run(callFile(f, direct)).status, 0);
  assert.deepEqual(f.rows(), [direct]);
  assert.doesNotMatch(readFileSync(f.file, "utf8"), /synthetic assistant|synthetic user/);
  f.git("switch", "-qc", "project/P001");
  const a = f.run(["agent", "run", "--agent", "claude", "--mode", "acp", "--model", "other-model"], "fixture");
  assert.equal(a.status, 0, a.stderr);
  assert.equal(f.rows()[1]?.route, "acp");
  assert.equal(f.rows()[1]?.task, "T01");
  assert.deepEqual(f.rows()[1]?.model, { requested: { value: "other-model", source: "requested" }, actual: unknown });
  const denied = f.run(["agent", "run", "--agent", "codex", "--mode", "p", "--resume", "not-saved"], "fixture");
  assert.notEqual(denied.status, 0);
  assert.equal(f.rows().length, 2);
  f.git("switch", "-q", "main");
  const unscoped = f.run(["agent", "run", "--agent", "claude", "--mode", "p", "--call-agent", "pace-reviewer"], "fixture");
  assert.notEqual(unscoped.status, 0);
  assert.equal(f.rows().length, 2);
  f.git("switch", "-q", "project/P001");
  f.cli("claude", 'require("fs").readFileSync(0);process.stderr.write("Claude AI usage limit reached|4102444800");process.exitCode=1;');
  f.cli("codex", `const rows = require("fs").readFileSync(${JSON.stringify(f.file)}, "utf8").trimEnd().split("\\n").map(JSON.parse);
if (rows.at(-1).replacement_reason !== "rate_limited") process.exit(9);
${codexOK()}`);
  const chain = join(f.home, "chain.json");
  writeFileSync(chain, JSON.stringify({ chains: { sample: { steps: [{ agent: "codex", mode: "acp" }, { agent: "claude", mode: "p" }, { agent: "codex", mode: "p", effort: "high" }] } } }));
  const c = f.run(["agent", "run", "--chain", "sample", "--chain-file", chain], "fixture");
  assert.equal(c.status, 0, c.stderr || c.stdout);
  assert.deepEqual(JSON.parse(c.stdout).attempts.map((step: { outcome: string }) => step.outcome), ["skipped", "fallback", "success"]);
  assert.deepEqual(f.rows().slice(2).map(({ engine, status, route, replacement_reason }) => [engine, status, route, replacement_reason]),
    [["claude", "failed", "chain", "rate_limited"], ["codex", "completed", "chain", null]]);
  assert.deepEqual(f.rows()[3]?.effort, { requested: { value: "high", source: "requested" }, actual: { value: "medium", source: "host" } });
});

test("T03 S-4·S-5: verify 대체 2행, 참조·측정 일치, 기존 집계와 독립", POSIX, () => {
  const f = fixture();
  f.cli("claude", 'require("fs").readFileSync(0); console.log("synthetic invalid stream");');
  f.cli("codex", codexOK());
  const args = ["agent", "verify", "--target", f.artifact, "--author-agent", "codex", "--purpose", "synthetic fixture", "--allow-same-provider", "--call-agent", "pace-reviewer"];
  const result = f.run(args);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const output = JSON.parse(result.stdout), calls = f.rows();
  assert.equal(output.cross, false);
  assert.equal(calls.length, 2);
  assert.equal(calls[0]?.status, "failed");
  assert.equal(calls[0]?.replacement_reason, "protocol_error");
  assert.equal(calls[0]?.ref, null);
  const record = calls[1]!;
  assert.equal(record.id, output.agent_call_id);
  assert.equal(record.ref, output.review.record);
  const ledger = readFileSync(join(f.project, "REVIEW-LOG.jsonl"), "utf8").trimEnd().split("\n").map((s) => JSON.parse(s)).find((r) => r.type === "review");
  assert.equal(record.duration_ms.value, ledger.duration_ms);
  assert.equal(record.tokens.input.value, ledger.usage.input_tokens);
  assert.equal(record.tokens.total.value, ledger.usage.output_tokens);
  assert.deepEqual(record.tokens.output, unknown);
  const stats = () => {
    const r = f.run(["project", "stats", "P001", "--json"]);
    assert.equal(r.status, 0, r.stderr);
    return JSON.parse(r.stdout);
  };
  let withCalls = stats();
  assert.equal(withCalls.team, undefined);
  assert.equal(withCalls.agentCalls.attempts, 2);
  assert.deepEqual(withCalls.agentCalls.groups[1].totalTokens, { known: 18, unknown: 0 });
  assert.deepEqual(withCalls.agentCalls.groups[1].outputTokens, { known: null, unknown: 1 });
  const projectPath = join(f.project, "PROJECT.md");
  const original = readFileSync(projectPath, "utf8");
  writeFileSync(projectPath, original.replace("- 상태: 진행", "- 상태: 진행\n- 팀 측정: v1"));
  writeFileSync(join(f.project, "TEAM-MEASUREMENT.json"), JSON.stringify({ version: 1, period: {
    start: null, end: new Date().toISOString(), unit: "representative-task", closed: false,
  } }));
  withCalls = stats();
  assert.ok(withCalls.team);
  renameSync(f.file, f.file + ".saved");
  const without = stats();
  assert.equal(without.agentCalls, undefined);
  assert.deepEqual(without.eventCounts, withCalls.eventCounts);
  assert.deepEqual(without.reviewLedger, withCalls.reviewLedger);
  without.team.snapshot.observed_at = withCalls.team.snapshot.observed_at;
  // P018 T02: a completed call that loaded the member definition is participation; everything else stays independent.
  const candidates = (team: { unusedRoleCandidates: { role: string }[] }) => team.unusedRoleCandidates.map(({ role }) => role);
  assert.deepEqual(candidates(withCalls.team), ["pace-backlog-planner"]);
  assert.deepEqual(candidates(without.team), ["pace-backlog-planner", "pace-reviewer"]);
  // The remaining candidate keeps its full entry (coverage, reason), not just its name.
  assert.deepEqual(withCalls.team.unusedRoleCandidates, without.team.unusedRoleCandidates.filter(({ role }: { role: string }) => role !== "pace-reviewer"));
  without.team.unusedRoleCandidates = withCalls.team.unusedRoleCandidates;
  assert.deepEqual(without.team, withCalls.team);
  renameSync(f.file + ".saved", f.file);
});

test("T03 S-4: 호출 원장 오류는 검토 원장·결과를 막지 않는다", POSIX, () => {
  const f = fixture();
  f.cli("codex", codexOK());
  mkdirSync(dirname(f.file));
  writeFileSync(f.file, "incomplete");
  const r = f.run(["agent", "verify", "--target", f.artifact, "--author-agent", "claude", "--purpose", "synthetic fixture"]);
  assert.equal(r.status, 0, r.stdout);
  assert.match(r.stderr, /에이전트 호출 기록에 실패/);
  assert.equal(JSON.parse(r.stdout).review.verdict, "pass");
  assert.equal(JSON.parse(r.stdout).agent_call_id, undefined);
  assert.equal(readFileSync(f.file, "utf8"), "incomplete");
  assert.match(readFileSync(join(f.project, "REVIEW-LOG.jsonl"), "utf8"), /"verdict":"pass"/);
  const clobber = f.run(["agent", "verify", "--target", f.artifact, "--author-agent", "claude", "--purpose", "synthetic fixture", "--out", f.file]);
  assert.equal(clobber.status, 2);
  assert.match(clobber.stdout, /호출 원장 폴더/);
  assert.equal(readFileSync(f.file, "utf8"), "incomplete");
  const other = join(f.cwd, "projects", "P002_260101_other");
  mkdirSync(join(other, "calls"), { recursive: true });
  const otherLog = join(other, "calls", "log.jsonl"), otherBefore = JSON.stringify(row({ task: null })) + "\n";
  writeFileSync(otherLog, otherBefore);
  const cross = f.run(["agent", "verify", "--target", f.artifact, "--author-agent", "claude", "--purpose", "synthetic fixture", "--out", otherLog]);
  assert.equal(cross.status, 2);
  assert.match(cross.stdout, /호출 원장 폴더/);
  assert.equal(readFileSync(otherLog, "utf8"), otherBefore);
});

test("T03 S-3: 실제 p 시간 제한과 중단은 시간만 알려진 각각의 행", POSIX, async () => {
  const f = fixture();
  const marker = join(f.home, "ready");
  f.cli("claude", `require("fs").writeFileSync(${JSON.stringify(marker)}, "ready"); setInterval(() => {}, 100);`);
  const args = ["agent", "run", "--agent", "claude", "--mode", "p", "--call-scope", "P001", "--call-task", "T01", "--prompt-file", f.artifact];
  const limited = f.run([...args, "--timeout-ms", "800"]);
  assert.equal(limited.status, 6, limited.stderr);
  assert.equal(f.rows()[0]?.reason, "timeout");
  if (existsSync(marker)) unlinkSync(marker);
  const child = f.start(args), exited = once(child, "exit");
  for (let wait = 0; !existsSync(marker) && wait < 200; wait++) await setTimeout(20);
  assert.ok(existsSync(marker), "실행기가 시작된 뒤에만 중단");
  child.kill("SIGTERM");
  assert.equal((await exited)[0], 15);
  assert.deepEqual(f.rows().map(({ status, reason }) => [status, reason]), [["interrupted", "timeout"], ["interrupted", "cancelled"]]);
  assert.ok(f.rows().every(({ duration_ms, tokens }) => duration_ms.value !== null && tokens.input.value === null && tokens.output.value === null));
});

test("T03 S-4: 백로그 검토는 다섯 번 호출해도 모두 판정과 호출을 기록한다", POSIX, () => {
  const f = fixture();
  const target = join(f.backlog, "BR01_fixture.md");
  const assessment = {
    version: 2,
    findings: [],
    criteria: [{ id: "C-1", state: "present", observation: "BR01_fixture.md 완료 기준에 승인된 범위가 적혀 있다." }],
  };
  f.cli("claude", claudeOK(["synthetic evidence", "```pace-review", JSON.stringify(assessment), "```", "pass"].join("\n")));
  const verify = ["agent", "verify", "--target", target, "--author-agent", "codex", "--purpose", "synthetic fixture", "--call-agent", "pace-backlog-planner"];
  const observed: AgentCall[] = [];
  for (let attempt = 1; attempt <= 5; attempt++) {
    writeFileSync(target, `# BR01 fixture attempt ${attempt}\n\n- 상태: 대기\n\n## 완료 기준\n\n- 승인된 범위를 기록한다.\n`);
    const review = f.run(verify);
    assert.equal(review.status, 0, review.stderr || review.stdout);
    const result = JSON.parse(review.stdout);
    assert.equal(result.review.verdict, "pass");
    assert.equal(result.warning, undefined);
    assert.equal(result.followup, undefined);
    const entries = f.rows(f.backlog);
    assert.equal(entries.length, attempt);
    assert.deepEqual(entries.slice(0, -1), observed);
    const call = entries.at(-1)!;
    assert.equal(call.agent, "pace-backlog-planner");
    assert.equal(call.task, null);
    assert.equal(call.status, "completed");
    assert.equal(call.id, result.agent_call_id);
    assert.equal(call.ref, result.review.record);
    assert.match(call.ref ?? "", /^review-records\/R\d+\.json$/);
    observed.push(call);
  }
  const ledger = readFileSync(join(f.backlog, "REVIEW-LOG.jsonl"), "utf8").trimEnd().split("\n").map((line) => JSON.parse(line));
  assert.deepEqual(ledger.filter((entry) => entry.type === "review").map((entry) => entry.verdict), Array(5).fill("pass"));
  assert.equal(ledger.filter((entry) => entry.type === "call").length, 5);
  assert.equal(existsSync(join(f.backlog, "REVIEW-FOLLOWUPS.jsonl")), false);
  assert.equal(existsSync(join(f.backlog, "REVIEW-ESCALATION-backlog.json")), false);
  assert.equal(new Set(observed.map(({ id }) => id)).size, observed.length);
  assert.equal(existsSync(f.file), false);
});

test("T03 S-3: 실행이 끝났으면 선택 raw 보관 오류에도 관측 행을 보존한다", POSIX, () => {
  const f = fixture();
  f.cli("claude", claudeOK());
  const acp = new URL("./fake-acp-agent.mjs", import.meta.url).href;
  f.cli("claude-agent-acp", `process.argv = [process.argv[0], process.argv[1], 'ok', '', '', '0.81.1']; import(${JSON.stringify(acp)});`);
  for (const mode of ["p", "acp"]) {
    const r = f.run(["agent", "run", "--agent", "claude", "--mode", mode, "--call-scope", "P001", "--raw-dir", f.artifact], "fixture");
    assert.notEqual(r.status, 0);
  }
  assert.deepEqual(f.rows().map(({ route, status }) => [route, status]), [["p", "completed"], ["acp", "completed"]]);
  assert.ok(f.rows().every(({ duration_ms, tokens }) => duration_ms.value !== null && tokens.output.value !== null));
});

test("T03 S-4·S-5: main에서 실행한 검토도 소유 worktree stats에서 한 번 보인다", POSIX, () => {
  const f = fixture();
  f.cli("claude", claudeOK());
  f.cli("codex", codexOK());
  const tree = join(f.home, "linked");
  f.git("worktree", "add", "-qb", "project/P001", tree);
  const listed = f.run(["agent", "run", "--agent", "claude", "--mode", "p", "--cwd", f.project], "fixture");
  assert.equal(listed.status, 0, listed.stderr);
  assert.equal(existsSync(f.file), false, "main의 경로 지정 실행은 실제 소유 worktree에 기록");
  const linked = join(tree, "projects", "P001_260101_fixture");
  assert.equal(f.rows(linked).length, 1);
  const verification = f.run(["agent", "verify", "--target", f.artifact, "--author-agent", "claude", "--purpose", "synthetic fixture"]);
  assert.equal(verification.status, 0, verification.stderr);
  assert.equal(f.rows()[0]?.ref, JSON.parse(verification.stdout).review.record);
  // Common history contains the same attempt in both checkouts until one is ahead.
  const mirrored = [f.rows()[0], f.rows(linked)[0]].map((value) => JSON.stringify(value)).join("\n") + "\n";
  writeFileSync(f.file, mirrored);
  const stats = f.run(["project", "stats", "P001", "--json"]);
  assert.equal(stats.status, 0, stats.stderr);
  assert.equal(JSON.parse(stats.stdout).agentCalls.attempts, 2);
});

test("T07 S-1~S-3: 훅과 수동 관측은 서로 다른 순서에도 같은 자식 한 행으로 수렴한다", () => {
  const f = fixture();
  assert.equal(f.run(["team", "new", "pace-troubleshooter", "--role", "reviewer"]).status, 0);
  assert.equal(f.run(["worker", "set", "claude", "tier.high.model", "claude-fixture-request"]).status, 0);
  assert.equal(f.run(["worker", "set", "claude", "tier.high.effort", "low"]).status, 0);
  assert.equal(f.run(["team", "sync"]).status, 0);
  const hook = (payload: object) => f.run(["agent", "call-hook", "--host", "claude"], JSON.stringify(payload));
  const session = "synthetic-session-raw";
  const turn = "synthetic-first-turn";
  const given = (agent: string, event: string, cwd = f.task) => ({
    cwd, hook_event_name: event, agent_id: agent, session_id: session, agent_type: "pace-troubleshooter", prompt_id: turn,
    prompt: "synthetic-private-parent-prompt", transcript_path: "synthetic-private-transcript-path",
  });
  const result = (agent: string) => ({
    ...given(agent, "PostToolUse"), tool_name: "Agent", effort: { level: "medium" },
    tool_input: { description: "synthetic-private-description", prompt: "synthetic-private-tool-prompt" },
    tool_response: { agentId: agent, agentType: "pace-troubleshooter", status: "completed", resolvedModel: "claude-fixture-result",
      totalTokens: 20, totalDurationMs: 8, usage: { input_tokens: 0, output_tokens: 7 }, content: "synthetic-private-result" },
  });
  const rawId = "synthetic-child-raw";
  const idArgs = ["agent", "call-id", "--host", "claude"];
  const key = (agent_id: string, prompt_id = turn) => f.run(idArgs, JSON.stringify({ session_id: session, agent_id, prompt_id })).stdout.trim();
  assert.equal(hook(given(rawId, "SubagentStart", f.cwd)).status, 0);
  assert.equal(existsSync(f.file), false, "일반 Git 루트는 프로젝트 범위로 추정하지 않음");
  assert.equal(hook(given(rawId, "SubagentStart", f.bin)).status, 0);
  assert.equal(existsSync(f.file), false, "Git 저장소 밖은 무기록");
  assert.equal(hook({ ...given(rawId, "SubagentStart"), agent_type: "unregistered" }).status, 0);
  assert.equal(existsSync(f.file), false, "등록 범위 밖 역할은 무기록");
  assert.equal(hook(given("synthetic-backlog-child", "SubagentStart", f.backlog)).status, 0);
  assert.equal(f.rows(f.backlog)[0]?.task, null);
  assert.match(key(rawId), /^[a-f0-9]{64}$/);

  const first = row({ id: key(rawId), agent: "pace-troubleshooter", status: "unknown", duration_ms: sourcePM(1),
    model: { requested: unknown, actual: sourcePM("pm-estimate") } });
  assert.equal(f.run(callFile(f, first)).status, 0);
  const second = "synthetic-child-other";
  for (const payload of [{ ...result(rawId), cwd: f.backlog }, result(second), given(rawId, "SubagentStart"),
    { ...given(second, "SubagentStop"), effort: { level: "low" } }, given(second, "SubagentStart"),
    { ...given(rawId, "SubagentStop"), effort: { level: "low" } }, result(rawId)]) {
    const invoked = hook(payload);
    assert.equal(invoked.status, 0, invoked.stderr);
    assert.equal(invoked.stdout + invoked.stderr, "");
  }
  const calls = f.rows();
  assert.equal(calls.length, 2);
  assert.equal(f.rows(f.backlog).length, 1, "다른 범위의 훅도 처음 고른 위치만 사용");
  assert.deepEqual(calls.map((call) => call.id), [key(rawId), key(second)]);
  assert.equal(calls[0]?.at, first.at);
  assert.ok(calls.every((call) => call.status === "completed" && call.model.requested.value === "claude-fixture-request" &&
    call.model.actual.value === "claude-fixture-result" && call.effort.actual.value === "low" && call.tokens.input.value === 0 &&
    call.tokens.total.value === 20 && call.duration_ms.value === 8));
  assert.equal(f.run(callFile(f, calls[1]!)).status, 0, "자동에서 수동 순서");
  assert.deepEqual(f.rows(), calls);
  const interrupted = "synthetic-child-interrupted";
  assert.equal(hook(given(interrupted, "SubagentStart")).status, 0);
  const started = f.rows()[2]!;
  assert.equal(started.status, "unknown", "종료 증거 없음");
  assert.equal(f.run(callFile(f, { ...started, status: "interrupted", reason: "cancelled" })).status, 0);
  assert.equal(f.rows()[2]?.status, "interrupted");
  assert.equal(f.rows()[2]?.duration_ms.value, null);
  assert.match(f.rows()[2]!.id, /^[a-f0-9]{64}$/);
  assert.doesNotMatch(readFileSync(f.file, "utf8"), /synthetic-private|synthetic-session-raw|synthetic-child/);
  const stats = f.run(["project", "stats", "P001", "--json"]);
  assert.equal(JSON.parse(stats.stdout).team, undefined);
  const forged = hook({ ...given(rawId, "PostToolUse"), tool_name: "Bash", tool_response: result(rawId).tool_response });
  assert.equal(forged.status, 0);
  assert.equal(f.rows().length, 3);
  const resumed = "synthetic-later-turn";
  assert.equal(hook({ ...given(rawId, "SubagentStart"), prompt_id: resumed }).status, 0);
  assert.equal(hook({ ...result(rawId), prompt_id: resumed }).status, 0);
  assert.equal(f.rows().length, 4, "같은 자식의 다른 턴은 별도 시도");
  assert.equal(f.rows()[3]?.id, key(rawId, resumed));
});

test("T07 S-1: 훅은 잘린 입력·잠금·쓰기 오류에서도 정상 종료하고 원문을 내지 않는다", () => {
  const f = fixture();
  assert.equal(f.run(["team", "new", "pace-troubleshooter", "--role", "reviewer"]).status, 0);
  const cmd = ["agent", "call-hook", "--host", "claude"];
  const payload = JSON.stringify({ cwd: f.task, hook_event_name: "SubagentStart", agent_id: "sample-agent", session_id: "sample-session",
    agent_type: "pace-troubleshooter", transcript_path: "private-fixture-path" });
  for (const invalid of ["{truncated", "x".repeat(1024 * 1024 + 1)]) {
    const r = f.run(cmd, invalid);
    assert.equal(r.status, 0);
    assert.equal(r.stdout + r.stderr, "");
    assert.equal(existsSync(f.file), false);
  }
  mkdirSync(f.file, { recursive: true });
  const error = f.run(cmd, payload);
  assert.equal(error.status, 0);
  assert.equal(error.stdout + error.stderr, "");
  renameSync(f.file, join(f.home, "broken-file"));
  const lock = join(dirname(f.file), ".write.local.json");
  writeFileSync(lock, `pace-agent-calls-v1 ${process.pid}\n`);
  const start = performance.now(), busy = f.run(cmd, payload);
  assert.equal(busy.status, 0);
  assert.equal(busy.stdout + busy.stderr, "");
  assert.ok(performance.now() - start < 9000);
  assert.equal(existsSync(f.file), false);
  unlinkSync(lock);
  assert.equal(f.run(cmd, payload).status, 0);
  assert.equal(f.rows().length, 1);
});
