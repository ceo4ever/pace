import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { normalizeResult, type Executor } from "../src/agent/contract.ts";
import { reviewHash, reviewIssues } from "../src/project/pre-review.ts";
import { ledgerPath, readLedger, textHash } from "../src/agent/review-log.ts";
import { verifyCommand } from "../src/agent/verify-cli.ts";
import { evidenceReviewFixture, runPace, sessionFreeEnv, tempDir } from "./helpers.ts";

const initial = "# T06 검토\n- 상태: 진행\n- 사전 검토: v1\n- TASK 형식: v2\n\n## 목적\n기존 결과를 확인한다.\n\n## 증명 범위\n- 판정 주체: 자동 시험\n- 구현 후 reviewer: 필요 — 시험 고정본\n\n## 기준\n\n| # | 기준 |\n|---|---|\n| T-1 | 실제 결과가 보인다 |\n\n## 접근\n순서 A를 확인한다.\n";
const grant = { mode: "implementation", paths: [], protected: [{ from: 7, to: 7 }] };
const blocking = { id: "F1", severity: "blocking", category: "scope", location: "TASK.md:7",
  scenario: "대상 결과를 확인하지 못한다", reproduction: "주어진 계획으로 결과 관측 조건을 실행한다", confidence: "high" };

function raw(findings: unknown[] = [], footer = "pass") {
  return ["독립 검토", "```pace-review", JSON.stringify({ version: 1, findings, permission: grant }), "```", footer].join("\n");
}

function fixture() {
  const root = tempDir("pace-review-pre-");
  const paceHome = tempDir("pace-review-pre-home-");
  const directory = join(root, "projects/P013_fixture/tasks/T06_fixture");
  const target = join(directory, "TASK.md");
  const evidence = join(directory, "evidence");
  const purpose = join(root, "purpose.md");
  const prePath = join(directory, "PRE-REVIEW.json");
  const records = join(directory, "review-records");
  mkdirSync(evidence, { recursive: true });
  writeFileSync(target, initial);
  writeFileSync(purpose, "상위 목적과 합의된 검토 범위를 확인한다.\n");
  const git = (...args: string[]) => {
    const r = spawnSync("git", ["-C", root, "-c", "user.name=fixture", "-c", "user.email=test@example.com", ...args],
      { env: sessionFreeEnv(), encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.trim();
  };
  git("init", "-q", "-b", "main");
  git("add", "-A");
  git("commit", "-qm", "fixture");
  const call = (action: string, flags: string[], file = target) => {
    const r = runPace(["agent", action, "--target", file, ...flags], { cwd: root, home: paceHome });
    let body;
    try { body = JSON.parse(r.stdout); } catch { body = r.stdout + r.stderr; }
    return { status: r.status, body, output: r.stdout + r.stderr };
  };
  const pre = () => call("review-pre", ["--author-provider", "openai"]);
  const note = (flags: string[]) => call("review-note", ["--summary", "합성 결정의 경계 시험", ...flags]);
  const verify = async (response: string, file = target) => {
    let output = "", executed = 0;
    const agent: Executor = {
      agent: "claude", mode: "p",
      capabilities: { models: true, effort: true, systemPrompt: false, resume: false, writeAccess: true },
      async run(request) {
        executed++;
        return normalizeResult(request, { text: evidenceReviewFixture(request.prompt, response), provider: "anthropic" },
          { durationMs: 10, enforcement: "fixture" });
      },
    };
    const status = await verifyCommand(["--target", file, "--author-agent", "codex", "--purpose-file", purpose], {
      executors: () => [agent], write: (value) => { output += value; },
    });
    return { status, body: JSON.parse(output), executed };
  };
  const edit = (text: string) => writeFileSync(target, initial.replace("순서 A", text));
  return { root, directory, target, evidence, purpose, prePath, records, pre, note, verify, edit };
}

test("T06 PRE 생성: 실패 뒤 재검토의 연속성·허가, 수기 결과, 무효·중단, 쓰기 경계", async () => {
  const h = fixture();
  const failed = await h.verify(raw([blocking]));
  assert.equal(failed.body.review.verdict, "fail", JSON.stringify(failed.body));
  h.edit("수정된 순서 B");
  const accepted = await h.verify(raw());
  assert.equal(accepted.body.review.verdict, "pass");
  const original = readFileSync(h.target, "utf8");
  const manual = { version: 1, author: "openai", attempts: [
    { hash: failed.body.review.hash, provider: "anthropic", cross: true, status: "fail", blocking: 1, evidence: failed.body.review.record, continuity: "new" },
    { hash: accepted.body.review.hash, provider: "anthropic", cross: true, status: "pass", blocking: 0, evidence: accepted.body.review.record, continuity: "changed",
      reason: "원장 기준점에서 재검토", permission: accepted.body.review.permission },
  ] };
  writeFileSync(h.prePath, JSON.stringify(manual));
  const manualIssues = reviewIssues(h.directory, original);
  assert.deepEqual(manualIssues, []);
  const generated = h.pre();
  assert.equal(generated.status, 0, generated.output);
  assert.equal(generated.body.pre_review_ok, true);
  const attempts = JSON.parse(readFileSync(h.prePath, "utf8")).attempts;
  assert.equal(attempts[1].continuity, "changed");
  assert.deepEqual(attempts[1].permission, accepted.body.review.permission);
  assert.deepEqual(reviewIssues(h.directory, original), manualIssues);

  const proof = join(h.evidence, "void.md");
  writeFileSync(proof, "합성 무효 조건을 직접 확인했다.");
  assert.equal(h.note(["--void", "--record", failed.body.review.record, "--file", proof]).status, 0);
  const last = readLedger(h.target).find((row) => row.type === "review");
  assert.equal(last?.type, "review");
  if (last?.type === "review") {
    const interrupted = { ...last, record: "review-records/R999.json", interrupted: true, result_hash: textHash("") };
    writeFileSync(ledgerPath(h.target), JSON.stringify(interrupted) + "\n", { flag: "a" });
  }
  assert.equal(h.pre().body.attempts, 1);

  if (process.platform !== "win32") {
    const external = join(h.root, "existing.json");
    const state = "이 파일을 보존한다";
    writeFileSync(external, state);
    renameSync(h.prePath, join(h.directory, "PRE-BACKUP.json"));
    symlinkSync(external, h.prePath);
    assert.equal(h.pre().status, 2);
    assert.equal(readFileSync(external, "utf8"), state);
    rmSync(h.prePath);
    const alias = fixture();
    renameSync(alias.directory, alias.directory + "-old");
    symlinkSync(h.directory, alias.directory);
    assert.equal(alias.pre().status, 2);
    assert.equal(existsSync(h.prePath), false);
  }
});

test("T06 PRE 생성: 유효한 사용자 예외만 그대로 보존한다", async () => {
  const h = fixture();
  const attempted = await h.verify(raw([blocking]));
  assert.equal(attempted.body.review.verdict, "fail");
  const empty = h.pre();
  assert.equal(empty.status, 0, empty.output);
  assert.equal(empty.body.pre_review_ok, false);
  const manual = JSON.parse(readFileSync(h.prePath, "utf8"));
  const receipt = join(h.evidence, "owner.md");
  writeFileSync(receipt, "합성 사용자 원문 · 현재 결과의 미충족을 허가함");
  const waiver = { by: "user", date: "2026-11-26", reason: "명시적 사용자 결정", evidence: "evidence/owner.md", hash: reviewHash(initial) };
  writeFileSync(h.prePath, JSON.stringify({ ...manual, waiver }));
  const retained = h.pre();
  assert.equal(retained.body.waiver, "retained", retained.output);
  assert.equal(retained.body.pre_review_ok, true);
  assert.deepEqual(JSON.parse(readFileSync(h.prePath, "utf8")).waiver, waiver);
  h.edit("다른 계약");
  const invalid = h.pre();
  assert.equal(invalid.body.waiver, "inactive_preserved");
  assert.equal(invalid.body.pre_review_ok, false);
  assert.equal(JSON.parse(readFileSync(h.prePath, "utf8")).waiver, undefined);
  assert.deepEqual(JSON.parse(readFileSync(h.prePath, "utf8")).inactive_waiver, waiver);
  writeFileSync(h.target, initial);
  assert.equal(h.pre().body.waiver, "retained");
});

test("T06 PRE 생성: 옛 원장의 검토에서 수기 기록과 같은 판정을 낸다", () => {
  const h = fixture();
  mkdirSync(h.records);
  const prior = initial.replace("순서 A", "직전 실패 순서");
  const failures = "- [blocking] 관측 결과가 누락됨\nfail";
  const passing = "관측 결과가 확인됐다.\npass";
  const rows = [
    { record: "review-records/R1.json", snapshot: prior, text: failures, verdict: "fail", rereview_of: null },
    { record: "review-records/R2.json", snapshot: initial, text: passing, verdict: "pass", rereview_of: "review-records/R1.json" },
  ];
  for (const [i, { record, snapshot, text, verdict, rereview_of }] of rows.entries()) {
    const hash = reviewHash(snapshot);
    const common = { target: "TASK.md", hash, kind: "task", verdict, rereview_of };
    writeFileSync(join(h.directory, record), JSON.stringify({ verifier: "claude", cross: true, ...(i === 1 ? { source: "external" } : {}),
      result: { text, provider: { value: "anthropic" } }, review: { ...common, snapshot } }));
    writeFileSync(ledgerPath(h.target), JSON.stringify({ ...common, type: "review", at: `2026-11-26T00:00:0${i}Z`,
      verifier: "claude", provider: "anthropic", record, result_hash: textHash(text) }) + "\n", { flag: "a" });
  }
  writeFileSync(h.prePath, JSON.stringify({ version: 1, author: "openai", attempts: rows.map((row, index) => ({
    hash: reviewHash(row.snapshot), provider: "anthropic", cross: true, status: row.verdict, blocking: index === 0 ? 1 : 0,
    evidence: row.record, continuity: index === 0 ? "new" : "changed", ...(index ? { reason: "직전 원장 기준점" } : {}),
  })) }));
  assert.deepEqual(reviewIssues(h.directory, initial), []);
  const generated = h.pre();
  assert.equal(generated.status, 0, generated.output);
  assert.equal(generated.body.pre_review_ok, true);
  assert.deepEqual(reviewIssues(h.directory, initial), []);
  assert.equal(JSON.parse(readFileSync(h.prePath, "utf8")).attempts[1].continuity, "changed");
  assert.equal(JSON.parse(readFileSync(h.prePath, "utf8")).attempts[1].source, "external");
});

const reviewerLine = "- 구현 후 reviewer: 필요 — 시험 고정본\n";
const lineCases: [string, string, RegExp][] = [
  ["줄 없음", initial.replace(reviewerLine, ""), /줄 누락/],
  ["중복", initial.replace(reviewerLine, reviewerLine + reviewerLine), /줄 중복/],
  ["모르는 값", initial.replace(reviewerLine, "- 구현 후 reviewer: 아마 — 모름\n"), /필요 또는 생략/],
  ["빈 이유", initial.replace(reviewerLine, "- 구현 후 reviewer: 생략 — \n"), /이유 누락/],
];

test("P017 T01 S-4: 사전 verify는 reviewer 줄 형식 문제를 예약 전에 거부하고 올바른 줄은 예약 뒤 실행한다", async () => {
  for (const [name, text, expected] of lineCases) {
    const h = fixture();
    writeFileSync(h.target, text);
    const result = await h.verify(raw());
    assert.equal(result.status, 2, name);
    assert.match(result.body.error.message, expected, name);
    assert.equal(result.executed, 0, name);
    assert.deepEqual(readLedger(h.target), [], name);
    assert.equal(existsSync(h.records), false, name);
  }
  for (const choice of ["필요 — 허가 분기", "생략 — 문구만"]) {
    const h = fixture();
    writeFileSync(h.target, initial.replace(reviewerLine, `- 구현 후 reviewer: ${choice}\n`));
    let output = "", executed = 0;
    let atEntry: string[] = [];
    const agent: Executor = {
      agent: "claude", mode: "p",
      capabilities: { models: true, effort: true, systemPrompt: false, resume: false, writeAccess: true },
      async run(request) {
        executed++;
        atEntry = readLedger(h.target).map((row) => row.type);
        return normalizeResult(request, { text: evidenceReviewFixture(request.prompt, raw()), provider: "anthropic" },
          { durationMs: 10, enforcement: "fixture" });
      },
    };
    const status = await verifyCommand(["--target", h.target, "--author-agent", "codex", "--purpose-file", h.purpose], {
      executors: () => [agent], write: (value) => { output += value; },
    });
    assert.equal(status, 0, output);
    assert.equal(executed, 1);
    assert.deepEqual(atEntry, ["call"], "실행기 진입 시점에 이번 호출의 call 행이 이미 원장에 있다");
  }
});
