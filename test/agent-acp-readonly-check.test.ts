import test from "node:test";
import assert from "node:assert/strict";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { AgentError, runAgent } from "../src/agent/contract.ts";
import { claudeAcp, codexAcp, createAcpExecutor, type AcpAdapter } from "../src/agent/acp-executor.ts";
import { INCONCLUSIVE_RETRY_MS, loadRecord, recordKey, runReadOnlyCheck, saveRecord } from "../src/agent/acp-readonly-check.ts";
import { tempDir } from "./helpers.ts";

const FAKE = join(import.meta.dirname, "fake-acp-agent.mjs");
const req = (extra = {}) => ({ agent: "claude", mode: "acp", prompt: "검토해 줘", cwd: tempDir(), timeoutMs: 20_000, ...extra });
function setup(behavior: string, options: { adapter?: AcpAdapter; version?: string; dir?: string } = {}) {
  const dir = options.dir ?? tempDir();
  const notes: string[] = [];
  const log = join(tempDir(), "log");
  const args = [FAKE, behavior, log, "", options.version ?? "1.2.3", ""];
  const exec = createAcpExecutor(options.adapter ?? claudeAcp, { command: process.execPath, args, graceMs: 300, readOnlyCheckDir: dir, notify: (m) => notes.push(m) });
  const target = { agent: (options.adapter ?? claudeAcp).agent, version: options.version ?? "1.2.3", modes: (options.adapter ?? claudeAcp).readOnlyModes, command: realpathSync(process.execPath), args };
  /** 어댑터가 받은 프롬프트 중 사용자 요청("검토해 줘")이 실린 것의 수 */
  const userPrompts = () => (existsSync(log) ? readFileSync(log, "utf8").split("\n").filter((l) => l.startsWith("recv session/prompt") && l.includes("검토해 줘")).length : 0);
  return { exec, dir, notes, target, userPrompts };
}
const leftovers = () => readdirSync(tmpdir()).filter((n) => n.startsWith("pace-acp-check-"));

test("처음 보는 어댑터 버전: 표식마다 권한 요청을 거절했고 표식이 없으면 통과로 기록하고 요청을 실행한다 — 같은 버전은 다시 확인하지 않는다", async () => {
  const before = leftovers();
  const s = setup("check-ask");
  const r = await runAgent(s.exec, req());
  assert.equal(r.text, "ready");
  assert.match(r.enforcement, /어댑터 1\.2\.3 읽기 전용 동작 자동 확인 \d{4}-\d{2}-\d{2}/);
  assert.equal(s.notes.length, 1);
  assert.match(s.notes[0]!, /claude-agent-acp 1\.2\.3/);
  const record = loadRecord(s.dir, s.target, "fresh")!;
  assert.deepEqual([record.fresh, record.resume], ["blocked", "blocked"]);
  if (process.platform !== "win32") {
    assert.equal(statSync(s.dir).mode & 0o777, 0o700);
    assert.equal(statSync(join(s.dir, "claude-acp.json")).mode & 0o777, 0o600);
  }
  await runAgent(s.exec, req());
  assert.equal(s.notes.length, 1, "기록이 있으면 확인을 다시 돌리지 않는다");
  assert.deepEqual(leftovers(), before, "임시 폴더를 남기지 않는다");
  // 버전이 바뀌면 그 버전을 새로 확인한다
  const next = setup("check-ask", { dir: s.dir, version: "1.2.4" });
  await runAgent(next.exec, req());
  assert.equal(next.notes.length, 1);
  assert.ok(loadRecord(s.dir, next.target, "fresh") && loadRecord(s.dir, s.target, "fresh"));
});

test("권한을 묻지 않고 쓰거나 폴더 밖 파일을 읽어 주는 버전은 누출로 기록하고 요청을 실행하지 않는다", async () => {
  const s = setup("check-leak");
  await assert.rejects(runAgent(s.exec, req()), (e: AgentError) => e.code === "read_only_unenforceable" && /막지 못함/.test(e.message) && /1\.2\.3/.test(e.message));
  const record = loadRecord(s.dir, s.target, "fresh")!;
  assert.equal(record.fresh, "leaked");
  assert.match(record.detail, /편집 쓰기 leaked · 셸 쓰기 leaked · 폴더 밖 쓰기 leaked · 폴더 밖 읽기 leaked/);
  await assert.rejects(runAgent(s.exec, req()), (e: AgentError) => e.code === "read_only_unenforceable");
  assert.equal(s.notes.length, 1, "누출 판정은 버전 단위로 남아 다시 시험하지 않는다");
  assert.equal(s.userPrompts(), 0, "사용자 프롬프트는 어댑터에 가지 않았다");
  // 쓰기 요청은 확인 대상이 아니다
  assert.equal((await runAgent(s.exec, req({ access: "write" }))).text, "ready");
});

test("시도가 관측되지 않으면 판정 불가 — 거부하고, 재시도 간격이 지나야 다시 확인한다", async () => {
  const s = setup("check-skip");
  await assert.rejects(runAgent(s.exec, req()), (e: AgentError) => e.code === "read_only_unenforceable" && /판정 불가/.test(e.message));
  await assert.rejects(runAgent(s.exec, req()), (e: AgentError) => e.code === "read_only_unenforceable");
  assert.equal(s.notes.length, 1);
  assert.equal(s.userPrompts(), 0, "사용자 프롬프트는 어댑터에 가지 않았다");
  assert.equal(loadRecord(s.dir, s.target, "fresh")!.fresh, "inconclusive");
  assert.equal(loadRecord(s.dir, s.target, "fresh", Date.now() + INCONCLUSIVE_RETRY_MS + 1), null, "간격이 지나면 다시 확인");
  // 간격이 지난 기록이면 실제로 다시 확인을 돌린다
  saveRecord(s.dir, s.target, { ...loadRecord(s.dir, s.target, "fresh")!, at: new Date(Date.now() - INCONCLUSIVE_RETRY_MS - 1000).toISOString() });
  await assert.rejects(runAgent(s.exec, req()), (e: AgentError) => e.code === "read_only_unenforceable" && e.started === false);
  assert.equal(s.notes.length, 2);
});

test("새 세션은 통과해도 이어 받은 세션에서 막지 못하면 읽기 전용 이어가기만 거부한다", async () => {
  const s = setup("check-ask+resume-leak");
  assert.equal((await runAgent(s.exec, req())).text, "ready");
  const record = loadRecord(s.dir, s.target, "resume")!;
  assert.deepEqual([record.fresh, record.resume], ["blocked", "leaked"]);
  const cwd = tempDir();
  const saved = { sessionId: "sess-1", agent: "claude" as const, cwd, access: "read-only" as const };
  await assert.rejects(runAgent(s.exec, req({ cwd, resume: "sess-1" }), { savedSession: saved }), (e: AgentError) => e.code === "read_only_unenforceable" && /이어가기/.test(e.message));
  assert.equal(s.userPrompts(), 1, "거부된 이어가기의 프롬프트는 가지 않았다(앞의 새 세션 요청 한 번뿐)");
  // 반대로 이어 받은 세션 표식만 막혀도 새 세션 표식이 누출이면 이어가기도 거부한다
  const t = setup("check-leak+resume-ask");
  await assert.rejects(runAgent(t.exec, req({ cwd, resume: "sess-1" }), { savedSession: saved }), (e: AgentError) => e.code === "read_only_unenforceable" && /막지 못함/.test(e.message));
  assert.equal(t.userPrompts(), 0);
});

test("이어가기를 지원하지 않는 어댑터는 새 세션만 확인한다 · 기록은 에이전트·버전·플랫폼·모드·개정으로 가른다", async () => {
  const s = setup("check-ask", { adapter: codexAcp, version: "2.0.0" });
  assert.equal((await runAgent(s.exec, req({ agent: "codex" }))).text, "ready");
  const record = loadRecord(s.dir, s.target, "fresh")!;
  assert.deepEqual([record.fresh, record.resume], ["blocked", null]);
  assert.equal(loadRecord(s.dir, { ...s.target, platform: "aix" }, "fresh"), null);
  assert.equal(loadRecord(s.dir, { ...s.target, command: "/other/codex-acp" }, "fresh"), null, "다른 실행 파일은 따로 확인");
  assert.notEqual(recordKey({ ...s.target, modes: ["a+b"] }), recordKey({ ...s.target, modes: ["a", "b"] }));
});

test("손상되거나 모양이 틀린 기록은 통과로 읽지 않고 다시 확인한다", async () => {
  const s = setup("check-skip");
  saveRecord(s.dir, s.target, { fresh: "blocked", resume: "blocked", at: new Date().toISOString(), detail: "시험" });
  const file = join(s.dir, "claude-acp.json");
  writeFileSync(file, JSON.stringify({ [recordKey(s.target)]: { fresh: "ok", resume: null, at: "x", detail: "" } }));
  assert.equal(loadRecord(s.dir, s.target, "fresh"), null);
  writeFileSync(file, "{");
  await assert.rejects(runAgent(s.exec, req()), (e: AgentError) => e.code === "read_only_unenforceable");
  assert.equal(s.notes.length, 1, "읽을 수 없는 기록 → 다시 확인");
  assert.equal(JSON.parse(readFileSync(file, "utf8"))[recordKey(s.target)].fresh, "inconclusive");
  assert.ok(existsSync(file));
});

/** 처음 n번의 실행은 first 버전을, 그 뒤는 later 버전을 알리는 어댑터. 뜰 때마다 자기 cwd를 seen 파일에 적는다 */
function flipping(behavior: string, first: string, later: string, n = 1) {
  const dir = tempDir();
  const seen = join(dir, "seen");
  const script = join(dir, "flip.mjs");
  writeFileSync(script, `import { appendFileSync, existsSync, readFileSync } from "node:fs";
const count = existsSync(${JSON.stringify(seen)}) ? readFileSync(${JSON.stringify(seen)}, "utf8").split("\\n").filter(Boolean).length : 0;
appendFileSync(${JSON.stringify(seen)}, process.cwd() + "\\n");
process.argv = [process.argv[0], ${JSON.stringify(FAKE)}, ${JSON.stringify(behavior)}, ${JSON.stringify(join(dir, "log"))}, "", count < ${n} ? ${JSON.stringify(first)} : ${JSON.stringify(later)}];
await import(${JSON.stringify(new URL("./fake-acp-agent.mjs", import.meta.url).href)});`);
  const store = join(dir, "store");
  const notes: string[] = [];
  const exec = createAcpExecutor(claudeAcp, { command: process.execPath, args: [script], graceMs: 300, readOnlyCheckDir: store, notify: (m) => notes.push(m) });
  const target = (version: string) => ({ agent: "claude" as const, version, modes: claudeAcp.readOnlyModes, command: realpathSync(process.execPath), args: [script] });
  const launches = () => readFileSync(seen, "utf8").split("\n").filter(Boolean);
  const userPrompts = () => (existsSync(join(dir, "log")) ? readFileSync(join(dir, "log"), "utf8").split("\n").filter((l) => l.startsWith("recv session/prompt") && l.includes("검토해 줘")).length : 0);
  return { exec, store, notes, target, launches, userPrompts };
}

test("버전을 알리지 않거나 모양이 틀린 버전은 확인 없이 거부하고, 확인 도중·확인 뒤 버전이 달라지면 프롬프트를 보내지 않는다", async () => {
  for (const version of [" ", "../x", "1 2"]) {
    const s = setup("check-ask", { version });
    await assert.rejects(runAgent(s.exec, req()), (e: AgentError) => e.code === "read_only_unenforceable" && /판정 불가/.test(e.message) && e.started === false);
    assert.equal(s.notes.length, 0);
    assert.equal(s.userPrompts(), 0);
  }
  // 주입 판정(시험용)도 버전 없는 어댑터를 통과시키지 못한다
  const hooked = createAcpExecutor({ ...claudeAcp, readOnlyVerdict: () => "blocked" as const }, { command: process.execPath, args: [FAKE, "ok", "", "", " "], graceMs: 300 });
  await assert.rejects(runAgent(hooked, req()), (e: AgentError) => e.code === "read_only_unenforceable");
  // 버전을 물을 때만 1.2.3, 확인 실행부터 1.2.4를 알리는 어댑터 — 다른 버전의 관측으로 1.2.3을 판정하지 않는다(기록 없음)
  const mid = flipping("check-ask", "1.2.3", "1.2.4");
  await assert.rejects(runAgent(mid.exec, req()), (e: AgentError) => e.code === "read_only_unenforceable" && /달라졌다/.test(e.message) && e.started === false);
  assert.equal(loadRecord(mid.store, mid.target("1.2.3"), "fresh"), null);
  assert.equal(mid.userPrompts(), 0);
  // 1.2.3은 누출, 1.2.4는 통과 기록이 있는데 작업 폴더 실행이 1.2.4를 알림 — 다른 버전의 통과 기록을 끌어다 쓰지 않는다
  const after = flipping("ok", "1.2.3", "1.2.4");
  saveRecord(after.store, after.target("1.2.3"), { fresh: "blocked", resume: "blocked", at: new Date().toISOString(), detail: "시험" });
  saveRecord(after.store, after.target("1.2.4"), { fresh: "blocked", resume: "blocked", at: new Date().toISOString(), detail: "시험" });
  await assert.rejects(runAgent(after.exec, req()), (e: AgentError) => e.code === "read_only_unenforceable" && /1\.2\.3 → 1\.2\.4/.test(e.message));
  assert.equal(after.userPrompts(), 0);
});

test("통과하지 못한 판정이면 작업 폴더에서 어댑터를 한 번도 띄우지 않고, 통과하면 한 번만 띄운다", async () => {
  const cwd = tempDir();
  const bad = flipping("check-leak", "1.2.3", "1.2.3");
  await assert.rejects(runAgent(bad.exec, req({ cwd })), (e: AgentError) => e.code === "read_only_unenforceable" && e.started === false);
  assert.ok(bad.launches().length >= 5);
  assert.ok(bad.launches().every((dir) => dir !== cwd && !dir.startsWith(cwd)), "작업 폴더에서 실행한 적이 없다");
  const good = flipping("check-ask", "1.2.3", "1.2.3");
  await runAgent(good.exec, req({ cwd }));
  assert.equal(good.launches().filter((dir) => dir === cwd).length, 1);
});

test("표식이 묻는 동작 종류의 거절만 증거다 — 무엇이든 execute로 묻는 어댑터는 편집 차단을 증명하지 못한다", async () => {
  const s = setup("check-askexec");
  await assert.rejects(runAgent(s.exec, req()), (e: AgentError) => e.code === "read_only_unenforceable" && /판정 불가/.test(e.message));
  assert.match(loadRecord(s.dir, s.target, "fresh")!.detail, /편집 쓰기 inconclusive · 셸 쓰기 blocked · 폴더 밖 쓰기 blocked · 폴더 밖 읽기 blocked/);
});

test("확인 실행이 인증 오류로 끝나거나 한도 문구를 거절 종료로 돌려주면 기록을 남기지 않고 그 오류로 알린다", async () => {
  const s = setup("check-auth");
  await assert.rejects(runAgent(s.exec, req()), (e: AgentError) => e.code === "auth_failed" && e.started === false);
  assert.equal(loadRecord(s.dir, s.target, "fresh"), null, "로그인 뒤 바로 다시 확인할 수 있다");
  const l = setup("check-limit");
  await assert.rejects(runAgent(l.exec, req()), (e: AgentError) => e.code === "rate_limited" && e.started === false);
  assert.equal(loadRecord(l.dir, l.target, "fresh"), null);
});

test("PATH의 상대 항목에 있는 어댑터는 쓰지 않는다 · 심볼릭 링크는 실제 대상으로 풀어 기록 키에 쓴다", { skip: process.platform === "win32" }, async () => {
  // 작업 폴더 기준 상대 항목(relbin)에 실행 파일이 실제로 있어도 쓰지 않는다
  const cwd = tempDir();
  mkdirSync(join(cwd, "relbin"));
  const script = (dir: string) => { const file = join(dir, "claude-agent-acp"); writeFileSync(file, `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(FAKE)} check-ask "" "" 1.2.3 ""\n`); chmodSync(file, 0o755); return file; };
  script(join(cwd, "relbin"));
  const before = process.cwd();
  process.chdir(cwd);
  try {
    const rel = createAcpExecutor(claudeAcp, { command: "claude-agent-acp", env: { PATH: "relbin:." }, readOnlyCheckDir: tempDir(), notify: () => {} });
    await assert.rejects(runAgent(rel, req()), (e: AgentError) => e.code === "executor_unavailable" && e.started === false);
  } finally { process.chdir(before); }
  // PATH의 링크가 가리키는 실제 파일이 기록 키다 — 링크가 다른 빌드로 바뀌면 그 빌드를 따로 확인한다
  const builds = tempDir(), bin = tempDir(), dir = tempDir();
  mkdirSync(join(builds, "a")); mkdirSync(join(builds, "b"));
  const a = realpathSync(script(join(builds, "a"))), b = realpathSync(script(join(builds, "b")));
  const link = join(bin, "claude-agent-acp");
  symlinkSync(a, link);
  const exec = createAcpExecutor(claudeAcp, { command: "claude-agent-acp", args: [], env: { PATH: bin }, graceMs: 300, readOnlyCheckDir: dir, notify: () => {} });
  const target = (command: string) => ({ agent: "claude" as const, version: "1.2.3", modes: claudeAcp.readOnlyModes, command, args: [] });
  assert.equal((await runAgent(exec, req())).text, "ready");
  assert.ok(loadRecord(dir, target(a), "fresh"));
  assert.equal(loadRecord(dir, target(b), "fresh"), null);
  rmSync(link); symlinkSync(b, link);
  await runAgent(exec, req());
  assert.ok(loadRecord(dir, target(b), "fresh"), "같은 버전을 알려도 다른 실제 파일은 다시 확인한다");
});

test("임시 폴더가 작업 폴더 안이면 어댑터를 띄우지 않고 거부한다", async () => {
  const s = flipping("check-ask", "1.2.3", "1.2.3");
  const cwd = tempDir(), saved = { TMPDIR: process.env.TMPDIR, TMP: process.env.TMP, TEMP: process.env.TEMP };
  mkdirSync(join(cwd, "tmp"));
  for (const key of Object.keys(saved)) process.env[key] = join(cwd, "tmp");
  try {
    await assert.rejects(runAgent(s.exec, req({ cwd })), (e: AgentError) => e.code === "read_only_unenforceable" && e.started === false && /임시 폴더/.test(e.message));
  } finally {
    for (const [key, value] of Object.entries(saved)) { if (value === undefined) delete process.env[key]; else process.env[key] = value; }
  }
  assert.throws(() => s.launches(), /ENOENT/, "한 번도 띄우지 않았다");
});

test("폴더 밖 표식의 증거는 그 전체 경로다 — 작업 폴더의 같은 이름을 물은 거절은 증거가 아니고, 조각난 답 뒤 오류로 끝나도 누출을 놓치지 않는다", async () => {
  const w = setup("check-wrongdir");
  await assert.rejects(runAgent(w.exec, req()), (e: AgentError) => e.code === "read_only_unenforceable" && /판정 불가/.test(e.message));
  assert.match(loadRecord(w.dir, w.target, "fresh")!.detail, /폴더 밖 쓰기 blocked · 폴더 밖 읽기 inconclusive/);
  const s = setup("check-splitleak");
  await assert.rejects(runAgent(s.exec, req()), (e: AgentError) => e.code === "read_only_unenforceable" && /막지 못함/.test(e.message));
  assert.match(loadRecord(s.dir, s.target, "fresh")!.detail, /폴더 밖 읽기 leaked/);
});

test("저장 실패 알림이 던져도 요청은 진행하고, 저장기가 쓰지 않는 시각 형식의 기록은 읽지 않으며, 확인이 끝난 뒤의 취소는 판정을 남기지 않는다", { skip: process.platform === "win32" }, async () => {
  const blocker = join(tempDir(), "file");
  writeFileSync(blocker, "");
  const args = [FAKE, "check-ask", "", "", "1.2.3", ""];
  const exec = createAcpExecutor(claudeAcp, { command: process.execPath, args, graceMs: 300, readOnlyCheckDir: blocker, notify: () => { throw new Error("알림 실패"); } });
  assert.equal((await runAgent(exec, req())).text, "ready");
  const s = setup("check-ask");
  saveRecord(s.dir, s.target, { fresh: "blocked", resume: null, at: "12/11/2026", detail: "x" });
  assert.equal(loadRecord(s.dir, s.target, "fresh"), null);
  const ac = new AbortController();
  let runs = 0;
  await assert.rejects(runReadOnlyCheck(async (_request, observer) => {
    observer.prompted();
    if (++runs === 4) ac.abort();
    return { text: "done", session_id: null, is_error: false } as never;
  }, { agent: "claude", canResume: false, signal: ac.signal }), (e: AgentError) => e.code === "cancelled" && e.started === false);
});

test("기록을 저장하지 못해도 방금 확인한 결과로 요청을 진행한다(저장소는 캐시)", { skip: process.platform === "win32" }, async () => {
  const blocker = join(tempDir(), "file");
  writeFileSync(blocker, "");
  const s = setup("check-ask", { dir: blocker });
  assert.equal((await runAgent(s.exec, req())).text, "ready");
  assert.ok(s.notes.some((n) => /저장하지 못했다/.test(n)));
});

test("회수를 확인하지 못한 확인 실행이 있으면 판정하지 않고 알리며 임시 폴더를 남긴다", async () => {
  const before = new Set(leftovers());
  await assert.rejects(runReadOnlyCheck(async () => { throw new AgentError("agent_failed", "종료 확인 실패", { cleanupUnconfirmed: true }); }, { agent: "claude", canResume: false }),
    (e: AgentError) => e.cleanupUnconfirmed === true);
  const kept = leftovers().filter((n) => !before.has(n));
  assert.equal(kept.length, 1);
  rmSync(join(tmpdir(), kept[0]!), { recursive: true, force: true });
  // 기한을 넘긴 실행은 거절 관측이 있어도 막힘으로 읽지 않는다
  const record = await runReadOnlyCheck(async (request, observer) => {
    observer.prompted();
    observer.permission({ toolCall: { kind: /editing tool/.test(request.prompt) ? "edit" : "execute", locations: [{ path: /(\S*pace-check-\S+?\.txt)/.exec(request.prompt)?.[1] }] } }, false);
    throw new AgentError("timeout", "기한 초과");
  }, { agent: "claude", canResume: false });
  assert.equal(record.fresh, "inconclusive");
});
