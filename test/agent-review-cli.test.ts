import test from "node:test";
import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, readFileSync, renameSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { normalizeResult, type Executor } from "../src/agent/contract.ts";
import { readLedger } from "../src/agent/review-log.ts";
import { verifyCommand } from "../src/agent/verify-cli.ts";
import { evidenceReviewFixture, runPace, tempDir } from "./helpers.ts";

const initial = "# T06 검토\n- 상태: 진행\n- TASK 형식: v2\n\n## 목적\n기존 결과를 확인한다.\n\n## 증명 범위\n- 판정 주체: 자동 시험\n- 구현 후 reviewer: 필요 — 시험 고정본\n\n## 기준\n\n| # | 기준 |\n|---|---|\n| T-1 | 실제 결과가 보인다 |\n\n## 접근\n순서 A를 확인한다.\n";
function raw() {
  return ["독립 검토", "```pace-review", JSON.stringify({ version: 1, findings: [] }), "```", "pass"].join("\n");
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
  const verify = async (response: string, extra: string[] = []) => {
    let output = "", executed = 0, prompt = "";
    const agent: Executor = {
      agent: "claude", mode: "p",
      capabilities: { models: true, effort: true, systemPrompt: false, resume: false, writeAccess: true },
      async run(request) {
        executed++;
        prompt = request.prompt;
        return normalizeResult(request, { text: evidenceReviewFixture(request.prompt, response), provider: "anthropic" },
          { durationMs: 10, enforcement: "fixture" });
      },
    };
    const status = await verifyCommand(["--target", target, "--author-agent", "codex", "--purpose-file", purpose, ...extra], {
      executors: () => [agent], write: (value) => { output += value; },
    });
    return { status, body: JSON.parse(output), executed, prompt };
  };
  return { root, paceHome, directory, target, evidence, purpose, prePath, records, verify };
}

test("제거한 검토 명령과 역할 적재 명령은 옛 기록을 읽거나 덮어쓰지 않는다", () => {
  const h = fixture();
  const reportDir = join(h.root, ".pace/team/verify");
  mkdirSync(reportDir, { recursive: true });
  const archive = [
    h.prePath, join(h.directory, "REVIEW-FOLLOWUPS.jsonl"), join(h.directory, "REVIEW-ESCALATION-pre.json"),
    join(reportDir, "reviewer.json"),
  ];
  archive.forEach((path, index) => writeFileSync(path, `archived-${index}\n`));
  const names = [["agent", "review-pre"], ["agent", "review-note"], ["team", "verify"]];
  const fixtureOption = ["--unexpected", "argument"].join("-");
  for (const args of names) {
    const result = runPace([...args, fixtureOption], { cwd: h.root, home: h.paceHome });
    assert.equal(result.status, 2);
    assert.ok(result.stderr.includes(`알 수 없는 명령: ${args.join(" ")}`));
    assert.ok(!(result.stdout + result.stderr).includes(fixtureOption));
  }
  const help = runPace(["--help"], { cwd: h.root, home: h.paceHome });
  assert.equal(help.status, 0);
  for (const args of names) assert.ok(!help.stdout.includes(args.join(" ")));
  assert.deepEqual(archive.map((path) => readFileSync(path, "utf8")), archive.map((_, index) => `archived-${index}\n`));
});

test("verify의 --out으로 옛 검토 기록을 덮어쓸 수 없다", async () => {
  const h = fixture();
  for (const name of ["PRE-REVIEW.json", "REVIEW-APPLIED.json", "REVIEW-FOLLOWUPS.jsonl", "REVIEW-ESCALATION-pre.json"]) {
    const path = join(h.directory, name);
    writeFileSync(path, "archived record\n");
    const result = await h.verify(raw(), ["--out", path]);
    assert.equal(result.status, 2);
    assert.equal(result.executed, 0);
    assert.equal(readFileSync(path, "utf8"), "archived record\n");
  }
  assert.deepEqual(readLedger(h.target), []);
});

test("사전 verify는 NUL이나 손상된 UTF-8을 실행과 기록 전에 거부한다", async () => {
  for (const bytes of [[0], [0xc3, 0x28]]) {
    const h = fixture();
    writeFileSync(h.target, Buffer.concat([Buffer.from(initial), Buffer.from(bytes)]));
    const result = await h.verify(raw());
    assert.equal(result.status, 2);
    assert.match(result.body.error.message, /UTF-8/);
    assert.equal(result.executed, 0);
    assert.deepEqual(readLedger(h.target), []);
    assert.equal(existsSync(h.records), false);
  }
});

test("BL261127_02의 옛 상위 한정 통과는 일반 재검토의 기준으로 쓰지 않는다", async () => {
  const h = fixture();
  const archive = new URL("../backlogs/BL261127_02_프로젝트_대시보드와_E2E_시나리오_뷰어/", import.meta.url);
  const backlog = join(h.root, "backlogs/BL261127_02_fixture");
  cpSync(archive, backlog, { recursive: true });
  const result = await h.verify(raw(), ["--target", join(backlog, "BACKLOG.md")]);
  assert.equal(result.status, 0);
  assert.equal(result.body.review.rereview_of, "review-records/R4.json");
  assert.ok(!result.prompt.includes("직전 판정은 pass였다"));
});

test("P017 T02의 옛 owner 전체 판정은 보안 지적을 재검토에 전달한다", async () => {
  const h = fixture();
  const archive = new URL("../projects/P017_261128_구현_후_검증_tester·reviewer_역할_분리/tasks/T02_사후_reviewer_묶음_점검_판정/", import.meta.url);
  cpSync(archive, h.directory, { recursive: true });
  const result = await h.verify(raw());
  assert.equal(result.status, 0);
  assert.equal(result.body.review.rereview_of, "review-records/R5.json");
  assert.ok(result.prompt.includes("TASK.md:67"));
});

test("재검토는 링크가 된 이전 판정 기록을 읽거나 덮어쓰지 않는다", { skip: process.platform === "win32" }, async () => {
  const h = fixture();
  assert.equal((await h.verify(raw())).status, 0);
  const before = readLedger(h.target);
  const record = join(h.records, "R1.json");
  const original = join(h.root, "archived-review.json");
  renameSync(record, original);
  const archived = readFileSync(original);
  symlinkSync(original, record);
  const result = await h.verify(raw());
  assert.equal(result.status, 2);
  assert.equal(result.executed, 0);
  assert.deepEqual(readLedger(h.target), before);
  assert.deepEqual(readFileSync(original), archived);
});

const reviewerLine = "- 구현 후 reviewer: 필요 — 시험 고정본\n";
const lineCases: [string, string, RegExp][] = [
  ["줄 없음", initial.replace(reviewerLine, ""), /줄 누락/],
  ["중복", initial.replace(reviewerLine, reviewerLine + reviewerLine), /줄 중복/],
  ["모르는 값", initial.replace(reviewerLine, "- 구현 후 reviewer: 아마 — 모름\n"), /필요 또는 생략/],
  ["빈 이유", initial.replace(reviewerLine, "- 구현 후 reviewer: 생략 — \n"), /이유 누락/],
];

test("P017 T01 S-4: 사전 verify는 reviewer 줄 형식을 확인하고 올바른 줄이면 호출을 기록한 뒤 실행한다", async () => {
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
