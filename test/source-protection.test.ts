import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { spawnSync } from "node:child_process";
import { runPace, sessionFreeEnv, tempDir } from "./helpers.ts";
import { registerProtectedSource } from "./source-protection-fixture.ts";
import { handoffPrivacyIssues } from "../src/project/handoff-private.ts";
import { recordEvent } from "../src/project/event-log.ts";
import { collectStats, recordMetric } from "../src/project/metrics.ts";
import { findProject, openRepo } from "../src/project/harness.ts";

function fixture() {
  const root = tempDir("pace-handoff-"), home = tempDir("pace-handoff-home-");
  const env = { ...sessionFreeEnv(), PACE_HOME: home };
  const git = (...args: string[]) => spawnSync("git", ["-C", root, ...args], { env, encoding: "utf8" });
  assert.equal(git("init", "-q", "-b", "main").status, 0);
  assert.equal(git("config", "user.name", "Fixture").status, 0);
  assert.equal(git("config", "user.email", "fixture@example.invalid").status, 0);
  mkdirSync(join(root, "docs"));
  writeFileSync(join(root, "docs/README.md"), "# Fixture\n\n## 환경\n\n- 검사: `true`\n- 보안 검사: `true`\n");
  assert.equal(git("add", "-A").status, 0);
  assert.equal(git("commit", "-qm", "fixture").status, 0);
  const run = (...args: string[]) => runPace(args, { cwd: root, home });
  const created = run("project", "new", "소통 검증"); assert.equal(created.status, 0, created.stderr);
  const dir = join(root, "projects", readdirSync(join(root, "projects")).find((p) => p.startsWith("P001_"))!);
  return { root, home, dir, run, git };
}

function finishFixture() {
  const f = fixture();
  const projectPath = join(f.dir, "PROJECT.md");
  writeFileSync(projectPath, readFileSync(projectPath, "utf8").replace(/\| P-1 \| <!--.*?--> \| <!--.*?--> \|/, "| P-1 | 합성 지시 기록 | 시험 |"));
  writeFileSync(join(f.dir, "PROJECT-CLOSE.md"), "# 합성 마감 시험\n\n## 기준 대조\n\n| # | 결과 | 증거 |\n|---|---|---|\n| P-1 | 통과 | 합성 시험 |\n\n## 보안\n\n선언된 true 실행\n\n## 정본 반영\n\n| 정본 | 반영 | 비고 |\n|---|---|---|\n| `docs/README.md` | 해당 없음 | 합성 시험 |\n\n## 지표\n\n[집계](METRICS.md)\n\n기존 원문 보호 목록으로 마감 결과를 확인한다.\n");
  assert.equal(f.git("add", "-A").status, 0); assert.equal(f.git("commit", "-qm", "synthetic-finish-fixture").status, 0);
  return f;
}
test("기존 보호 목록의 미추적 원문은 실제 finish가 staging 전에 보류하고 원본을 보존한다", () => {
  const f = finishFixture(), path = join(f.dir, "raw.md"); writeFileSync(path, "SYNTHETIC_OWNER_RAW_NEVER_STAGE");
  const registry = registerProtectedSource(path);
  const saved = readFileSync(registry);
  const result = f.run("project", "finish", "P001"); assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /로컬 전용 원문 staging 금지/);
  assert.equal(f.git("ls-files", "--error-unmatch", relative(f.root, path)).status, 1);
  assert.deepEqual(readFileSync(registry), saved);
  assert.equal(readFileSync(path, "utf8"), "SYNTHETIC_OWNER_RAW_NEVER_STAGE");
});

test("requestId가 없는 옛 로그의 사건 수와 FIFO 대기 golden은 바뀌지 않는다", () => {
  const f = fixture(), repo = openRepo(f.root), ref = findProject(repo, "P001");
  const time = (second: number) => new Date(Date.UTC(2026, 0, 1, 0, 0, second)).toISOString();
  for (const [cmd, second] of [["start", 0], ["finish", 60]] as const) recordMetric(f.dir, { ts: time(second), project: "P001", cmd, ok: true });
  const oldEvents = [{ ts: time(10), p: "P001", type: "question", by: "agent", msg: "합성 옛 질문" }, { ts: time(30), p: "P001", type: "answer", by: "coordinator", msg: "합성 옛 답" }] as const;
  for (const e of oldEvents) assert.ok(recordEvent(f.dir, e));
  const before = collectStats(repo, ref, time(60));
  assert.equal(before.project.questionWaitMs, 20000); assert.equal(before.project.approvalWaitMs, 20000); assert.equal(before.project.workMs, 40000);
  assert.equal(before.eventCounts.questions, 1); assert.equal(before.eventCounts.answers, 1);
  const ledger = join(f.dir, "log.jsonl"), rows = readFileSync(ledger, "utf8").trim().split("\n").map((line) => JSON.parse(line));
  writeFileSync(ledger, rows.map((e) => JSON.stringify(["question", "answer"].includes(e.type) ? { ...e, requestId: "same-business-request" } : e)).join("\n") + "\n");
  const after = collectStats(repo, ref, time(60)); assert.deepEqual(after, before);
});

test("이미 공개 추적 중인 정상 파일은 기존 보호 목록에 있어도 공개 바이트로 마감된다", () => {
  const f = finishFixture(), path = join(f.dir, "public.md");
  writeFileSync(path, "Synthetic public note.\n");
  assert.equal(f.git("add", "--", relative(f.root, path)).status, 0);
  assert.equal(f.git("commit", "-qm", "synthetic-public-note").status, 0);
  const original = readFileSync(path);
  const registry = registerProtectedSource(path, original);
  const saved = readFileSync(registry);
  assert.deepEqual(handoffPrivacyIssues(f.root), []);
  writeFileSync(path, "SYNTHETIC_PRIVATE_REPLACEMENT");
  assert.equal(handoffPrivacyIssues(f.root).length, 1);
  const stopped = f.run("project", "finish", "P001");
  assert.equal(stopped.status, 1, stopped.stdout + stopped.stderr);
  assert.match(stopped.stdout + stopped.stderr, /로컬 전용 원문 staging 금지/);
  writeFileSync(path, original); assert.deepEqual(handoffPrivacyIssues(f.root), []);
  const result = f.run("project", "finish", "P001"); assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.deepEqual(readFileSync(registry), saved);
  assert.deepEqual(readFileSync(path), original);
});

test("수정한 공개 추적 파일은 등록 때 수정되어 있어도 HEAD 내용으로 되돌리면 finish 보호를 해소한다", () => {
  const f = finishFixture(), path = join(f.root, "docs/README.md"), publicBytes = readFileSync(path);
  writeFileSync(path, "SYNTHETIC_PRIVATE_MODIFICATION");
  registerProtectedSource(path, publicBytes);
  assert.equal(handoffPrivacyIssues(f.root).length, 1); writeFileSync(path, publicBytes); assert.deepEqual(handoffPrivacyIssues(f.root), []);
  const result = f.run("project", "finish", "P001"); assert.equal(result.status, 0, result.stdout + result.stderr);
});

test("다른 저장소가 추적할 수 있는 separate-git-dir의 기존 보호 목록을 신뢰하지 않는다", () => {
  const f = fixture(), nested = join(f.root, "inner"), metadata = join(f.root, "exposed-metadata");
  assert.equal(spawnSync("git", ["init", "-q", "--separate-git-dir", metadata, nested], { env: sessionFreeEnv() }).status, 0);

  assert.deepEqual(handoffPrivacyIssues(nested), [], "기존 보호 목록 없음");
  mkdirSync(join(metadata, "pace/handoffs"), { recursive: true });
  assert.deepEqual(handoffPrivacyIssues(nested), ["로컬 원문 staging 보호 확인 실패; finish를 진행하지 않는다"]);
});

test("project log --request-id source CLI는 요청을 연결하고 잘못된 종류/식별자는 행 없이 거부한다", () => {
  const f = fixture();
  const question = f.run("project", "log", "P001", "--type", "question", "--by", "agent", "--to", "coordinator", "--request-id", "source-cli-business", "--msg", "합성 CLI 질문");
  assert.equal(question.status, 0, question.stderr);
  const answer = f.run("project", "log", "P001", "--type", "answer", "--by", "coordinator", "--request-id", "source-cli-business", "--msg", "합성 CLI 자체 답");
  assert.equal(answer.status, 0, answer.stderr);
  const path = join(f.dir, "log.jsonl"), bytes = readFileSync(path, "utf8"), rows = bytes.trim().split("\n").map((line) => JSON.parse(line));
  assert.deepEqual(rows.slice(-2).map((r) => r.requestId), ["source-cli-business", "source-cli-business"]);
  for (const [type, requestId] of [["note", "source-cli-business"], ["question", "INVALID request"]]) {
    const invalid = f.run("project", "log", "P001", "--type", type!, "--request-id", requestId!, "--msg", "합성 잘못된 호출");
    assert.equal(invalid.status, 1, invalid.stdout + invalid.stderr); assert.match(invalid.stderr, /requestId/); assert.equal(readFileSync(path, "utf8"), bytes);
  }
  const stats = f.run("project", "stats", "P001", "--json"); assert.equal(stats.status, 0, stats.stderr); const data = JSON.parse(stats.stdout);
  assert.equal(data.eventCounts.questions, 1); assert.equal(data.eventCounts.answers, 1);
  assert.equal(data.team, undefined);
  assert.deepEqual(rows.slice(-2).map(({ type, by, to }) => [type, by, to ?? null]), [
    ["question", "agent", "coordinator"], ["answer", "coordinator", null],
  ]);
});
