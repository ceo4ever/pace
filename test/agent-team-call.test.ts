import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, writeFileSync } from "node:fs";
import { delimiter, dirname, join } from "node:path";
import { readLedger } from "../src/agent/review-log.ts";
import { reviewScope } from "../src/agent/review-scope.ts";
import { reviewCriteria } from "../src/agent/review-criteria.ts";
import { buildVerifyPrompt } from "../src/agent/verify.ts";
import { parseAgentCall, type AgentCall } from "../src/project/agent-calls.ts";
import { parseTeamSource } from "../src/team/model.ts";
import { createTeamMember } from "../src/team/store.ts";
import { assertPostReviewPrompt, runPace, sessionFreeEnv, tempDir } from "./helpers.ts";

// P018 T02: `--call-agent` applies the member — definition body and tier model·effort — and the ledger records the fingerprint.
const POSIX = { skip: process.platform === "win32" ? "POSIX 가짜 실행기 fixture" : false };
// Providers get different tier efforts so a value taken from the wrong engine is visible.
const TIERS = {
  codex: { high: { model: "codex-high-fixture" }, medium: { model: "codex-medium-fixture" } },
  claude: { high: { model: "claude-high-fixture", effort: "claude-high-effort" } },
};
const INPUT = "USER-LINE-1\nUSER-LINE-2\n";
const PURPOSE = "synthetic fixture";
const UNUSED = "참여/선언 기록 없음은 역할 미사용의 증명이 아니다";
const COMMON = readFileSync(new URL("../templates/team/common.md", import.meta.url), "utf8").trim();
const MEMBERS = [["pace-tester", "reviewer"], ["pace-reviewer", "reviewer"], ["pace-implementer", "maker"], ["pace-late", "maker"], ["pace-slow", "maker"], ["pace-early", "maker"]] as const;

interface Seen { cmd: string; argv: string[]; stdin: string; system: string | null }

/** The contract: definition body, one blank line, then the request (a body ending in a newline gets one more). */
const withBody = (body: string, request: string) => body + (body.endsWith("\n") ? "\n" : "\n\n") + request;
/** Every value that follows an option, so a dropped, duplicated or conflicting option is visible. */
const values = (argv: string[], name: string) => argv.flatMap((arg, index) => arg === name ? [argv[index + 1]!] : []);

function codexArgs(seen: Seen, expected: { model?: string; effort?: string; sandbox?: string }): void {
  assert.equal(seen.cmd, "codex");
  assert.deepEqual(values(seen.argv, "-m"), expected.model === undefined ? [] : [expected.model]);
  const configs = values(seen.argv, "-c");
  assert.deepEqual(configs.filter((v) => v.startsWith("model_reasoning_effort=")), expected.effort === undefined ? [] : [`model_reasoning_effort="${expected.effort}"`]);
  assert.deepEqual(configs.filter((v) => !v.startsWith("model_reasoning_effort=")), ['approval_policy="never"']);
  assert.deepEqual(values(seen.argv, "--sandbox"), [expected.sandbox ?? "read-only"]);
  assert.equal(seen.argv.filter((arg) => arg === "--ignore-user-config").length, 1);
}
function claudeArgs(seen: Seen, expected: { model?: string; effort?: string }): void {
  assert.equal(seen.cmd, "claude");
  assert.deepEqual(values(seen.argv, "--model"), expected.model === undefined ? [] : [expected.model]);
  assert.deepEqual(values(seen.argv, "--effort"), expected.effort === undefined ? [] : [expected.effort]);
}

function fixture(options: { linked?: boolean; actualRoles?: boolean } = {}) {
  const cwd = tempDir("pace-team-call-repo-"), home = tempDir("pace-team-call-home-"), bin = tempDir("pace-team-call-bin-");
  const log = join(home, "executor-log.jsonl");
  const git = (...args: string[]) => {
    const result = spawnSync("git", ["-c", "user.name=fixture", "-c", "user.email=fixture@example.invalid", ...args], { cwd, encoding: "utf8", env: sessionFreeEnv() });
    assert.equal(result.status, 0, result.stderr);
  };
  git("init", "-q", "-b", "main");
  const project = join(cwd, "projects", "P001_260101_fixture"), task = join(project, "tasks", "T01_fixture"), backlog = join(cwd, "backlogs", "BL260101_01_fixture");
  mkdirSync(task, { recursive: true }); mkdirSync(backlog, { recursive: true });
  writeFileSync(join(project, "PROJECT.md"), "# P001 fixture\n\n- 상태: 진행\n\n## 태스크\n\n| T01 | fixture | 진행 | |\n");
  writeFileSync(join(task, "TASK.md"), "# T01 fixture\n\n- 상태: 진행\n");
  writeFileSync(join(backlog, "BACKLOG.md"), "# BL260101_01 fixture\n\n- 상태: 대기\n");
  const artifact = join(project, "fixture.md");
  writeFileSync(artifact, "synthetic artifact\n");
  for (const [name, role] of MEMBERS) createTeamMember(cwd, name, role);
  if (options.actualRoles) for (const name of ["pace-reviewer", "pace-tester"]) {
    const path = `.pace/team/agents/${name}.md`;
    writeFileSync(join(cwd, path), readFileSync(new URL(`../${path}`, import.meta.url), "utf8"));
  }
  git("add", "--all"); git("commit", "-qm", "fixture");
  writeFileSync(join(home, "worker-tiers.json"), JSON.stringify(TIERS));
  // A linked owner worktree whose member definitions differ from main's (same names, other body and fingerprint).
  const tree = join(home, "linked");
  if (options.linked) {
    git("worktree", "add", "-qb", "project/P001", tree);
    for (const name of ["pace-reviewer", "pace-tester"]) {
      const path = join(tree, ".pace", "team", "agents", `${name}.md`);
      writeFileSync(path, readFileSync(path, "utf8") + "\nworktree 판본 표지.\n");
    }
  }
  const env = { PATH: [bin, dirname(process.execPath), sessionFreeEnv().PATH].join(delimiter) };
  const run = (args: string[], input?: string, at = cwd) => runPace(args, { cwd: at, home, env, input, timeout: 30_000 });
  const file = join(project, "calls", "log.jsonl");
  const rows = (dir = project): AgentCall[] => {
    const path = join(dir, "calls", "log.jsonl");
    return existsSync(path) ? readFileSync(path, "utf8").trimEnd().split("\n").map((s) => parseAgentCall(JSON.parse(s))) : [];
  };
  const seen = (): Seen[] => existsSync(log) ? readFileSync(log, "utf8").trimEnd().split("\n").map((s) => JSON.parse(s) as Seen) : [];
  const member = (name: string, root = cwd) => {
    const text = readFileSync(join(root, ".pace", "team", "agents", `${name}.md`), "utf8");
    const body = parseTeamSource(text, name).body;
    return { body: withBody(body, COMMON) + "\n", hash: createHash("sha256").update(text.replace(/\r\n?/g, "\n")).digest("hex") };
  };
  // Fake executors record which binary ran, argv, stdin and the appended system file, then answer like the real CLI.
  const cli = (name: string, output: string) => {
    const command = join(bin, name);
    writeFileSync(command, `#!/usr/bin/env node
const fs = require("fs");
const stdin = fs.readFileSync(0, "utf8");
const at = process.argv.indexOf("--append-system-prompt-file");
const system = at < 0 ? null : fs.readFileSync(process.argv[at + 1], "utf8");
fs.appendFileSync(${JSON.stringify(log)}, JSON.stringify({ cmd: ${JSON.stringify(name)}, argv: process.argv.slice(2), stdin, system }) + "\\n");
${output}`);
    chmodSync(command, 0o755);
  };
  const codexPass = () => {
    const stderr = "OpenAI Codex\n--------\nmodel: codex-high-fixture\nprovider: openai\nsandbox: read-only\nreasoning effort: high\n--------\nuser\nfixture\n\ncodex\npass\ntokens used\n18\n";
    return `process.stdout.write("pass\\n");process.stderr.write(${JSON.stringify(stderr)});`;
  };
  const claudePass = `console.log(JSON.stringify({type:"result", result:"pass", modelUsage:{"claude-high-fixture":{}}, usage:{input_tokens:0,output_tokens:3}, is_error:false}));`;
  cli("codex", codexPass());
  cli("claude", claudePass);
  /** The tool prompt a plain goal verify of `target` sends — fixed input, independent of the CLI wiring under test. */
  const toolPrompt = (target = artifact) => buildVerifyPrompt(PURPOSE, realpathSync(target), readFileSync(target, "utf8"));
  return { cwd, home, tree, project, task, backlog, artifact, file, git, run, rows, seen, member, cli, codexPass, toolPrompt };
}

const scope = ["--call-scope", "P001", "--call-task", "T01"];
const verifyArgs = (target: string, ...extra: string[]) => ["agent", "verify", "--target", target, "--author-agent", "claude", "--purpose", PURPOSE, ...extra];

test("run과 verify가 현재 역할의 메모리를 읽고 다른 역할의 메모리는 싣지 않는다", POSIX, () => {
  const f = fixture();
  const add = f.run(["memory", "add", "--role", "pace-reviewer", "--name", "Fresh memory", "--description", "violet-orbit-fixture", "--body", "본문 전달 표지"]);
  assert.equal(add.status, 0, add.stderr);
  const foreign = f.run(["memory", "add", "--role", "pace-tester", "--name", "Other memory", "--description", "orange-basin-fixture"]);
  assert.equal(foreign.status, 0, foreign.stderr);
  const call = ["--call-agent", "pace-reviewer", ...scope];
  const run = f.run(["agent", "run", "--agent", "codex", "--mode", "p", ...call], INPUT);
  assert.equal(run.status, 0, run.stderr || run.stdout);
  assert.match(f.seen().at(-1)!.stdin, /## 역할 메모리\n\n- \*\*Fresh memory\*\* — violet-orbit-fixture\n  본문 전달 표지/);
  const updated = f.run(["memory", "update", "fresh-memory", "--role", "pace-reviewer", "--description", "silver-forest-fixture"]);
  assert.equal(updated.status, 0, updated.stderr);
  const verify = f.run(verifyArgs(f.artifact, "--call-agent", "pace-reviewer"));
  assert.equal(verify.status, 0, verify.stderr || verify.stdout);
  assert.match(f.seen().at(-1)!.stdin, /silver-forest-fixture/);
  assert.doesNotMatch(f.seen().at(-1)!.stdin, /violet-orbit-fixture|orange-basin-fixture/);
  assert.equal(f.rows().at(-1)?.definition, f.member("pace-reviewer").hash, "원본 지문은 메모리 갱신과 관계없이 유지한다");
});

test("P018 T02 S-1: run은 구성원 정의 본문과 그 등급 model·effort를 싣고 명시값이 필드별로 이긴다", POSIX, () => {
  const f = fixture({ actualRoles: true });
  const tester = f.member("pace-tester"), maker = f.member("pace-implementer");
  let calls = 0;
  const call = (agent: string, name: string, ...extra: string[]) => {
    const r = f.run(["agent", "run", "--agent", agent, "--mode", "p", ...extra, "--call-agent", name, ...scope], INPUT);
    assert.equal(r.status, 0, r.stderr || r.stdout);
    assert.equal(f.seen().length, calls += 1, "호출 1회에 실행기 1회");
    return f.seen().at(-1)!;
  };
  const promptFile = join(f.home, "tester-request.md");
  writeFileSync(promptFile, INPUT);
  const testerRun = f.run(["agent", "run", "--agent", "codex", "--mode", "p", "--call-agent", "pace-tester", "--prompt-file", promptFile, ...scope]);
  assert.equal(testerRun.status, 0, testerRun.stderr || testerRun.stdout);
  assert.equal(f.seen().length, calls += 1);
  let seen = f.seen().at(-1)!;
  assert.equal(seen.stdin, withBody(tester.body, INPUT), "Codex 입력은 정의 본문 + 빈 줄 + 요청 전체");
  assert.equal(seen.system, null);
  assert.match(seen.stdin, /필수 기능.*실행 증거/);
  assert.match(seen.stdin, /같은 부류.*영향 경로와 실제 피해/);
  codexArgs(seen, { model: "codex-high-fixture", effort: "high" });
  let row = f.rows().at(-1)!;
  assert.deepEqual([row.agent, row.engine, row.route, row.status, row.task, row.definition], ["pace-tester", "codex", "p", "completed", "T01", tester.hash]);
  assert.deepEqual(row.effort.requested, { value: "high", source: "requested" });
  assert.deepEqual(row.model.requested, { value: "codex-high-fixture", source: "requested" });

  seen = call("claude", "pace-tester");
  assert.equal(seen.system, tester.body, "Claude는 정의 본문 전체를 시스템 프롬프트 파일로 받는다");
  assert.equal(seen.stdin, INPUT);
  claudeArgs(seen, { model: "claude-high-fixture", effort: "claude-high-effort" });
  row = f.rows().at(-1)!;
  assert.deepEqual([row.engine, row.definition, row.effort.requested.value], ["claude", tester.hash, "claude-high-effort"]);

  // The member's own tier decides: a maker is `medium`, not the reviewer `high`.
  seen = call("codex", "pace-implementer");
  assert.equal(seen.stdin, withBody(maker.body, INPUT));
  codexArgs(seen, { model: "codex-medium-fixture", effort: "medium" });
  assert.deepEqual([f.rows().at(-1)?.definition, f.rows().at(-1)?.effort.requested.value], [maker.hash, "medium"]);

  seen = call("codex", "pace-tester", "--effort", "low");
  assert.equal(seen.stdin, withBody(tester.body, INPUT));
  codexArgs(seen, { model: "codex-high-fixture", effort: "low" });
  assert.deepEqual(f.rows().at(-1)?.effort.requested, { value: "low", source: "requested" });

  seen = call("codex", "pace-tester", "--model", "explicit-model");
  assert.equal(seen.stdin, withBody(tester.body, INPUT));
  codexArgs(seen, { model: "explicit-model", effort: "high" });
  assert.deepEqual(f.rows().at(-1)?.model.requested, { value: "explicit-model", source: "requested" });

  seen = call("codex", "pace-tester", "--write");
  codexArgs(seen, { model: "codex-high-fixture", effort: "high", sandbox: "workspace-write" });
});

test("P018 T02 S-2: verify는 시도마다 reviewer 정의 본문 + 도구 프롬프트 전체와 실행기별 등급을 싣는다", POSIX, () => {
  // Plain verify: an independent expectation for the tool prompt and options.
  let f = fixture({ actualRoles: true });
  const plain = f.run(verifyArgs(f.artifact));
  assert.equal(plain.status, 0, plain.stderr || plain.stdout);
  assert.equal(f.seen().length, 1);
  assert.equal(f.seen()[0]!.stdin, f.toolPrompt(), "--call-agent 없는 verify는 도구 프롬프트 그대로");
  codexArgs(f.seen()[0]!, {});

  f = fixture({ actualRoles: true });
  let reviewer = f.member("pace-reviewer");
  const first = f.run(verifyArgs(f.artifact, "--call-agent", "pace-reviewer"));
  assert.equal(first.status, 0, first.stderr || first.stdout);
  assert.equal(f.seen().length, 1);
  assert.equal(f.seen()[0]!.stdin, withBody(reviewer.body, f.toolPrompt()), "정의 본문 + 도구 프롬프트 전체");
  codexArgs(f.seen()[0]!, { model: "codex-high-fixture", effort: "high" });
  const linked = f.rows().find(({ id }) => id === JSON.parse(first.stdout).agent_call_id)!;
  assert.deepEqual([linked.agent, linked.engine, linked.route, linked.status, linked.definition], ["pace-reviewer", "codex", "verify", "completed", reviewer.hash]);
  assert.deepEqual(linked.effort.requested, { value: "high", source: "requested" });

  f = fixture({ actualRoles: true });
  reviewer = f.member("pace-reviewer");
  const explicit = f.run(verifyArgs(f.artifact, "--model", "explicit-model", "--call-agent", "pace-reviewer"));
  assert.equal(explicit.status, 0, explicit.stderr || explicit.stdout);
  assert.equal(f.seen()[0]!.stdin, withBody(reviewer.body, f.toolPrompt()));
  codexArgs(f.seen()[0]!, { model: "explicit-model", effort: "high" });

  // Same-provider fallback: the failed cross attempt (Claude) and the replacement (Codex) each carry the member and their own tier.
  for (const model of [undefined, "explicit-model"]) {
    f = fixture({ actualRoles: true });
    reviewer = f.member("pace-reviewer");
    f.cli("claude", 'console.log("synthetic invalid stream");');
    const fallback = f.run(["agent", "verify", "--target", f.artifact, "--author-agent", "codex", "--purpose", PURPOSE, "--allow-same-provider",
      ...(model ? ["--model", model] : []), "--call-agent", "pace-reviewer"]);
    assert.equal(fallback.status, 0, fallback.stderr || fallback.stdout);
    const attempts = f.seen();
    assert.deepEqual(attempts.map(({ cmd }) => cmd), ["claude", "codex"]);
    for (const attempt of attempts) assert.equal(attempt.stdin, withBody(reviewer.body, f.toolPrompt()), `${attempt.cmd} 시도의 입력 전체`);
    claudeArgs(attempts[0]!, { model: model ?? "claude-high-fixture", effort: "claude-high-effort" });
    codexArgs(attempts[1]!, { model: model ?? "codex-high-fixture", effort: "high" });
    assert.deepEqual(f.rows().map(({ engine, status, definition, effort, model: m }) => [engine, status, definition, effort.requested.value, m.requested.value]), [
      ["claude", "failed", reviewer.hash, "claude-high-effort", model ?? "claude-high-fixture"],
      ["codex", "completed", reviewer.hash, "high", model ?? "codex-high-fixture"],
    ]);
  }

  // Post-implementation review (tester round 3): the task's post-review-diff.md gets the structured post prompt —
  // question block, 12 criteria, TASK contract — whole, with and without the member.
  for (const member of [false, true]) {
    f = fixture({ actualRoles: true });
    const target = join(f.task, "evidence", "post-review-diff.md");
    const diff = "diff --git a/src/example.ts b/src/example.ts\n--- a/src/example.ts\n+++ b/src/example.ts\n@@ -1 +1 @@\n-old\n+new\n";
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, diff);
    const scopeOfTarget = reviewScope(realpathSync(target))!;
    assert.equal(scopeOfTarget.stage, "post");
    const expected = buildVerifyPrompt(PURPOSE, realpathSync(target), diff, "goal", undefined, "post",
      reviewCriteria(scopeOfTarget, diff), readFileSync(join(f.task, "TASK.md"), "utf8"));
    assert.match(expected, /## 묻는 것\n이 변경을 내보내도 되는가\?\n- boundary: /, "기대값이 구현 후 질문 묶음을 담는다");
    const reply = "```pace-review\n" + JSON.stringify({ version: 2, findings: [], criteria: [] }) + "\n```\npass\n";
    const host = "OpenAI Codex\n--------\nmodel: codex-high-fixture\nprovider: openai\nsandbox: read-only\nreasoning effort: high\n--------\nuser\nfixture\n\ncodex\n" + reply + "tokens used\n18\n";
    f.cli("codex", `process.stdout.write(${JSON.stringify(reply)});process.stderr.write(${JSON.stringify(host)});`);
    const post = f.run(verifyArgs(target, ...(member ? ["--call-agent", "pace-reviewer"] : [])));
    assert.equal(post.status, 0, post.stderr || post.stdout);
    assert.equal(JSON.parse(post.stdout).review.verdict, "pass");
    assert.equal(f.seen().length, 1);
    const body = f.member("pace-reviewer").body;
    assert.equal(f.seen()[0]!.stdin, member ? withBody(body, expected) : expected, `구현 후 검토 도구 프롬프트 전체(--call-agent ${member ? "있음" : "없음"})`);
    codexArgs(f.seen()[0]!, member ? { model: "codex-high-fixture", effort: "high" } : {});
    const contract = readFileSync(join(f.task, "TASK.md"), "utf8");
    assertPostReviewPrompt(f.seen()[0]!.stdin, contract, diff);
    if (member) {
      // Repeat a failed candidate beyond the previous call and verdict limits.
      const failure = "```pace-review\n" + JSON.stringify({ version: 2, criteria: [], findings: [{
        id: "F1", severity: "blocking", category: "state", location: "src/example.ts:1",
        scenario: "기존 항목이 사라진다", reproduction: "저장 명령에서 기존 항목을 다시 읽는다",
        confidence: "high", impact: "data_loss", criterion: null,
      }] }) + "\n```\nfail\n";
      const failedHost = host.replace(reply, failure);
      f.cli("codex", `process.stdout.write(${JSON.stringify(failure)});process.stderr.write(${JSON.stringify(failedHost)});`);
      const args = verifyArgs(target, "--call-agent", "pace-reviewer");
      const firstFailure = f.run(args);
      assert.equal(firstFailure.status, 0, firstFailure.stderr || firstFailure.stdout);
      const previous = JSON.parse(firstFailure.stdout);
      assert.equal(previous.review.verdict, "fail");
      let prior = previous;
      for (let i = 0; i < 4; i++) {
        const retry = f.run(args);
        assert.equal(retry.status, 0, retry.stderr || retry.stdout);
        const result = JSON.parse(retry.stdout);
        assert.deepEqual([result.ran, result.review.verdict, result.review.hash, result.review.rereview_of],
          [true, "fail", previous.review.hash, prior.review.record]);
        assert.match(result.warning, /대상이 바뀌지 않았다/);
        assert.equal(result.budget, undefined);
        assert.equal(result.followup, undefined);
        assert.ok(f.rows().some((entry) => entry.id === result.agent_call_id && entry.status === "completed"));
        prior = result;
      }
      assert.equal(f.seen().length, 6);
      assertPostReviewPrompt(f.seen()[5]!.stdin, contract, diff);
      assert.match(f.seen()[5]!.stdin, /## 직전 검토 원문/);
      const rows = readLedger(target);
      assert.deepEqual(rows.filter((row) => row.type === "review").map((row) => row.verdict),
        ["pass", "fail", "fail", "fail", "fail", "fail"]);
      assert.equal(rows.filter((row) => row.type === "call").length, 6);
      for (const file of ["REVIEW-FOLLOWUPS.jsonl", "REVIEW-ESCALATION-post.json", "PRE-REVIEW.json", "REVIEW-APPLIED.json"]) {
        assert.equal(existsSync(join(f.task, file)), false);
      }

      const task = join(f.task, "TASK.md");
      const preReply = reply.replace('"criteria":[]', '"criteria":[{"id":"C-1","state":"present","observation":"TASK의 완료 상태와 관측 방법을 확인했다"}],"permission":{"mode":"implementation","paths":[],"protected":[{"from":1,"to":1}]}');
      f.cli("codex", `process.stdout.write(${JSON.stringify(preReply)});process.stderr.write(${JSON.stringify(host.replace(reply, preReply))});`);
      const pre = f.run(verifyArgs(task, "--call-agent", "pace-reviewer"));
      assert.equal(pre.status, 0, pre.stderr || pre.stdout);
      assert.equal(JSON.parse(pre.stdout).review.verdict, "pass");
      for (const row of readLedger(task)) {
        assert.equal(Object.hasOwn(row, "permission"), false);
        assert.equal(Object.hasOwn(row, "permission_basis"), false);
      }
      assert.doesNotMatch(f.seen().at(-1)!.stdin, /permission\.mode/);
      assert.match(f.seen().at(-1)!.stdin, /구현 전 TASK 사전 검토/);
      assert.match(f.seen().at(-1)!.stdin, /같은 부류의 지적.*실제로 닿는 경로와 피해/);
    }
  }
});

test("P018 T02 S-3: 팀에 없는 이름·손상·금지 조합은 실행 전에 거부하고 기존 경로는 그대로다", POSIX, () => {
  const f = fixture();
  const rejected = (args: string[], alternative?: RegExp) => {
    const before = f.seen().length;
    const r = f.run(args, INPUT);
    assert.notEqual(r.status, 0, r.stdout);
    assert.equal(JSON.parse(r.stdout).error.code, "invalid_request", r.stdout);
    if (alternative) assert.match(r.stderr, alternative);
    assert.equal(f.seen().length, before, "실행기를 부르지 않는다");
    assert.equal(existsSync(f.file), false, "원장 행을 남기지 않는다");
  };
  const run = ["agent", "run", "--agent", "codex", "--mode", "p", ...scope];
  rejected([...run, "--call-agent", "claude"]);
  writeFileSync(join(f.cwd, ".pace", "team", "agents", "pace-broken.md"), "---\nname: pace-broken\n---\n");
  rejected([...run, "--call-agent", "pace-broken"]);
  const tiers = join(f.home, "worker-tiers.json");
  writeFileSync(tiers, "{broken");
  rejected([...run, "--call-agent", "pace-tester"]);
  writeFileSync(tiers, JSON.stringify(TIERS));
  const system = join(f.home, "system.md");
  writeFileSync(system, "synthetic system\n");
  rejected(["agent", "run", "--agent", "claude", "--mode", "p", "--system-prompt-file", system, "--call-agent", "pace-tester", ...scope],
    /대안: --system-prompt-file 없이 --call-agent <구성원>, 또는 --call-agent 없이 --system-prompt-file/);
  rejected(["agent", "run", "--agent", "codex", "--mode", "acp", "--call-agent", "pace-tester", ...scope],
    /codex\/acp는 지원하지 않는다\)\. 대안: --agent claude\|codex --mode p --call-agent pace-tester/);
  const chain = join(f.home, "chain.json");
  writeFileSync(chain, JSON.stringify({ chains: { sample: { steps: [{ agent: "codex", mode: "p" }] } } }));
  rejected(["agent", "run", "--chain", "sample", "--chain-file", chain, "--call-agent", "pace-tester", ...scope],
    /대안: pace agent run --agent claude\|codex --mode p --call-agent <구성원>/);
  rejected(verifyArgs(f.artifact, "--call-agent", "claude"));
  // A budgeted target (task TASK.md) must reject before any reservation is written.
  rejected(["agent", "verify", "--target", join(f.task, "TASK.md"), "--kind", "task", "--author-agent", "claude", "--purpose", PURPOSE, "--call-agent", "claude"]);
  assert.equal(existsSync(join(f.task, "REVIEW-LOG.jsonl")), false, "예산 대상의 검토 예약이 남지 않는다");
  assert.equal(existsSync(join(f.project, "REVIEW-LOG.jsonl")), false, "검토 예산·원장에 남지 않는다");
  assert.equal(existsSync(join(f.project, "review-records")) && readdirSync(join(f.project, "review-records")).length > 0, false);

  // BR02 required regression: without --call-agent the request is what it was before (plain verify: S-2).
  const plain = f.run(run, INPUT);
  assert.equal(plain.status, 0, plain.stderr || plain.stdout);
  const seen = f.seen().at(-1)!;
  assert.equal(seen.stdin, INPUT);
  codexArgs(seen, {});
  const row = f.rows().at(-1)!;
  assert.deepEqual([row.agent, row.definition, row.effort.requested.value, row.model.requested.value], ["codex", undefined, null, null]);
});

test("P018 T02 S-4: 정의 지문은 도구만 쓰고, 채택 프로젝트는 구간 안 지문 있는 완료 호출만 참여로 센다", POSIX, () => {
  const f = fixture();
  writeFileSync(join(f.cwd, ".pace", "team", "required-roles.json"), JSON.stringify({ version: 1, roles: [{ role: "pace-late", scope: "worktree", conditional: true }, { role: "pace-tester", scope: "hub", conditional: false }] }));
  const call = (name: string, ...extra: string[]) => f.run(["agent", "run", "--agent", "codex", "--mode", "p", ...extra, "--call-agent", name, ...scope], INPUT);
  const pause = () => spawnSync(process.execPath, ["-e", "setTimeout(() => {}, 30)"]);
  assert.equal(call("pace-early").status, 0, "구간 시작 전 호출");
  pause();
  const start = new Date().toISOString();
  pause();
  assert.equal(call("pace-tester").status, 0);
  f.cli("codex", "process.exitCode = 1;");
  assert.notEqual(call("pace-reviewer").status, 0);
  f.cli("codex", "setTimeout(() => {}, 5000);");
  assert.notEqual(call("pace-slow", "--timeout-ms", "500").status, 0);
  f.cli("codex", f.codexPass());
  // Every attempt records the fingerprint of the member it actually loaded.
  assert.deepEqual(f.rows().map(({ agent, status, definition }) => [agent, status, definition]), [
    ["pace-early", "completed", f.member("pace-early").hash], ["pace-tester", "completed", f.member("pace-tester").hash],
    ["pace-reviewer", "failed", f.member("pace-reviewer").hash], ["pace-slow", "interrupted", f.member("pace-slow").hash],
  ]);

  // PM input cannot add or change the fingerprint; repeating the recorded value is preservation.
  const callFile = (value: unknown) => {
    const path = join(f.home, "call.json");
    writeFileSync(path, JSON.stringify(value));
    return f.run(["project", "log", "P001", "T01", "--type", "agent_call", "--call-file", path, "--json"]);
  };
  const ledger = () => readFileSync(f.file, "utf8");
  const direct = f.rows()[1]!;
  const label: Partial<AgentCall> = { ...direct, id: "c".repeat(32), agent: "pace-implementer" };
  delete label.definition;
  assert.equal(callFile(label).status, 0, "지문 없는 라벨 행");
  const before = ledger();
  assert.notEqual(callFile({ ...label, definition: f.member("pace-implementer").hash }).status, 0, "기존 무지문 ID에 지문 추가");
  assert.notEqual(callFile({ ...label, id: "d".repeat(32), definition: direct.definition }).status, 0, "새 ID에 지문");
  assert.notEqual(callFile({ ...direct, definition: "0".repeat(64) }).status, 0, "기존 지문 변경");
  assert.equal(ledger(), before, "거부된 입력은 원장을 바꾸지 않는다");
  assert.equal(callFile(direct).status, 0);
  assert.equal(ledger(), before, "같은 값 반복은 보존");

  pause();
  const end = new Date().toISOString();
  pause();
  assert.equal(call("pace-late").status, 0, "구간 끝 뒤 호출");
  const projectPath = join(f.project, "PROJECT.md");
  writeFileSync(projectPath, readFileSync(projectPath, "utf8").replace("- 상태: 진행", "- 상태: 진행\n- 팀 측정: v1"));
  writeFileSync(join(f.project, "TEAM-MEASUREMENT.json"), JSON.stringify({ version: 1, period: { start, end, unit: "representative-task", closed: false } }));
  const stats = () => {
    const r = f.run(["project", "stats", "P001", "--json"]);
    assert.equal(r.status, 0, r.stderr);
    return JSON.parse(r.stdout);
  };
  const team = stats().team;
  const unused = (...roles: string[]) => roles.map((role) => ({ role, coverage: "unconfirmed", reason: UNUSED }));
  assert.deepEqual(team.unusedRoleCandidates, unused("pace-early", "pace-implementer", "pace-reviewer", "pace-slow"));
  assert.deepEqual(team.requiredRoleNonParticipation, [{ role: "pace-late", status: "unconfirmed", refs: [] }]);

  // A damaged ledger is reported like the stats call section, never fatal; it counts exactly as no ledger at all.
  renameSync(f.file, f.file + ".saved");
  const control = stats().team;
  renameSync(f.file + ".saved", f.file);
  writeFileSync(f.file, ledger() + "{broken\n");
  const damaged = stats();
  assert.equal(damaged.agentCalls.state, "unreadable");
  assert.ok(damaged.team.warnings.includes("호출 원장 판독 실패: 정의를 적재한 호출을 참여로 세지 않는다"));
  assert.deepEqual(damaged.team.unusedRoleCandidates, control.unusedRoleCandidates);
  assert.deepEqual(damaged.team.requiredRoleNonParticipation, control.requiredRoleNonParticipation);
  assert.deepEqual(control.unusedRoleCandidates, unused("pace-early", "pace-implementer", "pace-reviewer", "pace-slow"));
  assert.deepEqual(control.requiredRoleNonParticipation.map(({ role }: { role: string }) => role), ["pace-late", "pace-tester"]);
});

test("P018 T02 S-5: 정의는 호출이 귀속되는 체크아웃에서 읽고 그 원장에만 남긴다", POSIX, () => {
  const f = fixture({ linked: true });
  const linkedProject = join(f.tree, "projects", "P001_260101_fixture"), linkedBacklog = join(f.tree, "backlogs", "BL260101_01_fixture");
  const main = { reviewer: f.member("pace-reviewer"), tester: f.member("pace-tester") };
  const tree = { reviewer: f.member("pace-reviewer", f.tree), tester: f.member("pace-tester", f.tree) };
  assert.notEqual(main.tester.hash, tree.tester.hash, "두 체크아웃의 같은 이름 구성원이 다르다");
  const ledgers = () => [f.project, linkedProject, f.backlog, linkedBacklog].map((dir) => f.rows(dir).length);
  const expectOne = (r: ReturnType<typeof f.run>, dir: string, expected: { body: string; hash: string }, task: string | null, counts: number[], prompt = INPUT) => {
    assert.equal(r.status, 0, r.stderr || r.stdout);
    assert.equal(f.seen().at(-1)!.stdin, withBody(expected.body, prompt));
    const row = f.rows(dir).at(-1)!;
    assert.deepEqual([row.definition, row.task], [expected.hash, task]);
    assert.deepEqual(ledgers(), counts, "선택한 원장에만 한 행");
  };
  const run = (extra: string[], at?: string) => f.run(["agent", "run", "--agent", "codex", "--mode", "p", ...extra, "--call-agent", "pace-tester"], INPUT, at);

  // run, main root, explicit project scope → owning worktree.
  expectOne(run(scope), linkedProject, tree.tester, "T01", [0, 1, 0, 0]);
  expectOne(run(["--call-scope", "P001"]), linkedProject, tree.tester, null, [0, 2, 0, 0]);
  // run, --cwd in main's task folder (automatic scope) → owning worktree, that task.
  expectOne(run(["--cwd", f.task]), linkedProject, tree.tester, "T01", [0, 3, 0, 0]);
  // run, linked worktree root (scope from the branch, one task in progress).
  expectOne(run([], f.tree), linkedProject, tree.tester, "T01", [0, 4, 0, 0]);
  // run, explicit backlog scope from each checkout → that checkout's backlog.
  expectOne(run(["--call-scope", "BL260101_01"]), f.backlog, main.tester, null, [0, 4, 1, 0]);
  expectOne(run(["--call-scope", "BL260101_01"], f.tree), linkedBacklog, tree.tester, null, [0, 4, 1, 1]);
  // verify follows the target's checkout, in both directions.
  const linkedArtifact = join(linkedProject, "fixture.md");
  expectOne(f.run(verifyArgs(linkedArtifact, "--call-agent", "pace-reviewer")), linkedProject, tree.reviewer, null, [0, 5, 1, 1], f.toolPrompt(linkedArtifact));
  expectOne(f.run(verifyArgs(f.artifact, "--call-agent", "pace-reviewer"), undefined, f.tree), f.project, main.reviewer, null, [1, 5, 1, 1], f.toolPrompt());

  // Negative: no scope at main root, and a member that exists only on the other side, reject before running.
  const before = f.seen().length;
  assert.notEqual(run([]).status, 0);
  writeFileSync(join(f.cwd, ".pace", "team", "agents", "pace-mainonly.md"), readFileSync(join(f.cwd, ".pace", "team", "agents", "pace-implementer.md"), "utf8").replace("name: pace-implementer", "name: pace-mainonly"));
  assert.equal(f.member("pace-mainonly").hash.length, 64, "main에는 유효한 구성원");
  const other = f.run(["agent", "run", "--agent", "codex", "--mode", "p", ...scope, "--call-agent", "pace-mainonly"], INPUT);
  assert.notEqual(other.status, 0, "소유 worktree에 없는 구성원은 main 원본으로 대신하지 않는다");
  assert.equal(f.seen().length, before);
  assert.deepEqual(ledgers(), [1, 5, 1, 1]);
});

test("P018 T02 S-6: 팀 지표는 stats 호출 절과 같은 병합 원장을 쓰고 결산은 결산 체크아웃 원장만 쓴다", POSIX, () => {
  const f = fixture({ linked: true });
  const linkedProject = join(f.tree, "projects", "P001_260101_fixture");
  const projectPath = join(linkedProject, "PROJECT.md");
  writeFileSync(projectPath, readFileSync(projectPath, "utf8").replace("- 상태: 진행", "- 상태: 진행\n- 팀 측정: v1"));
  const reviewer = f.member("pace-reviewer");
  // A main-side review: the completed, fingerprinted row lives in main's ledger only.
  const verify = f.run(verifyArgs(f.artifact, "--call-agent", "pace-reviewer"));
  assert.equal(verify.status, 0, verify.stderr || verify.stdout);
  assert.deepEqual([f.rows().length, f.rows(linkedProject).length, f.rows()[0]?.definition], [1, 0, reviewer.hash]);
  writeFileSync(join(linkedProject, "TEAM-MEASUREMENT.json"), JSON.stringify({ version: 1, period: { start: null, end: new Date().toISOString(), unit: "representative-task", closed: false } }));
  const stats = () => {
    const r = f.run(["project", "stats", "P001", "--json"]);
    assert.equal(r.status, 0, r.stderr);
    return JSON.parse(r.stdout);
  };
  const roles = (team: { unusedRoleCandidates: { role: string }[] }) => team.unusedRoleCandidates.map(({ role }) => role);
  const live = stats();
  assert.equal(live.agentCalls.attempts, 1);
  assert.equal(roles(live.team).includes("pace-reviewer"), false, "조회 화면은 main 원장의 참여를 센다");
  // Closing metrics keep the closing checkout's ledger only.
  writeFileSync(join(linkedProject, "PROJECT-CLOSE.md"), "# P001 fixture — 마감\n\n## 지표\n\n[지표](METRICS.md)\n");
  const written = f.run(["project", "stats", "P001", "--write"]);
  assert.equal(written.status, 0, written.stderr || written.stdout);
  assert.match(readFileSync(join(linkedProject, "METRICS.md"), "utf8"), /- 미사용 검토 후보 pace-reviewer:/);

  // The same ID on both sides is one attempt and one participation; the worktree copy lacks the fingerprint (compatible).
  const unsigned = JSON.parse(readFileSync(f.file, "utf8").trimEnd());
  delete unsigned.definition;
  mkdirSync(join(linkedProject, "calls"), { recursive: true });
  writeFileSync(join(linkedProject, "calls", "log.jsonl"), JSON.stringify(unsigned) + "\n");
  const merged = stats();
  assert.equal(merged.agentCalls.attempts, 1);
  assert.equal(roles(merged.team).includes("pace-reviewer"), false);
  // A conflicting fingerprint for the same ID: the call view is unreadable and no ledger participation is counted.
  writeFileSync(join(linkedProject, "calls", "log.jsonl"), JSON.stringify({ ...unsigned, definition: "0".repeat(64) }) + "\n");
  const conflict = stats();
  assert.equal(conflict.agentCalls.state, "unreadable");
  assert.ok(conflict.team.warnings.includes("호출 원장 판독 실패: 정의를 적재한 호출을 참여로 세지 않는다"));
  assert.equal(roles(conflict.team).includes("pace-reviewer"), true);
});
