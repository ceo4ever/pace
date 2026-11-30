import test from "node:test";
import assert from "node:assert/strict";
import { chmodSync, existsSync, linkSync, mkdirSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { AgentError, normalizeResult, type Executor } from "../src/agent/contract.ts";
import { verifyCommand } from "../src/agent/verify-cli.ts";
import { acquireLock, appendLedger, lineDiff, parseVerdict, readLedger, textHash, type LedgerEntry, type ReviewEntry } from "../src/agent/review-log.ts";
import { reviewHash } from "../src/project/pre-review.ts";
import { runPace, scopedReviewFixture, tempDir } from "./helpers.ts";

/** 받은 프롬프트를 기록하고 정해진 결과를 차례로 돌려주는 가짜 codex 실행기 */
function harness() {
  const dir = tempDir("pace-rl-");
  const target = join(dir, "TASK.md");
  const prompts: string[] = [];
  const replies: string[] = [];
  const out: string[] = [];
  const executor: Executor = {
    agent: "codex", mode: "p",
    capabilities: { models: true, effort: true, systemPrompt: false, resume: false, writeAccess: true },
    async run(request) {
      prompts.push(request.prompt);
      return normalizeResult(request, { text: replies.shift() ?? "x\nfail", provider: "openai", model: "gpt-6", sessionId: "sess-123" }, { durationMs: 1, enforcement: "fake" });
    },
  };
  let available = true;
  const deps = { executors: () => (available ? [executor] : []), write: (t: string) => out.push(t) };
  const set = (text: string) => writeFileSync(target, text);
  const verify = async (reply: string, extra: string[] = []) => {
    replies.push(reply);
    out.length = 0;
    const code = await verifyCommand(["--author-agent", "claude", "--kind", "task", "--target", target, "--purpose", "목적", ...extra], deps);
    return { code, json: JSON.parse(out.join("")) };
  };
  const ledger = (): LedgerEntry[] => (existsSync(join(dir, "REVIEW-LOG.jsonl")) ? readFileSync(join(dir, "REVIEW-LOG.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l)) : []);
  return { dir, target, prompts, verify, ledger, set, offline: () => { available = false; } };
}

const FIRST = /이전 지적과 그 대응 문서는 받거나 읽지 않는다/;
const REREVIEW = /판정 범위: 직전 검토의 blocking이 해소됐는지/;
const POST_REREVIEW = /재검토\(구현 후 묶음 점검\)/;
/** 구현 후 reviewer 대상은 diff다 — 한 줄 바꾼 최소 패치 */
const diffOf = (line: string) => `diff --git a/src/x.ts b/src/x.ts\n--- a/src/x.ts\n+++ b/src/x.ts\n@@ -1 +1 @@\n-old\n+${line}\n`;

test("general review recommends a troubleshooter only on the second valid failure", async () => {
  const h = harness();
  h.set("initial");
  const first = await h.verify("F1 [blocking] example\nfail");
  assert.equal(first.json.troubleshooterSignals, undefined);
  h.set("first change");
  const second = await h.verify("F2 [blocking] example\nfail");
  assert.deepEqual(second.json.troubleshooterSignals, [{
    kind: "review_failures", unit: { kind: "artifact", ref: "TASK.md" },
    evidence: [first.json.review.record, second.json.review.record],
  }]);
  assert.equal(h.ledger().filter((row) => row.type === "review").length, 2);
  h.set("second change");
  const third = await h.verify("F3 [blocking] example\nfail");
  assert.equal(third.json.troubleshooterSignals, undefined);
  assert.equal(third.code, 0);
  assert.equal(third.json.escalation, undefined);
  const offline = harness();
  offline.set("offline");
  offline.offline();
  assert.equal((await offline.verify("unavailable")).json.troubleshooterSignals, undefined);
});

function scopedHarness() {
  const dir = tempDir("pace-scoped-review-");
  const task = join(dir, "projects/P013_review/tasks/T01_review");
  const backlog = join(dir, "backlogs/BL261126_01_review");
  mkdirSync(join(task, "evidence"), { recursive: true });
  mkdirSync(backlog, { recursive: true });
  writeFileSync(join(task, "TASK.md"), "합성 검토 조건과 관측 기준\n");
  writeFileSync(join(backlog, "BACKLOG.md"), "합성 백로그의 수용 기준\n");
  const prompts: string[] = [];
  const review = async (target: string, reply: string, kind = "goal", provider = "openai", wait?: () => Promise<void>, extra: string[] = []) => {
    const executor: Executor = {
      agent: provider === "openai" ? "codex" : "claude", mode: "p",
      capabilities: { models: true, effort: true, systemPrompt: false, resume: false, writeAccess: true },
      async run(request) {
        prompts.push(request.prompt);
        await wait?.();
        return normalizeResult(request, { text: scopedReviewFixture(request.prompt, reply), provider, outputTokens: 23 }, { durationMs: 17, enforcement: "fake" });
      },
    };
    const output: string[] = [];
    const code = await verifyCommand(["--author-agent", provider === "openai" ? "claude" : "codex", "--target", target, "--purpose", "목적", "--kind", kind, ...extra], {
      executors: () => [executor], write: (text) => output.push(text),
    });
    return { code, json: JSON.parse(output.join("")) };
  };
  return { task, backlog, prompts, review };
}

test("verify reports the repeated file area after an inconclusive review", async () => {
  const h = scopedHarness();
  writeFileSync(join(h.task, "TASK.md"), "## 기준\n\n| # | 완료 기준 |\n|---|---|\n| T-1 | 입력 검증 |\n| T-2 | 기록 보존 |\n");
  const target = join(h.task, "evidence/implementation.patch");
  const raw = (id: string, line: number, complete: boolean) => [
    "```pace-review", JSON.stringify({
      version: 2, findings: [{
        id, severity: "should_fix", category: "boundary", location: `src/codec.ts:${line}`,
        scenario: "유효하지 않은 값을 거부하지 않는다", reproduction: "검증 시험에 빈 값을 준다",
        confidence: "high", impact: "goal", criterion: null, safety_path: null,
      }, ...(complete ? [{
        id: "F8", severity: "blocking", category: "state", location: "src/storage.ts:5",
        scenario: "기존 기록을 지운다", reproduction: "두 기록을 보존하는 고정 시험 실행",
        confidence: "high", impact: "data_loss", criterion: null, safety_path: null,
      }] : [])],
      criteria: complete ? [] : null,
    }), "```", "fail",
  ].join("\n");
  const patch = (value: string) => `diff --git a/src/codec.ts b/src/codec.ts\n--- a/src/codec.ts\n+++ b/src/codec.ts\n@@ -12 +12 @@\n-original\n+${value}\n`;
  writeFileSync(target, patch("first edit"));
  const before = await h.review(target, raw("F1", 12, false));
  assert.equal(before.json.review.verdict, "unknown");
  assert.equal(before.json.troubleshooterSignals, undefined);
  writeFileSync(target, patch("second edit"));
  const after = await h.review(target, raw("F7", 16, true));
  assert.equal(after.json.review.verdict, "fail");
  assert.deepEqual(after.json.troubleshooterSignals, ["recurring_area", "superficial_fix"].map((kind) => ({
    kind, unit: { kind: "task", ref: "T01_review/post" }, file: "src/codec.ts",
    evidence: [before.json.review.record, after.json.review.record],
  })));
  const records = readLedger(target).filter((entry) => entry.type === "review");
  assert.deepEqual(records.map((item) => item.verdict), ["unknown", "fail"]);
  assert.ok(records.every((item) => !Object.hasOwn(item, "troubleshooterSignals")));
  writeFileSync(join(h.task, "evidence", after.json.review.record), "{}");
  writeFileSync(target, patch("change following a damaged record"));
  const damaged = await h.review(target, raw("F9", 16, true));
  assert.equal(damaged.code, 2);
  assert.equal(damaged.json.troubleshooterSignals, undefined);
});

test("같은 태스크의 두 원장에 대한 검토를 직렬화한다", async () => {
  const h = scopedHarness();
  const first = join(h.task, "change.patch"), second = join(h.task, "evidence/change.patch");
  writeFileSync(first, diffOf("첫 대상"));
  writeFileSync(second, diffOf("다른 대상"));
  await h.review(first, "pass");
  const started = Promise.withResolvers<void>(), resume = Promise.withResolvers<void>();
  const inFlight = h.review(second, "pass", "goal", "openai", async () => {
    started.resolve();
    await resume.promise;
  });
  await started.promise;
  try {
    const concurrent = await h.review(first, "never");
    assert.equal(concurrent.code, 2);
    assert.match(concurrent.json.error.message, /진행 중/);
  } finally {
    resume.resolve();
  }
  assert.equal((await inFlight).code, 0);
  assert.equal((await h.review(first, "pass")).code, 0);
  assert.equal(h.prompts.length, 3);
});

test("P013 T01: 교차 검토 미실행과 실행된 B1 폴백은 각 호출·판정에 반영한다", async () => {
  const h = scopedHarness();
  const plan = join(h.task, "TASK.md"); writeFileSync(plan, "계획\n");
  const args = ["--author-agent", "codex", "--target", plan, "--purpose", "목적"];
  const out: string[] = [];
  const same: Executor = {
    agent: "codex", mode: "p",
    capabilities: { models: true, effort: true, systemPrompt: false, resume: false, writeAccess: true },
    async run(request) {
      return normalizeResult(request, { text: scopedReviewFixture(request.prompt, "pass"), provider: "openai", inputTokens: 0 }, { durationMs: 1, enforcement: "fake" });
    },
  };
  const deps = { executors: () => [same], write: (t: string) => out.push(t) };
  assert.equal(await verifyCommand(args, deps), 10);
  assert.equal(await verifyCommand([...args, "--allow-same-provider"], deps), 0);
  const result = JSON.parse(out[1]!);
  assert.equal(result.cross, false);
  assert.equal(result.review.verdict, "pass");
  assert.deepEqual(readLedger(plan).map(({ type }) => type), ["call", "call", "format", "review"]);
  assert.deepEqual(result.result.usage, { input_tokens: 0, output_tokens: null });
});

test("P013 T01: 사전 검토의 v2 구조 누락은 호출 전에 알린다", async () => {
  const h = scopedHarness();
  const plan = join(h.task, "TASK.md");
  writeFileSync(plan, "- TASK 형식: v2\n## 목적\n안전한 처리\n");
  const structural = await h.review(plan, "never");
  assert.equal(structural.code, 2);
  assert.match(structural.json.error.message, /증명 범위/);
  assert.equal(h.prompts.length, 0);
  assert.deepEqual(readLedger(plan), []);
  writeFileSync(plan, "- TASK 형식: v2\n## 증명 범위\n- 판정 주체: 자동 테스트\n- 구현 후 reviewer: 필요 — 시험 고정본\n## 목적\n안전한 처리\n## 기준\n| T-1 | 안전 출력 확인 |\n");
  const first = await h.review(plan, "pass");
  assert.equal(first.code, 0);
  assert.equal(first.json.review.rereview_of, null);
  assert.match(h.prompts[0]!, FIRST);
});

test("P013 T01: 옛 구조 전용 판정은 이후 전체 검토의 기준점이 되지 않는다", async () => {
  const h = scopedHarness();
  const plan = join(h.task, "TASK.md");
  const snapshot = "- TASK 형식: v2\n## 목적\n안전한 처리\n";
  const text = "F1 [blocking] 증명 범위 누락\nfail";
  const record = "review-records/R1.json";
  const entry: ReviewEntry = {
    type: "review", at: "2026-01-01", kind: "task", target: "TASK.md", hash: reviewHash(snapshot),
    verdict: "fail", verifier: "codex", provider: "openai", rereview_of: null, record, result_hash: textHash(text),
  };
  mkdirSync(join(h.task, "review-records"));
  writeFileSync(join(h.task, record), JSON.stringify({ review: { snapshot }, result: { text } }));
  writeFileSync(join(h.task, "REVIEW-LOG.jsonl"), JSON.stringify(entry) + "\n");
  writeFileSync(plan, "- TASK 형식: v2\n## 증명 범위\n- 판정 주체: 자동 테스트\n- 구현 후 reviewer: 필요 — 시험 고정본\n## 목적\n안전한 처리\n## 기준\n| T-1 | 안전 출력 확인 |\n");
  const full = await h.review(plan, "F1 [blocking] 안전 누락\nfail", "task");
  assert.equal(full.code, 0);
  assert.equal(full.json.review.rereview_of, null);
  writeFileSync(plan, readFileSync(plan, "utf8") + "안전 기준 보완\n");
  const narrow = await h.review(plan, "pass", "task");
  assert.equal(narrow.code, 0);
  assert.equal(narrow.json.review.rereview_of, "review-records/R2.json");
  assert.match(h.prompts.at(-1)!, REREVIEW);

  const post = join(h.task, "evidence/TASK.md");
  mkdirSync(join(h.task, "evidence/review-records"));
  writeFileSync(join(h.task, "evidence", record), JSON.stringify({ review: { snapshot }, result: { text } }));
  writeFileSync(join(h.task, "evidence/REVIEW-LOG.jsonl"), JSON.stringify(entry) + "\n");
  writeFileSync(post, diffOf("구현 후 변경"));
  const postFull = await h.review(post, "pass", "goal");
  assert.equal(postFull.code, 0);
  assert.equal(postFull.json.review.rereview_of, null, "옛 구조 전용 판정은 구현 후 전체 판정 자리도 소비하지 않는다");
});

test("옛 결정은 주체와 기록을 보존하고 새 검토를 막지 않는다", async () => {
  for (const by of ["pm", "user", undefined] as const) {
    const h = harness();
    h.set("v1");
    await h.verify("첫 검토\nfail");
    appendLedger(h.target, { type: "decision", at: "", target: "TASK.md", choice: "수정", summary: "옛 기록",
      file: "decision.md", by });
    const full = await h.verify("pass");
    assert.equal(full.code, 0);
    assert.equal(full.json.last_decision_by, by ?? "unknown");
    assert.equal(full.json.review.rereview_of, null);
    assert.doesNotMatch(h.prompts.at(-1)!, REREVIEW);
    const path = join(h.dir, "REVIEW-LOG.jsonl");
    const rows = h.ledger().map((row) => row.type === "decision" ? { ...row, by: "admin" } : row);
    writeFileSync(path, rows.map((row) => JSON.stringify(row)).join("\n") + "\n");
    assert.throws(() => readLedger(h.target), /손상/);
  }
});

test('v2 구조 누락을 채운 뒤에는 억제됐던 목적·안전까지 전체 검토한다', async () => {
  const h = harness();
  h.set('- TASK 형식: v2\n## 목적\n안전한 처리\n');
  await h.verify('F1 [blocking] 증명 범위 누락\nfail');
  h.set('- TASK 형식: v2\n## 증명 범위\n- 판정 주체: 자동 테스트\n## 목적\n안전한 처리\n');
  const full = await h.verify('F1 [blocking] 안전 누락\nfail');
  assert.equal(full.json.review.rereview_of, null);
  assert.doesNotMatch(h.prompts.at(-1)!, REREVIEW);
  h.set(readFileSync(h.target, 'utf8') + '\n안전 기준 보완\n');
  const narrow = await h.verify('안전 보완 확인\npass');
  assert.equal(narrow.json.review.rereview_of, 'review-records/R2.json');
  assert.match(h.prompts.at(-1)!, REREVIEW);
});

test("S-1 직전 fail이면 원장 기준점의 원문·바뀐 줄로 재검토하고 원장·기록을 남긴다", async () => {
  const h = harness();
  h.set("# T\n- 상태: 진행\n기준 A\n접근 X\n");
  const r1 = await h.verify("F1 [blocking] 기준 A가 모호\nfail");
  assert.equal(r1.code, 0);
  assert.match(h.prompts[0]!, FIRST);
  assert.doesNotMatch(h.prompts[0]!, REREVIEW);
  h.set("# T\n- 상태: 진행\n기준 A2\n접근 X\n");
  const r2 = await h.verify("해소\nfail");
  assert.equal(r2.code, 0);
  const p = h.prompts[1]!;
  assert.match(p, REREVIEW);
  assert.match(p, /## 직전 검토 원문\nF1 \[blocking\] 기준 A가 모호/);
  assert.match(p, /- 기준 A\n\+ 기준 A2/);
  assert.doesNotMatch(p, FIRST, "1단계 문구 없음");
  assert.doesNotMatch(p, /이 호출만으로 두 단계가 실행됐다고 주장하지 않는다/);
  assert.match(p, /작성자 마감·자체 판정·지적 대응 문서는 받거나 읽지 않는다/, "작성자 자료 제한 유지");
  assert.match(p, /노출 범위에 직전 검토 원문/);
  const l = h.ledger() as ReviewEntry[];
  assert.deepEqual(l.map((e) => [e.type, e.verdict, e.rereview_of, e.record]), [["review", "fail", null, "review-records/R1.json"], ["review", "fail", "review-records/R1.json", "review-records/R2.json"]]);
  assert.deepEqual(readdirSync(join(h.dir, "review-records")).sort(), ["R1.json", "R2.json"]);
  const rec = JSON.parse(readFileSync(join(h.dir, "review-records/R2.json"), "utf8"));
  assert.equal(rec.review.snapshot, "# T\n- 상태: 진행\n기준 A2\n접근 X\n");
  assert.equal(rec.result.session_id, null, "기록에 세션 ID를 남기지 않는다(가짜 실행기는 sess-123을 돌려준다)");
  assert.ok(!readFileSync(join(h.dir, "review-records/R2.json"), "utf8").includes("sess-123"));
  assert.ok(!readFileSync(join(h.dir, "REVIEW-LOG.jsonl"), "utf8").includes("sess-123"));
  assert.equal(r2.json.review.rereview_of, "review-records/R1.json");
});

test("S-2 기준점은 구간의 가장 최근 fail — unknown은 건너뛴다", async () => {
  const a = harness();
  a.set("v1\n"); await a.verify("A1\nfail");
  a.set("v2\n"); await a.verify("A2\nfail");
  a.set("v3\n"); await a.verify("A3\nfail");
  assert.match(a.prompts[2]!, /## 직전 검토 원문\nA2/);
  assert.match(a.prompts[2]!, /- v2\n\+ v3/);
  assert.equal((a.ledger()[2] as ReviewEntry).rereview_of, "review-records/R2.json");

  const b = harness();
  b.set("v1\n"); await b.verify("B1\nfail");
  b.set("v2\n"); const u = await b.verify("판정 없음\nrevise");
  assert.equal(u.json.review.verdict, "unknown");
  assert.match(u.json.warning, /unknown/);
  b.set("v3\n"); await b.verify("B3\nfail");
  assert.match(b.prompts[2]!, /## 직전 검토 원문\nB1/);
  assert.match(b.prompts[2]!, /- v1\n\+ v3/);
  assert.equal((b.ledger()[2] as ReviewEntry).rereview_of, "review-records/R1.json");
});

test("S-3 대상 무변경은 알리고 기록 삭제·변조는 거부한다", async () => {
  const h = harness();
  h.set("v1\n"); await h.verify("x\nfail");
  const same = await h.verify("판정 미확인");
  assert.equal(same.code, 0); assert.match(same.json.warning, /바뀌지 않았다/);
  const n = h.prompts.length;
  h.set("v2\n");
  const recFile = join(h.dir, "review-records/R1.json");
  const saved = readFileSync(recFile, "utf8");
  const tampered = JSON.parse(saved); tampered.review.snapshot = "다른 내용\n";
  writeFileSync(recFile, JSON.stringify(tampered));
  const bad = await h.verify("z\nfail");
  assert.equal(bad.code, 2); assert.match(bad.json.error.message, /원장과 맞지 않는다/);
  const textTampered = JSON.parse(saved); textTampered.result.text = "바꾼 검토 원문\nfail";
  writeFileSync(recFile, JSON.stringify(textTampered));
  const bad2 = await h.verify("z\nfail");
  assert.equal(bad2.code, 2, "검토 원문 교체도 거부"); assert.match(bad2.json.error.message, /원장과 맞지 않는다/);
  rmSync(recFile);
  const gone = await h.verify("z\nfail");
  assert.equal(gone.code, 2); assert.match(gone.json.error.message, /기록 파일이 없다/);
  assert.equal(h.prompts.length, n, "실행기 호출 없음");
  assert.equal(h.ledger().length, 2, "원장 불변");
});

test("S-4 판정 파싱: 마지막 비어 있지 않은 줄 pass·fail, 그 밖은 unknown", async () => {
  assert.equal(parseVerdict("본문\n\npass\n"), "pass");
  assert.equal(parseVerdict("본문\n**fail**"), "fail");
  assert.equal(parseVerdict("본문\nrevise"), "unknown");
  const h = harness();
  h.set("v1\n");
  const r = await h.verify("좋다\npass");
  assert.equal(r.json.review.verdict, "pass");
  assert.equal(r.json.warning, undefined);
});

test("S-7 손상 원장·잠금이 있으면 실행하지 않고, 원장 기록 실패는 종료 2로 알린다", async () => {
  const h = harness();
  h.set("v1\n");
  writeFileSync(join(h.dir, "REVIEW-LOG.jsonl"), "{깨진 줄\n");
  const broken = await h.verify("x\nfail");
  assert.equal(broken.code, 2); assert.match(broken.json.error.message, /손상.*:1/);
  for (const line of [JSON.stringify({ type: "memo", target: "TASK.md", at: "" }), JSON.stringify({ type: "decision", target: "TASK.md", at: "" })]) {
    writeFileSync(join(h.dir, "REVIEW-LOG.jsonl"), line + "\n");
    const r = await h.verify("x\nfail");
    assert.equal(r.code, 2, "알 수 없는 종류·필수 필드 없는 항목은 손상"); assert.match(r.json.error.message, /손상.*:1/);
  }
  rmSync(join(h.dir, "REVIEW-LOG.jsonl"));
  mkdirSync(join(h.dir, "review-records")); writeFileSync(join(h.dir, "review-records/R1.json"), "{깨짐");
  const orphan = await h.verify("x\nfail");
  assert.equal(orphan.code, 2, "읽을 수 없는 고아 기록은 멈춘다"); assert.match(orphan.json.error.message, /원장에 없는 검토 기록을 읽을 수 없다/);
  assert.equal(h.prompts.length, 0);
  rmSync(join(h.dir, "review-records"), { recursive: true });
  // 남은 잠금: 살아 있는 PID면 진행 중, 없는 PID면 치우고 진행
  writeFileSync(join(h.dir, "REVIEW-LOG.lock"), String(process.pid));
  assert.equal((await h.verify("x\nfail")).code, 2, "살아 있는 프로세스의 잠금");
  writeFileSync(join(h.dir, "REVIEW-LOG.lock"), "2147483646");
  const staleRun = await h.verify("x\nfail");
  assert.equal(staleRun.code, 0, "죽은 프로세스의 잠금은 치운다");
  assert.ok(!existsSync(join(h.dir, "REVIEW-LOG.lock")));
  rmSync(join(h.dir, "review-records"), { recursive: true }); rmSync(join(h.dir, "REVIEW-LOG.jsonl"));
  const runs = h.prompts.length;
  writeFileSync(join(h.dir, "REVIEW-LOG.lock"), "");
  const locked = await h.verify("x\nfail");
  assert.equal(locked.code, 2); assert.match(locked.json.error.message, /진행 중/);
  assert.equal(h.prompts.length, runs);
  rmSync(join(h.dir, "REVIEW-LOG.lock"));
  if (process.platform !== "win32") {
    mkdirSync(join(h.dir, "REVIEW-LOG.jsonl")); // 파일 자리에 폴더 — 읽기 단계에서 멈춘다
    const unreadable = await h.verify("x\nfail");
    assert.equal(unreadable.code, 2); assert.match(unreadable.json.error.message, /읽을 수 없다/);
    assert.equal(h.prompts.length, runs);
    rmSync(join(h.dir, "REVIEW-LOG.jsonl"), { recursive: true });
    writeFileSync(join(h.dir, "REVIEW-LOG.jsonl"), "");
    chmodSync(join(h.dir, "REVIEW-LOG.jsonl"), 0o444); // 읽기는 되고 덧붙이기는 실패
    const fail = await h.verify("x\nfail");
    chmodSync(join(h.dir, "REVIEW-LOG.jsonl"), 0o644);
    assert.equal(fail.code, 2); assert.match(fail.json.error.message, /원장 기록에 실패/);
    assert.ok(!existsSync(join(h.dir, "REVIEW-LOG.lock")), "실패해도 잠금을 푼다");
  }
});

test("S-9 --out이 대상·원장 경로면 실행하지 않는다", async () => {
  const h = harness();
  h.set("v1\n");
  mkdirSync(join(h.dir, "review-records"), { recursive: true });
  for (const out of [h.target, join(h.dir, "REVIEW-LOG.jsonl"), join(h.dir, "REVIEW-LOG.lock"), join(h.dir, "review-records", "R1.json")]) {
    const r = await h.verify("x\nfail", ["--out", out]);
    assert.equal(r.code, 2);
  }
  assert.equal(h.prompts.length, 0);
  assert.ok(!existsSync(join(h.dir, "REVIEW-LOG.lock")), "잠금 경로 --out 거부 뒤 잠금이 남지 않는다");
  rmSync(join(h.dir, "review-records"), { recursive: true });
  const extra = join(h.dir, "copy.json");
  await h.verify("x\nfail", ["--out", extra]);
  assert.equal(JSON.parse(readFileSync(extra, "utf8")).review.verdict, "fail", "--out은 추가 사본");
});

test("S-9d 미실행(종료 10)은 원장에 적지 않고 --out에 사유를 남긴다", async () => {
  const h = harness();
  h.set("v1\n"); h.offline();
  const out = join(h.dir, "copy.json");
  const r = await h.verify("x\nfail", ["--out", out]);
  assert.equal(r.code, 10);
  assert.ok(!existsSync(join(h.dir, "REVIEW-LOG.jsonl")), "원장 없음");
  assert.ok(!existsSync(join(h.dir, "review-records")), "기록 없음");
  assert.match(readFileSync(out, "utf8"), /교차 검증 미실행/);
});

test("S-9e 링크 별칭으로 열어도 같은 원장을 쓴다", async () => {
  if (process.platform === "win32") return;
  const h = harness();
  h.set("v1\n"); await h.verify("a\nfail"); h.set("v2\n"); await h.verify("b\nfail"); h.set("v3\n"); await h.verify("c\nfail");
  const other = tempDir("pace-rl-alias-");
  const alias = join(other, "ALIAS.md"); symlinkSync(h.target, alias);
  {
    const r = await verifyCommand(["--author-agent", "claude", "--target", alias, "--purpose", "목적"], { executors: () => [], write: () => {} });
    assert.equal(r, 10, "별칭으로도 동일한 원장으로 재검토를 시도한다");
    assert.equal(h.ledger().length, 3);
  }
  assert.ok(!existsSync(join(other, "REVIEW-LOG.jsonl")));
});

test("S-9f 쓰기 오류는 종료 2, --out 사본은 원장 확정 뒤에만, 쓰기는 rename 교체라 링크·하드링크 너머를 고치지 않는다", async () => {
  if (process.platform === "win32") return;
  const h = harness();
  h.set("v1\n");
  // 링크 --out
  const real = join(h.dir, "real.json"); writeFileSync(real, "{}");
  const link = join(h.dir, "link.json"); symlinkSync(real, link);
  // 쓰기는 rename 교체 — 링크·하드링크 --out이어도 너머의 파일 내용은 바뀌지 않는다
  const hard = join(h.dir, "hard.json"); linkSync(h.target, hard);
  const viaLink = await h.verify("x\nfail", ["--out", link]);
  assert.equal(viaLink.code, 0);
  assert.equal(readFileSync(real, "utf8"), "{}", "링크 너머 파일 불변");
  h.set("v1b\n");
  const recHard = join(h.dir, "rec-hard.json"); linkSync(join(h.dir, "review-records/R1.json"), recHard);
  const recBefore = readFileSync(join(h.dir, "review-records/R1.json"), "utf8");
  await h.verify("y\nfail", ["--out", recHard]);
  assert.equal(readFileSync(join(h.dir, "review-records/R1.json"), "utf8"), recBefore, "기록 하드링크 --out도 기록 불변");
  h.set("v1c\n");
  const viaHard = await h.verify("z\nfail", ["--out", hard]);
  assert.equal(viaHard.code, 0, "실제로 --out 사본을 쓰는 경로");
  assert.equal(readFileSync(h.target, "utf8"), "v1c\n", "대상 하드링크 --out도 대상 불변");
  for (const p of [hard, recHard, link]) rmSync(p, { force: true });
  rmSync(join(h.dir, "review-records"), { recursive: true, force: true }); rmSync(join(h.dir, "REVIEW-LOG.jsonl"), { force: true });
  const calls0 = h.prompts.length;
  // 원장 덧붙이기 실패 → --out 사본을 쓰지 않는다
  writeFileSync(join(h.dir, "REVIEW-LOG.jsonl"), ""); chmodSync(join(h.dir, "REVIEW-LOG.jsonl"), 0o444);
  const out = join(h.dir, "copy.json");
  const failed = await h.verify("x\nfail", ["--out", out]);
  chmodSync(join(h.dir, "REVIEW-LOG.jsonl"), 0o644);
  assert.equal(failed.code, 2);
  assert.ok(!existsSync(out), "원장 확정 전에는 --out 사본이 없다");
  assert.equal(h.prompts.length, calls0 + 1);
  rmSync(join(h.dir, "review-records"), { recursive: true, force: true });
  // 기록 자리 쓰기 실패 → 종료 2, 실행기 호출 없음
  const calls = h.prompts.length;
  mkdirSync(join(h.dir, "review-records")); chmodSync(join(h.dir, "review-records"), 0o555);
  const noRecord = await h.verify("x\nfail");
  chmodSync(join(h.dir, "review-records"), 0o755);
  assert.equal(noRecord.code, 2); assert.match(noRecord.json.error.message, /기록 자리/);
  assert.equal(h.prompts.length, calls);
  // 잠금 생성 실패(폴더 쓰기 불가) → 종료 2
  chmodSync(h.dir, 0o555);
  const noLock = await h.verify("x\nfail");
  chmodSync(h.dir, 0o755);
  assert.equal(noLock.code, 2); assert.match(noLock.json.error.message, /잠금을 만들 수 없다/);
});

test("S-9h 실행기 오류·미실행 --out 쓰기 오류·너무 큰 변경", async () => {
  const h = harness();
  h.set("v1\n");
  // 실행기가 오류로 끝나면 기록 자리를 치우고 그 오류 코드로 끝난다
  const boom: Executor = { agent: "codex", mode: "p", capabilities: { models: true, effort: true, systemPrompt: false, resume: false, writeAccess: true }, async run() { throw new AgentError("agent_failed", "실패"); } };
  const out: string[] = [];
  const code = await verifyCommand(["--author-agent", "claude", "--target", h.target, "--purpose", "목적"], { executors: () => [boom], write: (t) => out.push(t) });
  assert.equal(code, 7);
  assert.ok(!existsSync(join(h.dir, "review-records")), "기록 자리 정리");
  assert.equal(h.ledger().length, 0);
  // 미실행 경로의 --out 쓰기 오류는 종료 2
  if (process.platform !== "win32") {
    const ro = join(h.dir, "ro"); mkdirSync(ro); chmodSync(ro, 0o555);
    h.offline();
    const r = await h.verify("x\nfail", ["--out", join(ro, "o.json")]);
    chmodSync(ro, 0o755);
    assert.equal(r.code, 2);
  }
  // 아주 크게 바뀌어도 막다른 길 없이 재검토한다(거친 비교로 바뀐 구간을 통째로 준다)
  const g = harness();
  g.set(["머리", ...Array.from({ length: 2100 }, (_, i) => "a" + i), "꼬리"].join("\n")); await g.verify("x\nfail");
  g.set(["머리", ...Array.from({ length: 2100 }, (_, i) => "b" + i), "꼬리"].join("\n"));
  const big = await g.verify("y\nfail");
  assert.equal(big.code, 0);
  assert.match(g.prompts[1]!, REREVIEW);
  assert.match(g.prompts[1]!, /  머리\n- a0\n- a1/);
  assert.match(g.prompts[1]!, /\+ b2099\n  꼬리/);
});

test("S-9i 일반 대상의 중단 복구는 원장에 남고 재검토 기준점에서 빠진다", async () => {
  const h = harness();
  h.set("v1\n"); await h.verify("A1\nfail");
  h.set("v2\n"); await h.verify("A2\nfail");
  // 세 번째 검토가 실행 중 중단돼 pending만 남은 상황
  writeFileSync(join(h.dir, "review-records/R3.json"), JSON.stringify({ pending: true, review: { target: "TASK.md", hash: "x" } }));
  h.set("v3\n");
  const r = await h.verify("never");
  assert.equal(r.code, 0);
  assert.match(r.json.recovered[0], /R3\.json\(TASK\.md\): 실행 중 중단/);
  const l = h.ledger() as ReviewEntry[];
  assert.equal(l.length, 4); assert.equal(l[2]!.interrupted, true); assert.equal(l[2]!.verdict, "fail");
  assert.equal(h.prompts.length, 3);
  assert.equal(r.json.review.rereview_of, "review-records/R2.json");
  // 판정 있는 기록의 복구와, 중단 항목이 기준점에서 빠지는지
  const k = harness();
  k.set("v1\n"); await k.verify("K1\nfail");
  const rec = JSON.parse(readFileSync(join(k.dir, "review-records/R1.json"), "utf8"));
  writeFileSync(join(k.dir, "REVIEW-LOG.jsonl"), ""); // 원장 추가가 끊긴 상황
  writeFileSync(join(k.dir, "review-records/R2.json"), JSON.stringify({ pending: true, review: { target: "TASK.md", hash: "y" } }));
  k.set("v2\n");
  const r2 = await k.verify("K3\nfail");
  assert.equal(r2.code, 0);
  assert.equal(r2.json.recovered.length, 2);
  const kl = k.ledger() as ReviewEntry[];
  assert.deepEqual(kl.map((e) => [e.record, e.verdict, e.interrupted ?? false]), [["review-records/R1.json", "fail", false], ["review-records/R2.json", "fail", true], ["review-records/R3.json", "fail", false]]);
  assert.equal(kl[2]!.rereview_of, "review-records/R1.json", "중단 항목은 기준점이 되지 않는다");
  assert.match(k.prompts.at(-1)!, /## 직전 검토 원문\nK1/);
  void rec;
});

test("S-9k 자동 복구는 기록을 검증한다: 위조 판정은 fail(중단)으로, 맞는 pass·unknown은 그 판정과 rereview_of로, 번호 순으로", async () => {
  // 원문의 판정과 맞지 않는 고아 pass는 유효한 판정으로 복구하지 않는다
  const h = harness();
  h.set("v1\n"); await h.verify("a\nfail"); h.set("v2\n"); await h.verify("b\nfail"); h.set("v3\n"); await h.verify("c\nfail");
  writeFileSync(join(h.dir, "review-records/R4.json"), JSON.stringify({ result: { text: "…\nfail" }, review: { verdict: "pass", hash: "", snapshot: "" } }));
  const forged = await h.verify("x\nfail");
  assert.equal(forged.code, 0);
  assert.equal(forged.json.review.rereview_of, "review-records/R3.json");
  assert.match(forged.json.recovered[0], /서로 맞지 않는다/);
  assert.equal((h.ledger().at(-2) as ReviewEntry).interrupted, true);
  // 맞는 기록은 그 판정(pass·unknown)과 rereview_of로, 여러 개면 번호 순
  const k = harness();
  k.set("v1\n"); await k.verify("K1\nfail");
  k.set("v2\n"); await k.verify("K2\nrevise");
  k.set("v3\n"); await k.verify("K3\npass");
  const recs = [1, 2, 3].map((n) => readFileSync(join(k.dir, `review-records/R${n}.json`), "utf8"));
  rmSync(join(k.dir, "review-records"), { recursive: true }); mkdirSync(join(k.dir, "review-records"));
  // R1→R9, R2→R10, R3→R11로 옮겨 사전순과 번호순이 다르게
  const order = [[recs[0]!, 9], [recs[1]!, 10], [recs[2]!, 11]] as const;
  for (const [text, n] of order) writeFileSync(join(k.dir, `review-records/R${n}.json`), text.replace(/review-records\/R1\.json/g, "review-records/R9.json"));
  writeFileSync(join(k.dir, "REVIEW-LOG.jsonl"), "");
  k.set("v4\n");
  const r = await k.verify("K4\nfail");
  assert.equal(r.code, 0);
  const kl = k.ledger() as ReviewEntry[];
  assert.deepEqual(kl.slice(0, 3).map((e) => [e.record, e.verdict, e.interrupted ?? false]), [["review-records/R9.json", "fail", false], ["review-records/R10.json", "unknown", false], ["review-records/R11.json", "pass", false]]);
  assert.equal(kl[1]!.rereview_of, "review-records/R9.json", "복구 항목의 rereview_of 보존");
  assert.equal(kl[3]!.rereview_of, null, "pass 뒤라 처음 검토");
});

test("옛 외부 검토의 고아 판정은 원문과 지문이 맞아도 중단으로 복구한다", async (t) => {
  for (const marker of ["source", "stale", "frozen_digest"] as const) {
    await t.test(marker, async () => {
      const h = harness();
      const snapshot = "v1\n";
      const reply = "synthetic old review\npass";
      const record = "review-records/R1.json";
      const callId = "synthetic-old-call";
      h.set(snapshot);
      mkdirSync(join(h.dir, "review-records"));
      writeFileSync(join(h.dir, record), JSON.stringify({
        ...(marker === "source" ? { source: "external" } : {}),
        result: { text: reply },
        review: {
          target: "TASK.md", kind: "task", call_id: callId,
          hash: reviewHash(snapshot), snapshot, verdict: "pass",
          ...(marker === "stale" ? { stale: true } : {}),
        },
      }));
      if (marker === "frozen_digest") {
        writeFileSync(join(h.dir, "REVIEW-LOG.jsonl"), JSON.stringify({
          type: "call", at: "2026-01-01T00:00:00Z", target: "TASK.md",
          kind: "task", call_id: callId, frozen_digest: textHash(reply),
        }) + "\n");
      }

      const result = await h.verify("synthetic new review\nfail");
      assert.equal(result.code, 0, JSON.stringify(result.json));
      assert.match(result.json.recovered[0], /R1\.json.*중단/);
      const recovered = readLedger(h.target).find((entry) => entry.type === "review" && entry.record === record);
      assert.equal(recovered?.type, "review");
      assert.equal(recovered.verdict, "fail");
      assert.equal(recovered.interrupted, true);
      assert.equal(result.json.review.rereview_of, null);
    });
  }
});

test("S-9l 원장 검증·잠금 PID·판정 구분자", async () => {
  const h = harness();
  h.set("v1\n");
  const bad = { type: "review", at: "", kind: "task", target: "TASK.md", hash: "h", verdict: "pass", verifier: "x", provider: null, rereview_of: null, record: "review-records/R1.json", result_hash: "0".repeat(64), interrupted: true };
  writeFileSync(join(h.dir, "REVIEW-LOG.jsonl"), JSON.stringify(bad) + "\n");
  assert.equal((await h.verify("x\nfail")).code, 2, "interrupted는 fail만");
  rmSync(join(h.dir, "REVIEW-LOG.jsonl"));
  // 실행 중 잠금 파일에는 이 프로세스 PID가 있다
  let lockText = "";
  const peek: Executor = { agent: "codex", mode: "p", capabilities: { models: true, effort: true, systemPrompt: false, resume: false, writeAccess: true }, async run(request) { lockText = readFileSync(join(h.dir, "REVIEW-LOG.lock"), "utf8"); return normalizeResult(request, { text: "x\nfail", provider: "openai", model: "gpt-6" }, { durationMs: 1, enforcement: "fake" }); } };
  await verifyCommand(["--author-agent", "claude", "--target", h.target, "--purpose", "목적"], { executors: () => [peek], write: () => {} });
  assert.equal(lockText, String(process.pid));
  // 살아 있지만 권한이 없는 프로세스(EPERM)는 진행 중으로 본다 — PID 1
  if (process.platform !== "win32" && process.getuid?.() !== 0) {
    writeFileSync(join(h.dir, "REVIEW-LOG.lock"), "1");
    h.set("v2\n");
    assert.equal((await h.verify("y\nfail")).code, 2, "PID 1 잠금은 남은 잠금이 아니다");
    rmSync(join(h.dir, "REVIEW-LOG.lock"));
  }
  assert.equal(parseVerdict("본문\nx|fail"), "unknown");
  // 미실행(종료 10) 출력에도 복구 안내가 붙는다
  const g = harness();
  g.set("v1\n"); mkdirSync(join(g.dir, "review-records"));
  writeFileSync(join(g.dir, "review-records/R1.json"), JSON.stringify({ pending: true, review: { target: "TASK.md", hash: "z" } }));
  g.offline();
  const nr = await g.verify("x\nfail");
  assert.equal(nr.code, 10); assert.match(nr.json.recovered[0], /R1\.json/);
});

test("S-9j 판정 단어 변형·대소문자만 다른 --out", async () => {
  assert.equal(parseVerdict("본문\n판정: fail"), "fail");
  assert.equal(parseVerdict("본문\n**판정: PASS**"), "pass");
  assert.equal(parseVerdict("본문\nfailure"), "unknown");
  const h = harness();
  h.set("v1\n");
  const r = await h.verify("x\nfail", ["--out", join(h.dir, "review-log.JSONL")]);
  assert.equal(r.code, 2, "대소문자만 다른 원장 경로");
  assert.equal(h.prompts.length, 0);
});

test("옛 무효 기록은 해당 대상의 판정을 재검토 기준점에서 제외한다", async () => {
  const h = harness();
  h.set("v1\n");
  const first = await h.verify("a\nfail");
  const record = first.json.review.record;
  appendLedger(h.target, { type: "void", at: "", target: "OTHER.md", record, summary: "다른 대상", file: "void.md" });
  const second = await h.verify("b\nfail");
  assert.equal(second.json.review.rereview_of, record);
  appendLedger(h.target, { type: "void", at: "", target: "TASK.md", record: second.json.review.record, summary: "도구 오류", file: "void.md" });
  const third = await h.verify("c\npass");
  assert.equal(third.json.review.rereview_of, record);
  assert.equal(h.ledger().filter((row) => row.type === "void").length, 2);
});

test("S-9o 중단 복구는 기록의 대상에 귀속한다(같은 폴더의 다른 대상)", async () => {
  const h = harness();
  h.set("v1\n"); mkdirSync(join(h.dir, "review-records"));
  // 구현 diff 검토가 중단돼 남은 pending
  writeFileSync(join(h.dir, "review-records/R1.json"), JSON.stringify({ pending: true, review: { target: "impl-diff.patch", hash: "d" } }));
  const r = await h.verify("A1\nfail");
  assert.equal(r.code, 0);
  assert.match(r.json.recovered[0], /R1\.json\(impl-diff\.patch\)/);
  const l = h.ledger() as ReviewEntry[];
  assert.deepEqual(l.map((e) => [e.target, e.verdict, e.interrupted ?? false]), [["impl-diff.patch", "fail", true], ["TASK.md", "fail", false]]);
  assert.equal(r.json.review.rereview_of, null, "TASK.md에는 다른 대상의 중단이 들어오지 않는다");
  // 다른 대상의 판정 있는 기록(pass)도 그 대상에 귀속 — 지금 대상의 구간을 초기화하지 않는다
  const k = harness();
  const other = join(k.dir, "impl-diff.patch"); writeFileSync(other, "d1\n");
  await verifyCommand(["--author-agent", "claude", "--target", other, "--purpose", "목적"], { executors: () => [{ agent: "codex", mode: "p", capabilities: { models: true, effort: true, systemPrompt: false, resume: false, writeAccess: true }, async run(request) { return normalizeResult(request, { text: "좋다\npass", provider: "openai", model: "gpt-6" }, { durationMs: 1, enforcement: "fake" }); } }], write: () => {} });
  writeFileSync(join(k.dir, "REVIEW-LOG.jsonl"), ""); // impl-diff의 pass 기록이 원장에서 끊긴 상황
  k.set("v1\n"); await k.verify("A\nfail"); k.set("v2\n"); await k.verify("B\nfail");
  k.set("v3\n"); const third = await k.verify("C\nfail");
  assert.equal(third.json.review.rereview_of, "review-records/R3.json", "다른 대상의 pass가 이 대상의 재검토 기준점을 끊지 않는다");
  const kl = k.ledger() as ReviewEntry[];
  assert.deepEqual([kl[0]!.target, kl[0]!.verdict], ["impl-diff.patch", "pass"]);
});

test("lineDiff는 바뀐 줄과 앞뒤 1줄 맥락만 낸다", () => {
  const d = lineDiff("a\nb\nc\nd\ne\nf\n", "a\nb\nC\nd\ne\nf\n");
  assert.equal(d, "  b\n- c\n+ C\n  d");
  assert.equal(lineDiff("x\n", "x\n"), "(바뀐 줄 없음)");
});


test("P017 T02 S-5: verify는 비-diff·헝크 없는 diff는 거부하고 같은 해시 fail은 알린다", async () => {
  const h = scopedHarness();
  const target = join(h.task, "evidence/impl.patch");
  const snapshot = () => {
    const records = join(h.task, "evidence/review-records");
    return JSON.stringify({ ledger: readLedger(target),
      records: existsSync(records) ? readdirSync(records).sort() : [], prompts: h.prompts.length });
  };
  const rejected = async (text: string, pattern: RegExp) => {
    writeFileSync(target, text);
    const before = snapshot();
    const result = await h.review(target, "F1 [blocking] 실행되면 안 된다\nfail");
    assert.equal(result.code, 2);
    assert.match(result.json.error.message, pattern);
    assert.equal(snapshot(), before, "실행기·호출 예약·고정 기록·원장이 그대로다");
  };
  const tester = /구현 후 reviewer 대상은 구현 diff다.*tester 경로\(`pace agent run`으로 tester 배정\)/;
  await rejected("# 결과 문서\n\n검증 결과를 정리했다.\n", tester);
  await rejected("diff --git a/a.ts b/a.ts\nrename from a.ts\nrename to b.ts\n", tester);
  await rejected("메모 한 줄\n" + diffOf("앞에 메모가 붙은 패치"), tester);
  // 루트 TASK.md는 계약 입력이라 --out으로 바꿔 끼우지 않는다
  writeFileSync(target, diffOf("첫 구현"));
  const contract = join(h.task, "TASK.md");
  writeFileSync(contract, "# 계약\n");
  const before = snapshot();
  const out = await h.review(target, "pass", "goal", "openai", undefined, ["--out", contract]);
  assert.equal(out.code, 2);
  assert.match(out.json.error.message, /태스크 계약/);
  assert.deepEqual([readFileSync(contract, "utf8"), snapshot()], ["# 계약\n", before]);

  writeFileSync(target, diffOf("첫 구현"));
  const failed = await h.review(target, "F1 [blocking] 재현\nfail");
  assert.deepEqual([failed.code, failed.json.review.verdict], [0, "fail"]);
  const same = await h.review(target, "F1 [blocking] 같은 재현\nfail");
  assert.deepEqual([same.code, same.json.ran, same.json.review.verdict, same.json.review.hash, same.json.review.rereview_of],
    [0, true, "fail", failed.json.review.hash, failed.json.review.record]);
  assert.match(same.json.warning, /직전 fail 검토\(review-records\/R1\.json\) 뒤 대상이 바뀌지 않았다/);
  const saved = JSON.parse(readFileSync(join(h.task, "evidence", same.json.review.record), "utf8"));
  assert.equal(saved.warning, same.json.warning);

  // 같은 이름·같은 바이트라도 다른 원장의 대상은 직전 fail 대상이 아니다
  const rootPatch = join(h.task, "impl.patch");
  writeFileSync(rootPatch, diffOf("첫 구현"));
  const other = await h.review(rootPatch, "pass");
  assert.deepEqual([other.code, other.json.review.verdict], [0, "pass"]);
  assert.equal(h.prompts.length, 3);
});
