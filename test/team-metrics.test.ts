import { assertTeamFinishInputs, checkedFinishTarget, writeTeamFinish } from "../src/project/team-finish.ts";
import { readEvents, recordEvent, reviewMessageData } from "../src/project/event-log.ts";
import { collectStats, recordMetric } from "../src/project/metrics.ts";
import { generateDashboard } from "../src/project/dashboard.ts";
import { rebuildBrainIndex } from "../src/project/brain.ts";
import { rebuildMemoryIndex } from "../src/memory/memory.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, symlinkSync, unlinkSync, chmodSync, mkdirSync, readdirSync, readFileSync, writeFileSync, renameSync } from "node:fs";
import { basename, dirname, join, normalize } from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { inputHash, InputSnapshot } from "../src/core/input-snapshot.ts";
import { registerProtectedSource } from "./source-protection-fixture.ts";
import { runPace, sessionFreeEnv, tempDir } from "./helpers.ts";

function fixture(check: string | null = "true", security = "true") {
  const root = tempDir("pace-team-metrics-"), home = tempDir("pace-team-metrics-home-");
  const git = (...args: string[]) => spawnSync("git", ["-C", root, ...args], { encoding: "utf8", env: sessionFreeEnv() });
  assert.equal(git("init", "-q", "-b", "main").status, 0);
  assert.equal(git("config", "user.name", "SyntheticFixture").status, 0); assert.equal(git("config", "user.email", "fixture@example.invalid").status, 0);
  const checkLine = check === null ? "" : `- 검사: \`${check}\`\n`;
  mkdirSync(join(root, "docs")); writeFileSync(join(root, "docs/README.md"), `# Fixture\n\n## 환경\n\n${checkLine}- 보안 검사: \`${security}\`\n`);
  assert.equal(git("add", "-A").status, 0); assert.equal(git("commit", "-qm", "fixture").status, 0);
  const run = (...args: string[]) => runPace(args, { cwd: root, home }); assert.equal(run("project", "new", "마감 합성").status, 0);
  const dir = join(root, "projects", readdirSync(join(root, "projects")).find((p) => p.startsWith("P001_"))!);
  writeFileSync(join(dir, "log.jsonl"), ""); // Explicit empty collection; missing and corrupt sources have separate negative cases.
  return { root, home, dir, run, git };
}

function mergeFixture(check: string | null = "true", security = "true", prepare?: (f: ReturnType<typeof fixture>) => void) {
  const f = fixture(check, security);
  prepare?.(f);
  const started = f.run("project", "start", "P001", "--agent", "codex", "--no-launch"); assert.equal(started.status, 0, started.stderr);
  const worktree = f.git("worktree", "list", "--porcelain").stdout.split(/\r?\n/)
    .filter((line) => line.startsWith("worktree ")).map((line) => line.slice(9))
    .find((path) => normalize(path) !== normalize(f.root))!;
  const run = (...args: string[]) => runPace(args, { cwd: worktree, home: f.home });
  const dir = join(worktree, "projects", basename(f.dir));
  const path = join(dir, "PROJECT.md"); writeFileSync(path, readFileSync(path, "utf8").replace(/\| P-1 \| <!--.*?--> \| <!--.*?--> \|/, "| P-1 | 합성 병합 | 시험 |"));
  writeFileSync(join(dir, "PROJECT-CLOSE.md"), "# 합성 마감\n\n## 기준 대조\n\n| # | 결과 | 증거 |\n|---|---|---|\n| P-1 | 통과 | 합성 병합 검증 |\n\n## 보안\n\ntrue 실행\n\n## 정본 반영\n\n| 정본 | 반영 | 비고 |\n|---|---|---|\n| `docs/README.md` | 해당 없음 | 합성 |\n\n## 지표\n\n[지표](METRICS.md)\n\n합성 구간의 병합 후 집계를 확인한다.\n");
  assert.equal(f.git("-C", worktree, "add", "-A").status, 0); assert.equal(f.git("-C", worktree, "commit", "-qm", "synthetic-merge-window").status, 0);
  const reviewed = (message: string, ...paths: string[]) => {
    const added = f.git("-C", worktree, "add", "--", ...paths);
    assert.equal(added.status, 0, added.stderr);
    const committed = f.git("-C", worktree, "commit", "-qm", message);
    assert.equal(committed.status, 0, committed.stderr);
  };
  return { f, worktree, run, dir, reviewed };
}

for (const phase of ["check", "security"]) for (const stage of [true, false]) test(`R25 ${phase} 명령이 바꾼 자료를 거부하고 보존한다 (staged=${stage})`, () => {
  const { f, worktree, run, dir } = mergeFixture(phase === "check" ? "node check.mjs" : "true", phase === "security" ? "node check.mjs" : "true");
  writeFileSync(join(worktree, "outside.txt"), "synthetic-before");
  writeFileSync(join(worktree, "check.mjs"), `import {writeFileSync} from "node:fs"; import {execFileSync} from "node:child_process"; writeFileSync("outside.txt","synthetic-after"); ${stage ? 'execFileSync("git",["add","--","outside.txt"]);' : ""}
`);
  assert.equal(f.git("-C", worktree, "add", "-A").status, 0); assert.equal(f.git("-C", worktree, "commit", "-qm", "synthetic-check-side-effect").status, 0);
  const head = f.git("-C", worktree, "rev-parse", "HEAD").stdout;
  const finish = run("project", "finish", "P001"); assert.notEqual(finish.status, 0); assert.match(finish.stdout + finish.stderr, phase === "check" ? /검사 뒤 staged\/unstaged/ : /보안 검사\/의존성 감사 뒤 자료/);
  assert.equal(f.git("-C", worktree, "rev-parse", "HEAD").stdout, head); assert.equal(f.git("-C", worktree, "show", "HEAD:outside.txt").stdout, "synthetic-before");
  assert.equal(f.git("-C", worktree, "show", ":outside.txt").stdout, stage ? "synthetic-after" : "synthetic-before");
  assert.equal(readFileSync(join(worktree, "outside.txt"), "utf8"), "synthetic-after");
  assert.ok(!readdirSync(dir).includes("TEAM-FINISH.json"));
});
test("R25 집계에 읽힌 ignored TASK-CLOSE는 검사 후보에 포함되어야 한다", () => {
  const { f, worktree, run, dir, reviewed } = mergeFixture();
  const path = join(dir, "tasks/T99_synthetic/TASK-CLOSE.md");
  const rel = `projects/${basename(dir)}/tasks/T99_synthetic/TASK-CLOSE.md`;
  const ignore = join(worktree, ".gitignore");
  const close = "## 리뷰\n\nblocking 2\n\n## 남긴 것\n\n없음\n";
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, close);
  writeFileSync(ignore, `/${rel}\n`);
  reviewed("synthetic-ignore-task-close", ignore);
  const git = (...args: string[]) => f.git("-C", worktree, ...args);
  const before = git("rev-parse", "HEAD").stdout;
  const held = run("project", "finish", "P001");
  assert.notEqual(held.status, 0, held.stdout + held.stderr);
  assert.match(held.stdout + held.stderr, /Git 인덱스에 없다.*TASK-CLOSE/);
  assert.equal(git("rev-parse", "HEAD").stdout, before);
  assert.equal(readFileSync(path, "utf8"), close);
  assert.equal(git("ls-files", "--", rel).stdout, "");
  assert.equal(git("add", "-f", "--", rel).status, 0);
  reviewed("synthetic-record-task-close", join(dir, "log.jsonl"));
  const finished = run("project", "finish", "P001");
  assert.equal(finished.status, 0, finished.stdout + finished.stderr);
});

for (const [phase, flag] of [["check", "--assume-unchanged"], ["security", "--skip-worktree"]] as const) {
  test(`R25 ${phase}의 숨긴 파일·인덱스 변경도 거부하고 보존한다`, () => {
    const { f, worktree, run, dir, reviewed } = mergeFixture(phase === "check" ? "node check.mjs" : "true", phase === "security" ? "node check.mjs" : "true");
    writeFileSync(join(worktree, "tracked.txt"), "reviewed text");
    writeFileSync(join(worktree, "check.mjs"), `import {writeFileSync} from "node:fs"; import {execFileSync} from "node:child_process"; execFileSync("git",["update-index",${JSON.stringify(flag)},"tracked.txt"]); writeFileSync("tracked.txt","local edit");`);
    reviewed("hidden inspection input", "tracked.txt", "check.mjs");
    const git = (...args: string[]) => f.git("-C", worktree, ...args);
    const head = git("rev-parse", "HEAD").stdout;
    const finish = run("project", "finish", "P001");
    assert.notEqual(finish.status, 0, finish.stdout + finish.stderr);
    assert.match(finish.stdout + finish.stderr, phase === "check" ? /검사 뒤 staged\/unstaged/ : /보안 검사\/의존성 감사 뒤 자료/);
    assert.equal(git("rev-parse", "HEAD").stdout, head);
    assert.match(git("ls-files", "-v", "tracked.txt").stdout, /^[hS] /);
    assert.equal(git("show", ":tracked.txt").stdout, "reviewed text");
    assert.equal(readFileSync(join(worktree, "tracked.txt"), "utf8"), "local edit");
    assert.equal(existsSync(join(dir, "TEAM-FINISH.json")), false);
  });
}

test("마감은 손상된 사건 로그를 보존하고 검사 후보를 봉인하지 않는다", () => {
  const { f, worktree, run, dir, reviewed } = mergeFixture();
  const log = join(dir, "log.jsonl"), damaged = readFileSync(log, "utf8") + "{incomplete\n";
  writeFileSync(log, damaged);
  reviewed("damaged event fixture", log);
  const before = f.git("-C", worktree, "rev-parse", "HEAD").stdout;
  const finish = run("project", "finish", "P001");
  assert.notEqual(finish.status, 0);
  assert.match(finish.stdout + finish.stderr, /사건 로그 손상/);
  assert.equal(readFileSync(log, "utf8"), damaged);
  assert.equal(f.git("-C", worktree, "rev-parse", "HEAD").stdout, before);
  assert.equal(existsSync(join(dir, "TEAM-FINISH.json")), false);
});

test("main 직접 마감은 staged 삭제와 이름 변경을 커밋하고 숨긴 외부 수정을 보존한다", () => {
  const f = fixture(), rel = `projects/${basename(f.dir)}`;
  const outside = join(f.root, "outside.txt");
  writeFileSync(outside, "prior outside");
  for (const name of ["remove.txt", "before.txt"]) writeFileSync(join(f.dir, name), `prior ${name}`);
  assert.equal(f.git("add", "-A").status, 0);
  assert.equal(f.git("commit", "-qm", "prior project files").status, 0);
  assert.equal(f.git("update-index", "--skip-worktree", "--", "outside.txt").status, 0);
  writeFileSync(outside, "local outside edit");
  assert.equal(f.git("rm", "--", `${rel}/remove.txt`).status, 0);
  assert.equal(f.git("mv", `${rel}/before.txt`, `${rel}/after.txt`).status, 0);
  const finish = f.run("project", "finish", "P001");
  assert.equal(finish.status, 0, finish.stdout + finish.stderr);
  assert.equal(f.git("show", `HEAD:${rel}/after.txt`).stdout, "prior before.txt");
  assert.notEqual(f.git("cat-file", "-e", `HEAD:${rel}/remove.txt`).status, 0);
  assert.notEqual(f.git("cat-file", "-e", `HEAD:${rel}/before.txt`).status, 0);
  assert.equal(f.git("show", "HEAD:outside.txt").stdout, "prior outside");
  assert.equal(f.git("ls-files", "-v", "--", "outside.txt").stdout.trim(), "S outside.txt");
  assert.equal(readFileSync(outside, "utf8"), "local outside edit");
});

for (const stage of [false, true]) test(`main 직접 마감 실패는 동시에 바뀐 프로젝트 초안과 스테이징을 보존한다 (staged=${stage})`, { skip: process.platform === "win32" }, () => {
  const f = fixture(), draft = join(f.dir, "draft.txt");
  writeFileSync(draft, "draft before");
  const hook = join(f.root, ".git/hooks/pre-commit");
  const rel = `projects/${basename(f.dir)}/draft.txt`;
  const staging = stage ? `unset GIT_INDEX_FILE GIT_OBJECT_DIRECTORY GIT_ALTERNATE_OBJECT_DIRECTORIES\ngit add -- '${rel}'\n` : "";
  writeFileSync(hook, `#!/bin/sh\nprintf '%s' 'concurrent draft' > '${rel}'\n${staging}exit 1\n`);
  chmodSync(hook, 0o700);
  const head = f.git("rev-parse", "HEAD").stdout;
  const finish = f.run("project", "finish", "P001");
  assert.notEqual(finish.status, 0);
  assert.equal(readFileSync(draft, "utf8"), "concurrent draft");
  assert.equal(f.git("rev-parse", "HEAD").stdout, head);
  assert.equal(f.git("diff", "--cached", "--name-only").stdout.trim(), stage ? rel : "");
  if (stage) assert.equal(f.git("show", `:${rel}`).stdout, "concurrent draft");
});

test("R27 같은 시도 실패만 완료를 취소하고 다른 시도·태스크·프로젝트·legacy 기록은 보존한다", () => {
  const f = fixture(), path = join(f.dir, "PROJECT.md"); writeFileSync(path, readFileSync(path, "utf8").replace(/- 상태: .*/, "- 상태: 병합 대기"));
  assert.equal(f.git("add", "-A").status, 0); assert.equal(f.git("commit", "-qm", "chore(P001): 마감").status, 0);
  const a = `finish:${"a".repeat(24)}`, b = `finish:${"b".repeat(24)}`, one = "2026-01-01T00:00:00Z", two = "2026-01-02T00:00:00Z", three = "2026-01-03T00:00:00Z";
  type CaseEvent = { ts: string; ok: boolean; src?: string; project?: string; task?: string };
  const get = (events: CaseEvent[]) => {
    writeFileSync(join(f.dir, "log.jsonl"), "");
    for (const e of events) recordMetric(f.dir, { project: "P001", cmd: "finish", ...e });
    const r = f.run("project", "stats", "P001", "--json"); assert.equal(r.status, 0, r.stderr); return JSON.parse(r.stdout).project;
  };
  const success = { ts: one, ok: true, src: a }, failed = { ts: three, ok: false, src: a };
  let r = get([success, failed]); assert.equal(r.finish, null, "Git 마감 메시지 근사로 취소된 성공을 되살리지 않는다"); assert.equal(r.gateFailures, 1);
  assert.equal(get([success, { ts: two, ok: true, src: b }, failed]).finish, two);
  assert.equal(get([success, { ...failed, src: b }]).finish, one);
  assert.equal(get([{ ts: one, ok: true }, { ts: two, ok: true, src: a }, failed]).finish, one);
  assert.equal(get([{ ts: one, ok: true }, { ts: three, ok: false }]).finish, one);
  assert.equal(get([success, { ...failed, task: "T01" }]).finish, one);
  assert.equal(get([success, { ...failed, project: "P002" }]).finish, one);
});

for (const mainDirect of [false, true]) test(`R27 입력 변경 실패는 동시 로그·다른 성공을 보존하고 자기 시도만 취소한다 (main=${mainDirect})`, () => {
  const fixture = mergeFixture(), f = fixture.f;
  let root = fixture.worktree, dir = fixture.dir;
  if (mainDirect) {
    assert.equal(f.git("merge", "--ff-only", "project/P001").status, 0);
    assert.equal(f.git("worktree", "remove", root).status, 0); assert.equal(f.git("branch", "-d", "project/P001").status, 0);
    root = f.root; dir = join(root, "projects", basename(dir));
  }
  const previous = new Date(Date.now() - 100).toISOString(), previousSource = `finish:${"b".repeat(24)}`;
  recordMetric(dir, { ts: previous, project: "P001", cmd: "finish", ok: true, src: previousSource });
  recordMetric(dir, { ts: new Date().toISOString(), project: "P001", cmd: "check", ok: false, reason: "checks" });
  assert.equal(f.git("-C", root, "add", "-A").status, 0); assert.equal(f.git("-C", root, "commit", "-qm", "synthetic-prior-finish").status, 0);
  const head = f.git("-C", root, "rev-parse", "HEAD").stdout;
  const log = join(dir, "log.jsonl"), injected = { ts: new Date().toISOString(), p: "P001", type: "gate", by: "cli", msg: "check: checks", ok: false, data: { check: 1 }, src: "fixture:concurrent" };
  const preload = join(tempDir("pace-finish-injection-"), "inject.mjs");
  writeFileSync(preload, `import cp from 'node:child_process'; import {appendFileSync} from 'node:fs'; import {syncBuiltinESMExports} from 'node:module'; const original=cp.spawnSync; let fired=false; cp.spawnSync=function(command,args,options){if(!fired && command==='git' && args.includes('add') && args.includes(${JSON.stringify(join(dir, "METRICS.md"))})){fired=true;appendFileSync(${JSON.stringify(log)},${JSON.stringify(JSON.stringify(injected) + "\n")});}return original(command,args,options)};syncBuiltinESMExports();`);
  const finish = runPace(["project", "finish", "P001"], { cwd: root, home: f.home, env: { NODE_OPTIONS: `--import=${pathToFileURL(preload).href}` } });
  assert.notEqual(finish.status, 0); assert.match(finish.stdout + finish.stderr, /검증한 입력과 고정 Git tree/);
  assert.equal(f.git("-C", root, "rev-parse", "HEAD").stdout, head);
  const events = readFileSync(log, "utf8").trim().split("\n").map((line) => JSON.parse(line));
  assert.ok(events.some((e) => e.src === "fixture:concurrent"));
  const own = events.find((e) => e.type === "gate" && e.ok && e.data?.finish === 1 && e.src !== previousSource);
  assert.match(own?.src ?? "", /^finish:[a-f0-9]{24}$/);
  assert.ok(events.some((e) => e.type === "gate" && !e.ok && e.data?.finish === 1 && e.src === own.src));
  const result = runPace(["project", "stats", "P001", "--json"], { cwd: root, home: f.home }); assert.equal(result.status, 0, result.stderr);
  const stats = JSON.parse(result.stdout); assert.equal(stats.project.finish, previous); assert.equal(stats.project.gateFailures, 3);
});

test("R27 커밋 뒤 tree 불일치도 로그와 생성 커밋을 보존하고 성공 완료만 취소한다", () => {
  const { f, worktree, dir } = mergeFixture(), log = join(dir, "log.jsonl"), preload = join(tempDir("pace-post-commit-injection-"), "inject.mjs");
  const head = f.git("-C", worktree, "rev-parse", "HEAD").stdout;
  writeFileSync(preload, `import cp from 'node:child_process'; import {writeFileSync} from 'node:fs'; import {syncBuiltinESMExports} from 'node:module'; const original=cp.spawnSync; let fired=false; cp.spawnSync=function(command,args,options){const result=original(command,args,options);if(!fired && command==='git' && args.includes('update-ref') && args.includes('commit: chore(P001): 마감') && result.status===0){fired=true;writeFileSync(${JSON.stringify(join(worktree, "concurrent.txt"))},'SYNTHETIC concurrent commit'); original('git',['-C',${JSON.stringify(worktree)},'add','--','concurrent.txt'],options);original('git',['-C',${JSON.stringify(worktree)},'commit','-qm','synthetic-concurrent-commit'],options);}return result};syncBuiltinESMExports();`);
  const finish = runPace(["project", "finish", "P001"], { cwd: worktree, home: f.home, env: { NODE_OPTIONS: `--import=${pathToFileURL(preload).href}` } });
  assert.notEqual(finish.status, 0); assert.match(finish.stdout + finish.stderr, /마감 커밋 중 입력\/tree/); assert.notEqual(f.git("-C", worktree, "rev-parse", "HEAD").stdout, head);
  assert.equal(f.git("-C", worktree, "show", "HEAD:concurrent.txt").stdout, "SYNTHETIC concurrent commit");
  const events = readFileSync(log, "utf8").trim().split("\n").map((line) => JSON.parse(line)), own = events.find((e) => e.type === "gate" && e.ok && e.data?.finish === 1);
  assert.ok(own); assert.ok(events.some((e) => !e.ok && e.data?.finish === 1 && e.src === own.src));
  const result = runPace(["project", "stats", "P001", "--json"], { cwd: worktree, home: f.home }); assert.equal(result.status, 0, result.stderr); assert.equal(JSON.parse(result.stdout).project.finish, null);
});

test("R27 검증 내용 지문은 나중 작업 파일/인덱스 대신 고정 tree와 대조한다", () => {
  const f = fixture(), path = join(f.dir, "proof.json"); writeFileSync(path, "synthetic-before\r\n");
  assert.equal(f.git("add", "-A").status, 0); const tree = f.git("write-tree").stdout.trim();
  const snapshot = new InputSnapshot(); snapshot.record(path, inputHash(readFileSync(path)));
  const adapter = (args: string[], env: Record<string, string> = {}) => spawnSync("git", ["-C", f.root, ...args], { encoding: "utf8", env: { ...sessionFreeEnv(), ...env } });
  writeFileSync(path, "synthetic-after\n"); assert.equal(f.git("add", "-A").status, 0);
  assert.doesNotThrow(() => assertTeamFinishInputs(f.root, snapshot, adapter, tree));
  assert.throws(() => assertTeamFinishInputs(f.root, snapshot, adapter, f.git("write-tree").stdout.trim()), /검증한 입력과 고정 Git tree/);
  assert.throws(() => snapshot.record(path, inputHash(readFileSync(path))), /검증 중 입력/); assert.throws(() => snapshot.files, /검증 중 입력/); assert.equal(inputHash("same\r\n"), inputHash("same\n"));
});

test("R27 기존 slash 리뷰 구분자는 허용하고 분수·소수·중복은 거부한다", () => {
  assert.equal(reviewMessageData("reviewer pass blocking 0/should_fix 0").blocking, 0);
  for (const msg of ["reviewer pass blocking 1/2 should_fix 0", "reviewer pass blocking 1.2 should_fix 0", "reviewer pass blocking 1 blocking 2 should_fix 0"]) assert.throws(() => reviewMessageData(msg));
});

for (const change of ["new-task-close", "new-review-ledger"] as const) test(`R27 없던 입력/목록이 검증 뒤 Git에 추가돼도 봉인하지 않고 보존한다: ${change}`, () => {
  const { f, worktree, dir } = mergeFixture();
  let path: string, body: string;
  if (change === "new-review-ledger") {
    path = join(dir, "tasks/T99_late/evidence/REVIEW-LOG.jsonl");
    body = JSON.stringify({ type: "call", at: "2026-11-26T00:00:00Z", target: "impl.diff", kind: "goal", call_id: "late" });
  } else {
    path = join(dir, "tasks/T99_late/TASK-CLOSE.md"); mkdirSync(join(dir, "tasks/T99_late"), { recursive: true }); body = "## 리뷰\n\nblocking 2\n";
  }
  assert.equal(f.git("-C", worktree, "add", "-A").status, 0); const staged = f.git("-C", worktree, "diff", "--cached", "--quiet");
  if (staged.status !== 0) assert.equal(f.git("-C", worktree, "commit", "-qm", "synthetic-pre-listing").status, 0);
  const head = f.git("-C", worktree, "rev-parse", "HEAD").stdout, preload = join(tempDir("pace-new-input-injection-"), "inject.mjs");
  writeFileSync(preload, `import cp from 'node:child_process'; import {mkdirSync,writeFileSync} from 'node:fs'; import {dirname} from 'node:path'; import {syncBuiltinESMExports} from 'node:module'; const original=cp.spawnSync; let fired=false; cp.spawnSync=function(command,args,options){if(!fired && command==='git' && args.includes('add') && args.includes(${JSON.stringify(join(dir, "METRICS.md"))})){fired=true;mkdirSync(dirname(${JSON.stringify(path)}),{recursive:true});writeFileSync(${JSON.stringify(path)},${JSON.stringify(body)});original('git',['-C',${JSON.stringify(worktree)},'add','--',${JSON.stringify(path)}],options);}return original(command,args,options)};syncBuiltinESMExports();`);
  const finished = runPace(["project", "finish", "P001"], { cwd: worktree, home: f.home, env: { NODE_OPTIONS: `--import=${pathToFileURL(preload).href}` } });
  assert.notEqual(finished.status, 0); assert.match(finished.stdout + finished.stderr, /검증 입력 목록|마감 대상 밖의 staged 변경/);
  assert.equal(f.git("-C", worktree, "rev-parse", "HEAD").stdout, head); assert.equal(readFileSync(path, "utf8"), body);
  const gitPath = path.slice(worktree.length + 1).replaceAll("\\", "/"); assert.equal(f.git("-C", worktree, "show", `:${gitPath}`).stdout, body);
  const log = readFileSync(join(dir, "log.jsonl"), "utf8").trim().split("\n").map((line) => JSON.parse(line)), own = log.find((e) => e.ok && e.data?.finish === 1);
  assert.ok(own); assert.ok(log.some((e) => !e.ok && e.data?.finish === 1 && e.src === own.src));
});
test("R24 마감은 기존 동명 심볼릭 링크를 보존하고 병합 대상으로 만들지 않는다", { skip: process.platform === "win32" }, () => {
  const { f, worktree, run, dir } = mergeFixture();
  symlinkSync("PROJECT.md", join(dir, "TEAM-FINISH.json"));
  assert.equal(f.git("-C", worktree, "add", "-A").status, 0); assert.equal(f.git("-C", worktree, "commit", "-qm", "synthetic-legacy-link").status, 0);
  const finish = run("project", "finish", "P001");
  assert.notEqual(finish.status, 0, finish.stdout + finish.stderr);
  assert.match(finish.stdout + finish.stderr, /단일 링크 일반 파일/);
  assert.equal(f.git("-C", worktree, "ls-files", "-s", "--", join(dir, "TEAM-FINISH.json")).stdout.split(" ")[0], "120000");
  assert.notEqual(f.run("project", "merge", "P001").status, 0);
});

test("R23 팀 finish tree 계산은 실제 인덱스를 보존하고 Git 대상과 다른 작업 파일을 읽지 않는다", () => {
  const f = fixture(), rel = `projects/${basename(f.dir)}`;
  assert.equal(f.git("add", "-A").status, 0);
  const adapter = (args: string[], env: Record<string, string> = {}) => spawnSync("git", ["-C", f.root, ...args], { encoding: "utf8", env: { ...sessionFreeEnv(), ...env } });
  writeTeamFinish(f.root, rel, "P001", adapter); assert.equal(f.git("commit", "-qm", "synthetic-seal").status, 0);
  const target = f.git("rev-parse", "HEAD").stdout.trim(), index = readFileSync(join(f.root, ".git/index"));
  writeFileSync(join(f.dir, "PROJECT.md"), "synthetic live file differs from committed target");
  assert.deepEqual(checkedFinishTarget(rel, "P001", target, adapter), { candidateChecked: false, checkStatus: "not-run" });
  assert.deepEqual(readFileSync(join(f.root, ".git/index")), index);
  assert.equal(f.git("add", "-A").status, 0); assert.equal(f.git("commit", "-qm", "synthetic-amended-content").status, 0);
  assert.throws(() => checkedFinishTarget(rel, "P001", f.git("rev-parse", "HEAD").stdout.trim(), adapter), /finish 뒤 내용/);
});
test("R23 팀 finish는 기존 다른 소유자의 파일을 덮어쓰지 않는다", () => {
  const f = fixture(), rel = `projects/${basename(f.dir)}`, path = join(f.dir, "TEAM-FINISH.json"), foreign = '{"foreign":"synthetic"}\n';
  writeFileSync(path, foreign); assert.equal(f.git("add", "-A").status, 0); assert.equal(f.git("commit", "-qm", "synthetic-foreign-file").status, 0);
  const adapter = (args: string[], env: Record<string, string> = {}) => spawnSync("git", ["-C", f.root, ...args], { encoding: "utf8", env: { ...sessionFreeEnv(), ...env } });
  assert.throws(() => writeTeamFinish(f.root, rel, "P001", adapter)); assert.equal(readFileSync(path, "utf8"), foreign);
  assert.throws(() => checkedFinishTarget(rel, "P001", f.git("rev-parse", "HEAD").stdout.trim(), adapter));
});

test("R28 일반 검사가 직접 만든 커밋은 보존하고 다른 HEAD의 finish 봉인은 보류한다", () => {
  const { f, worktree, run, dir } = mergeFixture("node check.mjs");
  writeFileSync(join(worktree, "outside.txt"), "synthetic-before");
  writeFileSync(join(worktree, "check.mjs"), 'import {writeFileSync} from "node:fs"; import {execFileSync} from "node:child_process"; writeFileSync("outside.txt","synthetic-after"); execFileSync("git",["add","--","outside.txt"]); execFileSync("git",["commit","-qm","synthetic-check-commit"]);');
  assert.equal(f.git("-C", worktree, "add", "-A").status, 0); assert.equal(f.git("-C", worktree, "commit", "-qm", "synthetic-check-source").status, 0);
  const before = f.git("-C", worktree, "rev-parse", "HEAD").stdout;
  const held = run("project", "finish", "P001"); assert.notEqual(held.status, 0); assert.match(held.stdout + held.stderr, /검사 중 HEAD/);
  assert.notEqual(f.git("-C", worktree, "rev-parse", "HEAD").stdout, before); assert.equal(f.git("-C", worktree, "show", "HEAD:outside.txt").stdout, "synthetic-after"); assert.ok(!readdirSync(dir).includes("TEAM-FINISH.json"));
});

test("R31 마감 영수증을 뺀 커밋은 병합되지 않는다", () => {
  const { f, worktree, run, dir } = mergeFixture();
  const finished = run("project", "finish", "P001"); assert.equal(finished.status, 0, finished.stdout + finished.stderr);
  const preview = f.run("project", "merge", "P001"); assert.equal(preview.status, 0, preview.stdout + preview.stderr);
  const mainHead = f.git("rev-parse", "HEAD").stdout;
  unlinkSync(join(dir, "TEAM-FINISH.json"));
  assert.equal(f.git("-C", worktree, "add", "-A").status, 0); assert.equal(f.git("-C", worktree, "commit", "-qm", "synthetic-remove-finish-receipt").status, 0);
  for (const args of [[], ["--yes", "--by", "coordinator", "--commit", f.git("-C", worktree, "rev-parse", "HEAD").stdout.trim()]] as const) {
    const blocked = f.run("project", "merge", "P001", ...args); assert.notEqual(blocked.status, 0); assert.match(blocked.stdout + blocked.stderr, /finish 영수증/);
  }
  assert.equal(f.git("rev-parse", "HEAD").stdout, mainHead);
});

test("R75 더러운 팀 마감은 HEAD·객체·인덱스·원장·원문을 그대로 보존한다", () => {
  const { f, worktree, dir, run } = mergeFixture();
  const git = (...args: string[]) => f.git("-C", worktree, ...args);
  const stagedPath = join(dir, "staged-note.txt"), privatePath = join(dir, "private-receipt.json");
  writeFileSync(stagedPath, "Synthetic staged version.\n");
  assert.equal(git("add", "--", stagedPath).status, 0);
  writeFileSync(stagedPath, "Synthetic unstaged version.\n");
  const body = '{"version":1,"body":"Synthetic private sentence."}';
  writeFileSync(privatePath, body);
  const log = join(dir, "log.jsonl");
  recordEvent(dir, { ts: new Date().toISOString(), p: "P001", type: "answer", by: "user", msg: "Synthetic receipt", ref: "private-receipt.json" });
  const events = readFileSync(log), head = git("rev-parse", "HEAD").stdout, objects = git("count-objects", "-v").stdout;
  const indexPath = git("rev-parse", "--path-format=absolute", "--git-path", "index").stdout.trim();
  const index = readFileSync(indexPath);
  const stopped = run("project", "finish", "P001");
  assert.notEqual(stopped.status, 0, stopped.stdout + stopped.stderr);
  assert.match(stopped.stdout + stopped.stderr, /마감 전.*검토한 변경.*커밋/);
  assert.equal(git("rev-parse", "HEAD").stdout, head);
  assert.equal(git("count-objects", "-v").stdout, objects);
  assert.deepEqual(readFileSync(indexPath), index);
  assert.deepEqual(readFileSync(log), events);
  assert.equal(readFileSync(stagedPath, "utf8"), "Synthetic unstaged version.\n");
  assert.equal(readFileSync(privatePath, "utf8"), body);
});

test("R75 검토 커밋을 팀 마감의 부모로 쓰고 하네스 경로만 새 커밋에 담는다", () => {
  const { f, worktree, dir, run } = mergeFixture();
  const git = (...args: string[]) => f.git("-C", worktree, ...args);
  const rel = `projects/${basename(dir)}`, reviewed = join(dir, "reviewed-note.md");
  writeFileSync(reviewed, "Synthetic reviewed note.\n");
  assert.equal(git("add", "--", reviewed).status, 0);
  assert.equal(git("commit", "-qm", "synthetic-reviewed-candidate").status, 0);
  const head = git("rev-parse", "HEAD").stdout.trim();
  const finished = run("project", "finish", "P001");
  assert.equal(finished.status, 0, finished.stdout + finished.stderr);
  const target = git("rev-parse", "HEAD").stdout.trim();
  assert.equal(git("rev-parse", "HEAD^").stdout.trim(), head);
  const outputs = new Set([`${rel}/PROJECT.md`, `${rel}/METRICS.md`, `${rel}/log.jsonl`, `${rel}/TEAM-FINISH.json`, "projects/METRICS.md"]);
  for (const changed of git("-c", "core.quotePath=false", "diff", "--name-only", head, target).stdout.trim().split("\n")) assert.ok(outputs.has(changed), changed);
  assert.equal(JSON.parse(readFileSync(join(dir, "TEAM-FINISH.json"), "utf8")).checkedParent, head);
  const preview = f.run("project", "merge", "P001");
  assert.equal(preview.status, 0, preview.stdout + preview.stderr);
  assert.ok(preview.stdout.includes(target));
});

for (const sourceInProject of [false, true]) test(`R83 보안 검사의 이름 변경은 출발 경로도 검사한다 (프로젝트 원본=${sourceInProject})`, () => {
  const { f, worktree, dir, run, reviewed } = mergeFixture("true", "node security-fixture.mjs");
  const git = (...args: string[]) => f.git("-C", worktree, ...args);
  assert.equal(git("config", "status.renames", "true").status, 0);
  const rel = `projects/${basename(dir)}`;
  const source = sourceInProject ? `${rel}/from.txt` : "outside-from.txt", target = `${rel}/to.txt`;
  const script = join(worktree, "security-fixture.mjs");
  writeFileSync(join(worktree, source), "Synthetic legacy path.\n");
  writeFileSync(script, `import {execFileSync} from "node:child_process"; execFileSync("git", ${JSON.stringify(["mv", "--", source, target])});`);
  reviewed("synthetic reviewed source", script, join(worktree, source));
  const head = git("rev-parse", "HEAD").stdout;
  const result = run("project", "finish", "P001");
  assert.notEqual(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout + result.stderr, /보안 검사\/의존성 감사 뒤 자료 또는 인덱스가 바뀌었다/);
  assert.equal(git("rev-parse", "HEAD").stdout, head);
  assert.equal(git("show", `HEAD:${source}`).stdout, "Synthetic legacy path.\n");
  assert.equal(git("show", `:${target}`).stdout, "Synthetic legacy path.\n");
  assert.equal(readFileSync(join(worktree, target), "utf8"), "Synthetic legacy path.\n");
  assert.equal(existsSync(join(worktree, source)), false);
  assert.ok(git("-c", "core.quotePath=false", "diff", "--cached", "--name-status", "-M").stdout.includes(`R100\t${source}\t${target}`));
});

test("R81·R82 ignored 태스크 증거는 마감 후보에 들어가지 않고 보존된다", () => {
  const { f, worktree, dir, run, reviewed } = mergeFixture();
  const opened = run("project", "task", "P001", "synthetic evidence");
  assert.equal(opened.status, 0, opened.stdout + opened.stderr);
  const tasks = join(dir, "tasks"), task = join(tasks, readdirSync(tasks).find((name) => name.startsWith("T01_"))!);
  const contract = join(task, "TASK.md"), close = join(task, "TASK-CLOSE.md"), evidence = join(task, "evidence", "proof.txt");
  const bundle = join(task, "evidence", "bundle");
  mkdirSync(bundle, { recursive: true });
  writeFileSync(join(bundle, "sample.txt"), "Synthetic committed evidence group.\n");
  writeFileSync(contract, "# synthetic task\n\n- 상태: 진행\n\n## 기준\n\n| # | 기준 |\n|---|---|\n| T-1 | Synthetic criterion |\n");
  writeFileSync(close, "# synthetic close\n\n- 태스크: TASK.md · 판정: 통과\n\n## 기준 대조\n\n| # | 결과 | 증거 |\n|---|---|---|\n| T-1 | 통과 | evidence/proof.txt, evidence/bundle |\n\n## 단위 테스트\nSynthetic result\n\n## E2E\nSynthetic scope\n\n## 리뷰\nSynthetic review\n\n## 남긴 것\nSynthetic handoff\n");
  writeFileSync(evidence, "Synthetic working-only proof.\n");
  const done = run("project", "done", "P001", "T01");
  assert.equal(done.status, 0, done.stdout + done.stderr);
  const ignored = {
    "PRE-REVIEW.json": JSON.stringify({ attempts: [{ evidence: "review-result.json" }], waiver: { evidence: "waiver-reason.json" } }),
    "review-result.json": JSON.stringify({ synthetic: "review" }),
    "waiver-reason.json": JSON.stringify({ synthetic: "decision" }),
  };
  const ignore = join(worktree, ".gitignore");
  writeFileSync(ignore, ["**/evidence/proof.txt", ...Object.keys(ignored).map((name) => `**/${name}`)].join("\n") + "\n");
  reviewed("feat(P001/T01): synthetic checked task", contract, close, ignore, bundle, join(dir, "PROJECT.md"), join(dir, "log.jsonl"));
  for (const [name, body] of Object.entries(ignored)) writeFileSync(join(task, name), body);
  const git = (...args: string[]) => f.git("-C", worktree, ...args);
  assert.equal(git("status", "--porcelain", "--untracked-files=all").stdout, "");
  const head = git("rev-parse", "HEAD").stdout;
  const noticed = run("project", "finish", "P001");
  assert.equal(noticed.status, 0, noticed.stdout + noticed.stderr);
  assert.match(noticed.stdout, /알림[\s\S]*검사 후보의 증거 파일이 없다.*evidence\/proof\.txt/);
  assert.doesNotMatch(noticed.stdout, /검사 후보의 증거 파일이 없다.*evidence\/bundle/, "커밋된 증거 묶음은 후보에서 찾는다");
  assert.notEqual(git("rev-parse", "HEAD").stdout, head);
  assert.equal(git("ls-files", "--", evidence).stdout, "", "작업 폴더의 ignored 증거는 마감 커밋에 들어가지 않는다");
  assert.ok(readdirSync(dir).includes("TEAM-FINISH.json"));
  assert.doesNotMatch(noticed.stdout, /사전 검토: /);
  for (const [name, body] of Object.entries(ignored)) {
    const path = join(task, name);
    assert.equal(readFileSync(path, "utf8"), body);
    assert.equal(git("ls-files", "--", path).stdout, "");
    const rel = `projects/${basename(dir)}/tasks/${basename(task)}/${name}`;
    assert.notEqual(git("cat-file", "-e", `HEAD:${rel}`).status, 0);
  }
});

test("R76 마감 커밋 훅이 스테이징한 원문은 실제 Git과 검증 커밋에 들어가지 않는다", { skip: process.platform === "win32" }, () => {
  const { f, worktree, dir, run } = mergeFixture();
  const git = (...args: string[]) => f.git("-C", worktree, ...args);
  const hooks = tempDir("pace-final-hook-"), hook = join(hooks, "pre-commit"), rel = `projects/${basename(dir)}/late-raw.txt`;
  writeFileSync(hook, `#!/bin/sh\nprintf '%s' 'Synthetic raw text introduced by hook' > '${rel}'\ngit add -- '${rel}'\n`);
  chmodSync(hook, 0o700);
  assert.equal(git("config", "core.hooksPath", hooks).status, 0);
  const head = git("rev-parse", "HEAD").stdout, index = git("diff", "--cached", "--binary").stdout;
  const result = run("project", "finish", "P001");
  assert.notEqual(result.status, 0, result.stdout + result.stderr);
  assert.equal(readFileSync(join(worktree, rel), "utf8"), "Synthetic raw text introduced by hook");
  assert.equal(git("rev-parse", "HEAD").stdout, head);
  assert.equal(git("diff", "--cached", "--binary").stdout, index);
  const rejectedBlob = git("hash-object", rel).stdout.trim();
  assert.notEqual(git("cat-file", "-e", rejectedBlob).status, 0);
});

for (const command of ["finish", "merge"] as const) test(`R76 팀 ${command} 필수 사건을 기록하지 못하면 명령도 성공하지 않는다`, () => {
  const { f, worktree, dir, run } = mergeFixture();
  const root = command === "finish" ? worktree : f.root;
  const git = (...args: string[]) => f.git("-C", root, ...args);
  const args = ["project", command, "P001"];
  if (command === "merge") {
    const finished = run("project", "finish", "P001");
    assert.equal(finished.status, 0, finished.stdout + finished.stderr);
    args.push("--yes", "--by", "coordinator", "--commit", git("rev-parse", "project/P001").stdout.trim());
  }
  const expected = command === "merge" ? args.at(-1) : git("rev-parse", "HEAD").stdout.trim();
  const preload = join(tempDir("pace-required-finish-event-"), "inject.mjs");
  writeFileSync(preload, `
    import fs from "node:fs";
    import {syncBuiltinESMExports} from "node:module";
    const append = fs.appendFileSync, command = ${JSON.stringify(command)};
    fs.appendFileSync = function (file, bytes, opts) {
      if (String(bytes).split("\\n").filter(Boolean).some(line => {
        try {
          const row = JSON.parse(line);
          return row.ok === true && (row.type === command || row.data?.[command] === 1);
        } catch { return false; }
      })) throw Object.assign(new Error("Synthetic event append denied"), { code: "EACCES" });
      return append(file, bytes, opts);
    };
    syncBuiltinESMExports();
  `);
  const stopped = runPace(args, { cwd: root, home: f.home, env: { NODE_OPTIONS: `--import=${pathToFileURL(preload).href}` } });
  assert.notEqual(stopped.status, 0, stopped.stdout + stopped.stderr);
  assert.match(stopped.stdout + stopped.stderr, command === "merge" ? /fast-forward는 완료됐으나 상태 기록에 실패/ : /마감.*기록/);
  assert.equal(git("rev-parse", "HEAD").stdout.trim(), expected);
  const projectPath = command === "finish" ? dir : f.dir;
  const rows = readEvents(projectPath);
  assert.ok(!rows.some((row) => row.ok && (row.type === command || row.data?.[command] === 1)));
  assert.doesNotMatch(readFileSync(join(projectPath, "PROJECT.md"), "utf8"), /^- 상태: 완료$/m);
});

test("병합 기록 실패는 동시 사건을 보존하고 해당 병합 성공만 취소한다", { skip: process.platform === "win32" }, () => {
  const { f, run } = mergeFixture();
  const finished = run("project", "finish", "P001");
  assert.equal(finished.status, 0, finished.stdout + finished.stderr);
  const target = f.git("rev-parse", "project/P001").stdout.trim();
  const hooks = tempDir("pace-merge-hook-"), hook = join(hooks, "pre-commit");
  const event = { ts: new Date().toISOString(), p: "P001", type: "note", by: "agent", msg: "concurrent note" };
  writeFileSync(hook, `#!/bin/sh\nprintf '%s\\n' '${JSON.stringify(event)}' >> 'projects/${basename(f.dir)}/log.jsonl'\nexit 1\n`);
  chmodSync(hook, 0o700);
  assert.equal(f.git("config", "core.hooksPath", hooks).status, 0);
  const result = f.run("project", "merge", "P001", "--yes", "--commit", target, "--by", "coordinator");
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /fast-forward는 완료됐으나 상태 기록에 실패/);
  assert.equal(f.git("rev-parse", "HEAD").stdout.trim(), target);
  assert.equal(f.git("diff", "--cached", "--name-only").stdout, "");
  const rows = readEvents(f.dir);
  assert.ok(rows.some(row => row.msg === event.msg));
  const success = rows.find(row => row.type === "merge" && row.ok);
  assert.ok(success?.src);
  assert.ok(rows.some(row => row.type === "merge" && !row.ok && row.src === success.src));
  const root = f.root;
  const ref = { id: "P001", dir: basename(f.dir), name: "fixture", branch: "project/P001", worktree: root };
  assert.equal(collectStats({ root, mainRoot: root, inWorktree: false, branch: "main", base: "main" }, ref).project.merge, null);
});

test("R77 rebase 이후 검사 후보에서도 선언된 보안 검사를 통과해야 한다", () => {
  const { f, worktree, dir, run, reviewed } = mergeFixture("true", "node security-fixture.mjs");
  const security = join(worktree, "security-fixture.mjs"), branchFlag = join(worktree, "project-only.flag");
  writeFileSync(security, 'import {existsSync} from "node:fs"; if (existsSync("base-only.flag") && existsSync("project-only.flag")) { console.error("Synthetic rebased candidate rejected"); process.exitCode = 1; }\n');
  writeFileSync(branchFlag, "synthetic reviewed changes");
  reviewed("synthetic-project-security-candidate", security, branchFlag);
  const baseFlag = join(f.root, "base-only.flag");
  writeFileSync(baseFlag, "synthetic base changes");
  assert.equal(f.git("add", "--", baseFlag).status, 0);
  assert.equal(f.git("commit", "-qm", "synthetic-base-security-candidate").status, 0);
  const stopped = run("project", "finish", "P001");
  assert.notEqual(stopped.status, 0, stopped.stdout + stopped.stderr);
  assert.match(stopped.stdout + stopped.stderr, /보안 검사 실패.*\n[\s\S]*Synthetic rebased candidate rejected/);
  assert.equal(f.git("-C", worktree, "merge-base", "--is-ancestor", "main", "HEAD").status, 0);
  assert.doesNotMatch(f.git("-C", worktree, "log", "-1", "--format=%s").stdout, /마감/);
  assert.ok(!readdirSync(dir).includes("TEAM-FINISH.json"));
});

test("R80 rebase로 바뀐 마감 문서에도 공통 검증을 적용해 알린다", () => {
  const { f, worktree, dir, run, reviewed } = mergeFixture();
  assert.equal(f.git("merge", "--ff-only", "project/P001").status, 0);
  const topic = join(worktree, "reviewed.txt");
  writeFileSync(topic, "Synthetic reviewed change.\n");
  reviewed("synthetic-reviewed-candidate", topic);
  const close = join(f.dir, "PROJECT-CLOSE.md");
  writeFileSync(close, readFileSync(close, "utf8").replace("true 실행", "<!-- pending -->"));
  assert.equal(f.git("add", "--", close).status, 0);
  assert.equal(f.git("commit", "-qm", "synthetic-base-with-empty-security-section").status, 0);
  const result = run("project", "finish", "P001");
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /알림[\s\S]*PROJECT-CLOSE: ## 보안 절이 비었다/);
  assert.equal(f.git("-C", worktree, "merge-base", "--is-ancestor", "main", "HEAD").status, 0);
  assert.ok(readdirSync(dir).includes("TEAM-FINISH.json"));
});

for (const protectionAfterFinish of [false, true]) test(`R80 새로 편입할 중간 커밋의 보호 경로를 검사한다 (merge=${protectionAfterFinish})`, () => {
  const { f, worktree, dir, run, reviewed } = mergeFixture();
  const rel = `projects/${basename(dir)}/known-transient.txt`;
  const mainPath = join(f.root, rel), branchPath = join(worktree, rel);
  const body = "Synthetic restricted owner bytes.\n";
  const register = () => {
    writeFileSync(mainPath, body);
    registerProtectedSource(mainPath);
    renameSync(mainPath, join(f.home, "private-original.txt"));
  };
  if (!protectionAfterFinish) register();
  writeFileSync(branchPath, body);
  reviewed("synthetic-intermediate-protected-path", branchPath);
  unlinkSync(branchPath);
  reviewed("synthetic-tip-without-protected-path", branchPath);
  const finished = run("project", "finish", "P001");
  const pending = protectionAfterFinish
    ? (() => {
      assert.equal(finished.status, 0, finished.stdout + finished.stderr);
      register();
      const approved = f.git("-C", worktree, "rev-parse", "HEAD").stdout.trim();
      const main = f.git("rev-parse", "HEAD").stdout;
      const result = f.run("project", "merge", "P001", "--yes", "--by", "coordinator", "--commit", approved);
      assert.equal(f.git("rev-parse", "HEAD").stdout, main);
      return result;
    })()
    : finished;
  assert.notEqual(pending.status, 0, pending.stdout + pending.stderr);
  assert.match(pending.stdout + pending.stderr, /로컬 전용 원문 staging 금지/);
  assert.equal(readFileSync(join(f.home, "private-original.txt"), "utf8"), body);
});

for (const mode of ["introduced", "already-present", "public"] as const) test(`R78 검사 Git tree의 기준 브랜치 원문 보호를 대조한다 (${mode})`, () => {
  const { f, worktree, dir, run } = mergeFixture();
  const name = "owner-sidecar.txt", rel = `projects/${basename(dir)}/${name}`;
  const mainInput = join(f.root, rel), body = mode === "public" ? "Synthetic public baseline.\n" : "Synthetic restricted owner bytes.\n";
  writeFileSync(mainInput, body);
  const recordBase = () => {
    assert.equal(f.git("add", "--", rel).status, 0);
    assert.equal(f.git("commit", "-qm", "synthetic-source-main").status, 0);
  };
  if (mode === "public") recordBase();
  registerProtectedSource(mainInput, mode === "public" ? body : undefined);
  if (mode !== "public") recordBase();
  if (mode === "already-present") assert.equal(f.git("-C", worktree, "rebase", "main").status, 0);
  const result = run("project", "finish", "P001");
  if (mode === "public") {
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.ok(readdirSync(dir).includes("TEAM-FINISH.json"));
  } else {
    assert.notEqual(result.status, 0, result.stdout + result.stderr);
    assert.match(result.stdout + result.stderr, /로컬 전용 원문 staging 금지/);
    assert.ok(!readdirSync(dir).includes("TEAM-FINISH.json"));
    assert.equal(readFileSync(mainInput, "utf8"), body);
  }
  assert.equal(readFileSync(join(dir, name), "utf8"), body);
});

for (const mode of ["executable", "edited", "separate-base", "public-crlf"] as const) test(`R79 팀 후보의 공통 보호 경로와 Git 공개 지문을 대조한다 (${mode})`, { skip: mode === "executable" && process.platform === "win32" }, () => {
  const { f, worktree, dir } = mergeFixture();
  const rel = `projects/${basename(dir)}/known-source.txt`;
  const base = mode === "separate-base" ? "release" : "main";
  const baseRoot = base === "release" ? join(tempDir("pace-protected-base-worktree-"), "checkout") : f.root;
  if (base === "release") assert.equal(f.git("worktree", "add", "-b", base, baseRoot, "main").status, 0);
  if (mode === "public-crlf") assert.equal(f.git("config", "core.autocrlf", "true").status, 0);
  const source = join(baseRoot, rel);
  const body = mode === "public-crlf" ? "Synthetic already public.\r\n" : "Synthetic known private content.\n";
  const baseGit = (...args: string[]) => f.git("-C", baseRoot, ...args);
  const commitBase = () => {
    assert.equal(baseGit("add", "--", rel).status, 0);
    assert.equal(baseGit("commit", "-qm", "synthetic-base-protected-path").status, 0);
  };
  writeFileSync(source, body);
  if (mode === "public-crlf") commitBase();
  registerProtectedSource(source, mode === "public-crlf" ? body : undefined);
  if (mode !== "public-crlf") commitBase();
  if (mode === "executable" || mode === "edited") {
    const git = (...args: string[]) => f.git("-C", worktree, ...args);
    assert.equal(git("rebase", base).status, 0);
    const path = join(worktree, rel);
    if (mode === "executable") chmodSync(path, 0o755);
    else writeFileSync(path, body + "Synthetic addendum.\n");
    assert.equal(git("add", "--", rel).status, 0);
    assert.equal(git("commit", "-qm", "synthetic-variant-of-protected-path").status, 0);
  }
  const result = runPace(["project", "finish", "P001", "--base", base], { cwd: worktree, home: f.home });
  if (mode === "public-crlf") {
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.match(f.git("-C", worktree, "show", `HEAD:${rel}`).stdout, /^Synthetic already public\.\n$/);
  } else {
    assert.notEqual(result.status, 0, result.stdout + result.stderr);
    assert.match(result.stdout + result.stderr, /로컬 전용 원문 staging 금지/);
    assert.ok(!readdirSync(dir).includes("TEAM-FINISH.json"));
  }
  assert.equal(readFileSync(source, "utf8"), body);
});

test("R77 팀 병합 후 훅이 추가한 변경은 승인 SHA와 별도로 보존한다", { skip: process.platform === "win32" }, () => {
  const { f, worktree, run } = mergeFixture();
  const finished = run("project", "finish", "P001");
  assert.equal(finished.status, 0, finished.stdout + finished.stderr);
  const target = f.git("-C", worktree, "rev-parse", "HEAD").stdout.trim();
  const hooks = tempDir("pace-after-approved-merge-"), hook = join(hooks, "post-merge");
  writeFileSync(hook, "#!/bin/sh\nprintf '%s' 'Synthetic post-merge staged bytes' > after-merge.txt\ngit add -- after-merge.txt\n");
  chmodSync(hook, 0o700);
  assert.equal(f.git("config", "core.hooksPath", hooks).status, 0);
  const stopped = f.run("project", "merge", "P001", "--yes", "--by", "coordinator", "--commit", target);
  assert.notEqual(stopped.status, 0, stopped.stdout + stopped.stderr);
  assert.match(stopped.stdout + stopped.stderr, /fast-forward는 완료됐으나 상태 기록에 실패/);
  assert.equal(f.git("rev-parse", "HEAD").stdout.trim(), target);
  assert.equal(f.git("show", ":after-merge.txt").stdout, "Synthetic post-merge staged bytes");
  assert.notEqual(f.git("cat-file", "-e", "HEAD:after-merge.txt").status, 0);
  assert.ok(!readEvents(f.dir).some((event) => event.type === "merge" && event.ok));
});

test("R41 검사 후 다른 소스를 staged 상태로 둔 채 마감을 보류한다", () => {
  const { f, worktree, dir } = mergeFixture();
  const head = f.git("-C", worktree, "rev-parse", "HEAD").stdout;
  const path = join(worktree, "outside.txt"), preload = join(tempDir("pace-finish-staged-source-"), "inject.mjs");
  const content = "SYNTHETIC concurrent staged file";
  writeFileSync(preload, `import cp from 'node:child_process'; import {writeFileSync} from 'node:fs'; import {syncBuiltinESMExports} from 'node:module';
    const original=cp.spawnSync; let fired=false;
    cp.spawnSync=function(command,args,options){
      if(!fired && command==='git' && args.includes('add') && args.includes(${JSON.stringify(join(dir,"METRICS.md"))})){
        fired=true; writeFileSync(${JSON.stringify(path)}, ${JSON.stringify(content)});
        const added=original(command,['-C',${JSON.stringify(worktree)},'add','--',${JSON.stringify(path)}],options);
        if(added.status!==0) throw new Error('synthetic stage failed');
      }
      return original(command,args,options);
    }; syncBuiltinESMExports();
  `);
  const result = runPace(["project", "finish", "P001"], { cwd: worktree, home: f.home, env: { NODE_OPTIONS: `--import=${pathToFileURL(preload).href}` } });
  assert.notEqual(result.status, 0);
  assert.match(result.stdout + result.stderr, /마감 대상 밖의 staged 변경/);
  assert.equal(f.git("-C", worktree, "rev-parse", "HEAD").stdout, head);
  assert.equal(f.git("-C", worktree, "show", ":outside.txt").stdout, content);
  assert.ok(!readdirSync(dir).includes("TEAM-FINISH.json"));
  const events = readFileSync(join(dir, "log.jsonl"), "utf8").trim().split("\n").map((line) => JSON.parse(line));
  const success = events.find((event) => event.ok && event.data?.finish === 1);
  assert.match(success?.src ?? "", /^finish:[a-f0-9]{24}$/);
  assert.ok(events.some((event) => event.ok === false && event.data?.finish === 1 && event.src === success.src));
});

test("R45 병합은 승인 커밋만 FF하고 그 뒤 진행된 브랜치와 worktree를 보존한다", () => {
  const { f, worktree, run, dir } = mergeFixture();
  const finished = run("project", "finish", "P001"); assert.equal(finished.status, 0, finished.stdout + finished.stderr);
  const inspected = f.git("-C", worktree, "rev-parse", "HEAD").stdout.trim();
  const lateFile = join(dir, "concurrent.txt");
  writeFileSync(lateFile, "Synthetic concurrent content");
  assert.equal(f.git("-C", worktree, "add", "--", lateFile).status, 0);
  assert.equal(f.git("-C", worktree, "commit", "-qm", "synthetic-concurrent-commit").status, 0);
  const late = f.git("-C", worktree, "rev-parse", "HEAD").stdout.trim();
  // The reset applies only to this test-owned temporary repository.
  assert.equal(f.git("-C", worktree, "reset", "--hard", inspected).status, 0);
  const preload = join(tempDir("pace-legacy-merge-target-"), "inject.mjs");
  writeFileSync(preload, `import cp from 'node:child_process'; import {syncBuiltinESMExports} from 'node:module';
    const original=cp.spawnSync; let fired=false;
    cp.spawnSync=function(command,args,options){
      if(!fired && command==='git' && args.includes('merge') && args.includes('--ff-only')){
        fired=true;
        const moved=original(command,['-C',${JSON.stringify(f.root)},'update-ref','refs/heads/project/P001',${JSON.stringify(late)},${JSON.stringify(inspected)}],options);
        if(moved.status!==0) throw new Error('synthetic advance failed');
      }
      return original(command,args,options);
    }; syncBuiltinESMExports();
  `);
  const merged = runPace(["project", "merge", "P001", "--yes", "--by", "coordinator", "--commit", inspected], { cwd: f.root, home: f.home, env: { NODE_OPTIONS: `--import=${pathToFileURL(preload).href}` } });
  assert.equal(f.git("merge-base", "--is-ancestor", inspected, "HEAD").status, 0);
  assert.equal(f.git("merge-base", "--is-ancestor", late, "HEAD").status, 1);
  assert.equal(merged.status, 0, merged.stdout + merged.stderr);
  assert.equal(f.git("rev-parse", "project/P001").stdout.trim(), late);
  assert.ok(f.git("worktree", "list", "--porcelain").stdout.includes(worktree));
  assert.match(merged.stdout, /브랜치\/worktree 변경 감지/);
});

test("R54 finish 뒤 같은 tree의 뒤따른 커밋은 재마감 전까지 병합 대상으로 받지 않는다", () => {
  const { f, worktree } = mergeFixture(), preload = join(tempDir("pace-finish-empty-descendant-"), "inject.mjs");
  writeFileSync(preload, `import cp from 'node:child_process'; import {syncBuiltinESMExports} from 'node:module';
const original=cp.spawnSync;
let fired=false;
cp.spawnSync=function(command,args,options) {
  const result=original(command,args,options);
  if (!fired && command==='git' && args.includes('update-ref') && args.includes('commit: chore(P001): 마감') && result.status===0) {
    fired=true;
    const later=original('git',['-C',${JSON.stringify(worktree)},'commit','--allow-empty','-qm','synthetic unrelated empty commit'],options);
    if (later.status!==0) throw Error('synthetic empty commit did not run');
  }
  return result;
};
syncBuiltinESMExports();`);
  const finish = runPace(["project", "finish", "P001"], { cwd: worktree, home: f.home, env: { NODE_OPTIONS: `--import=${pathToFileURL(preload).href}` } });
  assert.notEqual(finish.status, 0);
  assert.match(finish.stdout + finish.stderr, /마감 커밋 중 입력\/tree/);
  assert.equal(f.git("-C", worktree, "rev-parse", "HEAD^{tree}").stdout, f.git("-C", worktree, "rev-parse", "HEAD^1^{tree}").stdout);
  const preview = f.run("project", "merge", "P001");
  assert.notEqual(preview.status, 0);
  assert.match(preview.stdout + preview.stderr, /finish 대상의 부모/);
});

test("R57 기존 병합은 pre-FF 거부 기록과 동일 SHA를 보존하며 main 정리 후 재시도한다", () => {
  const { f, worktree, run, dir } = mergeFixture();
  const finished = run("project", "finish", "P001");
  assert.equal(finished.status, 0, finished.stdout + finished.stderr);
  const target = f.git("-C", worktree, "rev-parse", "HEAD").stdout.trim();
  const mainHead = f.git("rev-parse", "HEAD").stdout;
  const dirty = join(f.root, "pending.txt");
  writeFileSync(dirty, "SYNTHETIC uncommitted");
  const reject = f.run("project", "merge", "P001", "--yes", "--by", "coordinator", "--commit", target);
  assert.notEqual(reject.status, 0);
  assert.match(reject.stderr + reject.stdout, /main 작업 트리에 커밋하지 않은 변경/);
  assert.equal(f.git("rev-parse", "HEAD").stdout, mainHead);
  const rejectedLog = readFileSync(join(dir, "log.jsonl"), "utf8");
  assert.match(rejectedLog, /"type":"merge".*"msg":"merge: command"/);
  renameSync(dirty, join(f.home, "parked.txt"));
  assert.equal(f.git("rev-parse", "project/P001").stdout.trim(), target);
  const retry = f.run("project", "merge", "P001", "--yes", "--by", "coordinator", "--commit", target);
  assert.equal(retry.status, 0, retry.stdout + retry.stderr);
  assert.equal(f.git("merge-base", "--is-ancestor", target, "HEAD").status, 0);
  assert.equal(readFileSync(join(dir, "log.jsonl"), "utf8"), rejectedLog);
  assert.equal(f.git("rev-parse", "project/P001").stdout.trim(), target);
});

test("R62 검사 명령이 없는 팀 finish는 병합 미리보기에 전체 검사 미실행을 표시한다", () => {
  const { f, run, dir } = mergeFixture(null);
  const result = run("project", "finish", "P001");
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /검사 명령이 선언되지 않았다/);
  const seal = JSON.parse(readFileSync(join(dir, "TEAM-FINISH.json"), "utf8"));
  assert.equal(seal.checkStatus, "not-run");
  const preview = f.run("project", "merge", "P001");
  assert.equal(preview.status, 0, preview.stdout + preview.stderr);
  assert.match(preview.stdout, /마감 검사: 미실행/);
});

test("R68 옛 팀 시작 행은 보존되고 현재 후보는 마감 영수증으로 검증된다", () => {
  const { f, worktree, run, dir, reviewed } = mergeFixture();
  const role = { name: "maker", source: "option" as const, definition: ".pace/team/maker.md", hash: "a".repeat(64), method: "prompt" as const, model: "synthetic", settingsStatus: "planned" as const, toolsPermissionApplied: false as const, runtimeObserved: false as const };
  assert.equal(recordEvent(dir, { ts: new Date().toISOString(), p: "P001", type: "start", by: "cli", msg: "start", ok: true, role, data: { teamMetricsVersion: 1 } }), true);
  reviewed("synthetic-historical-event", join(dir, "log.jsonl"));
  const stats = run("project", "stats", "P001", "--json");
  assert.equal(stats.status, 0, stats.stderr);
  assert.equal(JSON.parse(stats.stdout).team, undefined);
  const finished = run("project", "finish", "P001");
  assert.equal(finished.status, 0, finished.stdout + finished.stderr);
  const seal = JSON.parse(readFileSync(join(dir, "TEAM-FINISH.json"), "utf8"));
  assert.equal(seal.checkedParent, f.git("-C", worktree, "rev-parse", "HEAD^").stdout.trim());
  assert.equal(seal.checkStatus, "passed");
  const preview = f.run("project", "merge", "P001");
  assert.equal(preview.status, 0, preview.stdout + preview.stderr);
  const history = f.git("-C", worktree, "show", `HEAD:projects/${basename(dir)}/log.jsonl`).stdout;
  assert.equal(history.includes('"teamMetricsVersion":1'), true);
});

test("T04: 결합 후보에서 전체 검사 한 번, 다음 main에서는 기계 검사만 실행한다", () => {
  const dataPath = "backlogs/dashboard/data.js";
  const memoryPath = ".pace/memory/INDEX.md", brainPath = ".pace/brain/index.md";
  const write = (root: string, file: string, content: string) => {
    const path = join(root, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
    return path;
  };
  const sources = (root: string, side: string) => [
    write(root, `.pace/memory/${side}.md`, `---\ntype: rule\nname: ${side}\n---\n${side}\n`),
    write(root, `.pace/brain/pages/concept/${side}.md`, `---\ntitle: ${side}\nsummary: ${side}\n---\n${side}\n`),
    write(root, `backlogs/${side}.md`, side),
  ];
  const rebuild = (root: string) => {
    rebuildMemoryIndex(join(root, ".pace/memory"), "project");
    rebuildBrainIndex(root);
    assert.ok(generateDashboard(root, true));
    return [memoryPath, brainPath, dataPath].map((path) => join(root, path));
  };
  const { f, dir, worktree, reviewed } = mergeFixture("node full.mjs", "true", (fixture) => {
    write(fixture.root, "backlogs/README.html", "<html>Fixture</html>");
    write(fixture.root, dataPath, "");
    write(fixture.root, ".pace/brain/SCHEMA.md", "# Fixture schema");
    assert.equal(fixture.git("add", "backlogs", ".pace").status, 0);
    assert.equal(fixture.git("add", ...sources(fixture.root, "initial")).status, 0);
    assert.equal(fixture.git("add", ...rebuild(fixture.root)).status, 0);
    assert.equal(fixture.git("commit", "-qm", "공유 생성물 설치").status, 0);
  });
  const run = (...args: string[]) => runPace(args, { cwd: worktree, home: f.home, timeout: 60_000 });
  const runMain = (...args: string[]) => runPace(args, { cwd: f.root, home: f.home, timeout: 60_000 });
  const observe = (file: string) => `import { appendFileSync, existsSync } from "node:fs";
    import { execFileSync } from "node:child_process";
    appendFileSync(${JSON.stringify(join(f.home, file))}, JSON.stringify([process.cwd(), execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim()]) + "\\n");`;
  const source = (name: string, text: string) => { writeFileSync(join(worktree, name), text); return join(worktree, name); };
  const pauseMachine = join(f.home, "pause-machine");
  reviewed("검사 코드", source("full.mjs", observe("full.log") + 'if (!existsSync("base-first")) process.exitCode = 1;'),
    source("machine.mjs", observe("machine.log") + `if (existsSync("base-breaks-machine") || existsSync(${JSON.stringify(pauseMachine)})) process.exitCode = 1;`));
  const main = (...args: string[]) => {
    const result = f.git(...args);
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  };
  const wt = (...args: string[]) => main("-C", worktree, ...args);
  const advance = (name: string) => {
    writeFileSync(join(f.root, name), "synthetic");
    main("add", name); main("commit", "-qm", name);
    return main("rev-parse", "HEAD");
  };
  const definition = join(f.root, "docs/README.md");
  writeFileSync(definition, readFileSync(definition, "utf8") + "- 기계 검사: `node machine.mjs`\n");
  main("add", "docs/README.md"); main("commit", "-qm", "기계 검사 선언");
  const firstBase = advance("base-first");
  const draft = join(dir, "draft.md");
  reviewed("초안 기준", write(worktree, `projects/${basename(dir)}/draft.md`, "기준"));
  {
    reviewed("프로젝트 원본 추가", ...sources(worktree, "project-side"));
    reviewed("프로젝트 생성물", ...rebuild(worktree));
  }
  unlinkSync(join(dir, "PROJECT-CLOSE.md"));
  reviewed("마감 형식 누락", join(dir, "PROJECT-CLOSE.md"));
  const first = run("project", "finish", "P001");
  assert.equal(first.status, 0, first.stderr + first.stdout);
  assert.match(first.stdout, /PROJECT-CLOSE.md가 없다/);
  const firstChecked = wt("rev-parse", "HEAD^");
  wt("merge-base", "--is-ancestor", firstBase, firstChecked);
  const fullLog = join(f.home, "full.log"), machineLog = join(f.home, "machine.log");
  const observations = (path: string) => readFileSync(path, "utf8").trim().split("\n").map((line) => JSON.parse(line));
  assert.deepEqual(observations(fullLog), [[normalize(worktree), firstChecked]]);
  assert.throws(() => readFileSync(machineLog), { code: "ENOENT" });
  const preview = runMain("project", "merge", "P001");
  assert.equal(preview.status, 0, preview.stderr + preview.stdout);
  assert.match(preview.stdout, /알림: PROJECT-CLOSE.md가 없다/);
  const gate = readEvents(dir).findLast((event) => event.data?.finish === 1);
  assert.ok(gate && gate.ok && gate.data!.notices! > 0);
  const firstTarget = wt("rev-parse", "HEAD");
  {
    main("add", write(f.root, "backlogs/manual-side.md", "manual-side"));
    main("commit", "-qm", "PM이 직접 반영할 원본");
    wt("merge", "--no-edit", "main");
    assert.equal(wt("status", "--porcelain"), `M ${dataPath}`);
    assert.match(readFileSync(join(worktree, dataPath), "utf8"), /manual-side/);

    main("add", ...sources(f.root, "main-side"));
    main("add", ...rebuild(f.root));
    main("commit", "-qm", "main 원본과 생성물");
    const mainConflict = f.git("merge-tree", "--write-tree", "main", "project/P001");
    assert.equal(mainConflict.status, 1, mainConflict.stderr + mainConflict.stdout);
    assert.match(mainConflict.stdout, /CONFLICT.*backlogs\/dashboard\/data\.js/);
    // A user driver can leave all three conflicts to the finish command.
    main("config", "merge.pace-dashboard.driver", "false");
    const conflicts = f.git("-C", worktree, "merge-tree", "--write-tree", "HEAD", "main");
    assert.equal(conflicts.status, 1, conflicts.stderr + conflicts.stdout);
    for (const path of [memoryPath, brainPath, dataPath]) assert.ok(conflicts.stdout.includes(`in ${path}`), conflicts.stdout);

    const generated = readFileSync(join(worktree, dataPath), "utf8");
    const edited = generated + "// 사용자 편집\n";
    writeFileSync(join(worktree, dataPath), edited);
    const before = wt("rev-parse", "HEAD");
    const dirty = run("project", "finish", "P001");
    assert.notEqual(dirty.status, 0, dirty.stderr + dirty.stdout);
    assert.equal(wt("rev-parse", "HEAD"), before);
    assert.equal(readFileSync(join(worktree, dataPath), "utf8"), edited);
    assert.equal(wt("status", "--porcelain"), `M ${dataPath}`);
    writeFileSync(join(worktree, dataPath), generated);
  }
  const secondBase = advance("base-second");
  {
    const beforeDraft = wt("rev-parse", "HEAD");
    writeFileSync(draft, "사용자 초안");
    const stopped = run("project", "finish", "P001");
    assert.notEqual(stopped.status, 0, stopped.stderr + stopped.stdout);
    assert.match(stopped.stdout, /마감 전.*검토한 변경.*커밋/);
    assert.equal(readFileSync(draft, "utf8"), "사용자 초안");
    assert.equal(wt("rev-parse", "HEAD"), beforeDraft);
    writeFileSync(draft, "기준");

  }
  const secondChecks: string[][] = [];
  {
    writeFileSync(pauseMachine, "");
    const rejected = run("project", "finish", "P001");
    assert.notEqual(rejected.status, 0, rejected.stderr + rejected.stdout);
    assert.match(rejected.stdout, /기계 검사 실패/);
    secondChecks.push([normalize(worktree), wt("rev-parse", "HEAD")]);
    unlinkSync(pauseMachine);
    reviewed("실패한 기계 검사 기록", join(dir, "log.jsonl"));
  }
  const second = run("project", "finish", "P001");
  assert.equal(second.status, 0, second.stderr + second.stdout);
  const secondChecked = wt("rev-parse", "HEAD^");
  wt("merge-base", "--is-ancestor", secondBase, secondChecked);
  assert.deepEqual(observations(fullLog), [[normalize(worktree), firstChecked]]);
  secondChecks.push([normalize(worktree), secondChecked]);
  assert.deepEqual(observations(machineLog), secondChecks);
  {
    for (const path of [memoryPath, brainPath, dataPath]) {
      const contents = wt("show", `${secondChecked}:${path}`);
      assert.match(contents, /main-side/);
      assert.match(contents, /project-side/);
      assert.doesNotMatch(contents, /<<<<<<<|사용자 편집/);
    }
    assert.match(wt("show", `${secondChecked}:${dataPath}`), /manual-side/);
    assert.equal(main("config", "--get", "merge.pace-dashboard.driver"), "false");
    const wrong = runMain("project", "merge", "P001", "--yes", "--by", "coordinator", "--commit", firstTarget);
    assert.notEqual(wrong.status, 0, wrong.stderr + wrong.stdout);
    assert.match(wrong.stderr + wrong.stdout, /승인한 SHA/);
    assert.equal(main("rev-parse", "HEAD"), secondBase);
  }
  const thirdBase = advance("base-breaks-machine");
  const failed = run("project", "finish", "P001");
  assert.notEqual(failed.status, 0, failed.stderr + failed.stdout);
  assert.match(failed.stdout, /기계 검사 실패/);
  const rejectedHead = wt("rev-parse", "HEAD");
  wt("merge-base", "--is-ancestor", thirdBase, rejectedHead);
  assert.deepEqual(observations(fullLog), [[normalize(worktree), firstChecked]]);
  assert.deepEqual(observations(machineLog), [...secondChecks, [normalize(worktree), rejectedHead]]);
  const merge = runMain("project", "merge", "P001", "--yes", "--by", "coordinator", "--commit", rejectedHead);
  assert.notEqual(merge.status, 0, merge.stderr + merge.stdout);
  assert.equal(main("rev-parse", "HEAD"), thirdBase);
});

test("T04: 완료 전 태스크도 검사 후보의 경로 안전을 확인한다", () => {
  if (process.platform === "win32") return; // Windows can require an additional privilege for symlinks.
  const { f, dir, worktree, reviewed } = mergeFixture();
  const run = (...args: string[]) => runPace(args, { cwd: worktree, home: f.home, timeout: 60_000 });
  const task = run("project", "task", "P001", "경로 검사");
  assert.equal(task.status, 0, task.stderr + task.stdout);
  const tasks = join(dir, "tasks");
  const taskDir = join(tasks, readdirSync(tasks)[0]!);
  const contract = join(taskDir, "TASK.md");
  unlinkSync(contract);
  symlinkSync(join(f.home, "outside-task.md"), contract);
  reviewed("진행 중 태스크 링크", tasks, join(dir, "PROJECT.md"), join(dir, "log.jsonl"));
  const finish = run("project", "finish", "P001");
  assert.notEqual(finish.status, 0, finish.stderr + finish.stdout);
  assert.match(finish.stdout, /T01: 상태가 완료가 아니다/);
  assert.match(finish.stdout, /TASK\.md.*안전/);
});

for (const branchOnly of [false, true]) test(`merge는 미리보기 승인 SHA를 요구하고 재마감 전 SHA를 거부한다 (브랜치만=${branchOnly})`, () => {
  const { f, worktree, dir, run, reviewed } = mergeFixture();
  const finish = () => {
    const result = run("project", "finish", "P001");
    assert.equal(result.status, 0, result.stdout + result.stderr);
    const target = f.git("-C", worktree, "rev-parse", "HEAD").stdout.trim();
    const receipt = JSON.parse(readFileSync(join(dir, "TEAM-FINISH.json"), "utf8"));
    assert.equal(receipt.kind, "pace-team-finish");
    assert.equal(receipt.checkStatus, "passed");
    return target;
  };
  const preview = (target: string) => {
    const result = f.run("project", "merge", "P001");
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.match(result.stdout, new RegExp(`--yes --commit ${target}`));
  };
  const original = finish();
  preview(original);
  const note = join(worktree, "reviewed.txt");
  writeFileSync(note, "Synthetic reviewed change");
  reviewed("synthetic-change-after-preview", note);
  const target = finish();
  assert.notEqual(target, original);
  const mainHead = f.git("rev-parse", "HEAD").stdout.trim();
  if (branchOnly) {
    assert.equal(f.git("worktree", "remove", worktree).status, 0);
    const status = f.git("status", "--porcelain").stdout;
    assert.equal(f.git("update-ref", "refs/heads/project/P001", mainHead, target).status, 0);
    const moved = f.run("project", "merge", "P001", "--yes", "--by", "coordinator", "--commit", target);
    assert.notEqual(moved.status, 0, moved.stdout + moved.stderr);
    assert.equal(f.git("rev-parse", "HEAD").stdout.trim(), mainHead);
    assert.equal(f.git("status", "--porcelain").stdout, status);
    assert.equal(f.git("update-ref", "refs/heads/project/P001", target, mainHead).status, 0);
  }
  const merge = (...args: string[]) => f.run("project", "merge", "P001", "--yes", "--by", "coordinator", ...args);
  for (const args of [[], ["--commit", original]]) {
    const rejected = merge(...args);
    assert.notEqual(rejected.status, 0, rejected.stdout + rejected.stderr);
    assert.match(rejected.stdout + rejected.stderr, /승인한 SHA/);
    assert.equal(f.git("rev-parse", "HEAD").stdout.trim(), mainHead);
    assert.equal(f.git("rev-parse", "project/P001").stdout.trim(), target);
    assert.equal(existsSync(worktree), !branchOnly);
  }
  preview(target);
  const merged = merge("--commit", target);
  assert.equal(merged.status, 0, merged.stdout + merged.stderr);
  assert.equal(f.git("merge-base", "--is-ancestor", target, "HEAD").status, 0);
  assert.equal(existsSync(worktree), false);
});

for (const mode of ["assume-unchanged", "skip-worktree", "query-failure"] as const) test(`merge는 추적 상태를 숨겼거나 확인에 실패한 워크트리를 보존한다 (${mode})`, () => {
  const { f, worktree, run, reviewed } = mergeFixture();
  const rel = "tracked.txt", tracked = join(worktree, rel);
  writeFileSync(tracked, "Synthetic reviewed content");
  reviewed("synthetic-tracked-content", tracked);
  const finish = run("project", "finish", "P001");
  assert.equal(finish.status, 0, finish.stdout + finish.stderr);
  const preview = f.run("project", "merge", "P001");
  assert.equal(preview.status, 0, preview.stdout + preview.stderr);
  const target = f.git("-C", worktree, "rev-parse", "HEAD").stdout.trim();
  assert.match(preview.stdout, new RegExp(`--yes --commit ${target}`));
  const args = ["project", "merge", "P001", "--yes", "--by", "coordinator", "--commit", target];
  const git = (...params: string[]) => f.git("-C", worktree, ...params);
  let merged: ReturnType<typeof runPace>;
  if (mode === "query-failure") {
    const preload = join(f.home, "tracking-query.mjs"), marker = join(f.home, "tracking-query-failed");
    writeFileSync(preload, `import cp from "node:child_process";
      import { writeFileSync } from "node:fs";
      import { syncBuiltinESMExports } from "node:module";
      const real = cp.spawnSync;
      cp.spawnSync = (file, args, options) => {
        if (file === "git" && args.includes(${JSON.stringify(worktree)}) && args.includes("ls-files") && args.includes("-v")) {
          writeFileSync(${JSON.stringify(marker)}, "queried");
          return { status: 1, stdout: "", stderr: "Synthetic tracking query failed" };
        }
        return real(file, args, options);
      };
      syncBuiltinESMExports();
    `);
    merged = runPace(args, { cwd: f.root, home: f.home, env: { NODE_OPTIONS: `--import=${pathToFileURL(preload).href}` } });
    assert.equal(readFileSync(marker, "utf8"), "queried");
  } else {
    assert.equal(git("update-index", `--${mode}`, "--", rel).status, 0);
    writeFileSync(tracked, "Synthetic hidden edit");
    assert.equal(git("status", "--porcelain").stdout, "", "일반 Git 상태에는 편집이 표시되지 않는다");
    merged = f.run(...args);
    assert.equal(readFileSync(tracked, "utf8"), "Synthetic hidden edit");
    assert.equal(git("ls-files", "-v", "--", rel).stdout.trim(), `${mode === "assume-unchanged" ? "h" : "S"} ${rel}`);
  }
  assert.equal(merged.status, 0, merged.stdout + merged.stderr);
  assert.match(merged.stdout, /worktree 추적 상태가 숨겨졌거나 확인할 수 없어 제거하지 않았다/);
  assert.equal(f.git("merge-base", "--is-ancestor", target, "HEAD").status, 0);
  assert.equal(f.git("show", `HEAD:${rel}`).stdout, "Synthetic reviewed content");
  assert.equal(git("rev-parse", "HEAD").stdout.trim(), target);
  assert.equal(f.git("rev-parse", "project/P001").stdout.trim(), target);
  assert.ok(f.git("worktree", "list", "--porcelain").stdout.includes(worktree));
});

for (const actor of [undefined, "user", "coordinator"] as const) test(`T05: 병합 사건의 실행 주체 (${actor ?? "미지정"})`, () => {
  const { f, worktree, run, dir } = mergeFixture();
  const finish = run("project", "finish", "P001");
  assert.equal(finish.status, 0, finish.stdout + finish.stderr);
  const target = f.git("-C", worktree, "rev-parse", "HEAD").stdout.trim();
  const before = f.git("rev-parse", "HEAD").stdout.trim();
  if (!actor) {
    const omitted = f.run("project", "merge", "P001", "--yes", "--commit", target);
    assert.equal(omitted.status, 2, omitted.stdout + omitted.stderr);
    assert.match(omitted.stderr, /--by.*coordinator.*user/);
    assert.equal(f.git("rev-parse", "HEAD").stdout.trim(), before);
    assert.equal(f.git("-C", worktree, "rev-parse", "HEAD").stdout.trim(), target);
    assert.equal(readEvents(dir).some((row) => row.type === "merge"), false);
    return;
  }
  const by = ["--by", actor];
  const rejected = f.run("project", "merge", "P001", "--yes", "--commit", before, ...by);
  assert.notEqual(rejected.status, 0, rejected.stdout + rejected.stderr);
  assert.match(rejected.stderr + rejected.stdout, /승인한 SHA/);
  assert.equal(f.git("rev-parse", "HEAD").stdout.trim(), before);
  const merged = f.run("project", "merge", "P001", "--yes", "--commit", target, ...by);
  assert.equal(merged.status, 0, merged.stdout + merged.stderr);
  const rows = readEvents(f.dir).filter((row) => row.type === "merge" && row.ok);
  assert.equal(rows.length, 1);
  assert.equal(rows[0]!.by, actor);
  assert.equal(rows[0]!.msg, "merge");
  const stats = f.run("project", "stats", "P001", "--json");
  assert.equal(stats.status, 0, stats.stdout + stats.stderr);
  const result = JSON.parse(stats.stdout);
  assert.equal(result.project.merge, rows[0]!.ts);
});

test("T05: Codex 팀장 호출 행의 사용량에는 같은 작업 경로의 자식 세션 사용량을 넣지 않는다", async () => {
  const { recordLeadCall } = await import("../src/project/team-calls.ts");
  const { collectProjectStats } = await import("../src/project/tokens.ts");
  const f = fixture(), dir = basename(f.dir);
  const repo = { root: f.root, mainRoot: f.root, branch: "main", base: "main", inWorktree: false };
  const ref = { id: "P001", dir, name: "마감 합성", branch: "project/P001", worktree: f.root };
  const at = (seconds: number) => new Date(Date.UTC(2026, 0, 1, 0, 0, seconds)).toISOString();
  writeFileSync(join(f.dir, "PROJECT.md"), "# Fixture\n\n| T01 | 검증 | 완료 | |\n");
  recordMetric(f.dir, { ts: at(0), project: ref.id, cmd: "start", ok: true, msg: "start: codex · launch launched",
    role: { name: "pace-project-lead", source: "project", definition: ".pace/team/agents/pace-project-lead.md", hash: "a".repeat(64),
      method: "prompt", model: "codex-fixture", settingsStatus: "arguments", toolsPermissionApplied: false, runtimeObserved: false } });
  recordMetric(f.dir, { ts: at(10), project: ref.id, cmd: "task", task: "T01", ok: true });
  recordMetric(f.dir, { ts: at(30), project: ref.id, cmd: "done", task: "T01", ok: true });
  const codex = join(f.home, ".codex"), sessions = join(codex, "sessions");
  mkdirSync(sessions, { recursive: true });
  const rollout = (id: string, source: unknown, input: number, output: number) => writeFileSync(join(sessions, `${id}.jsonl`), [
    { type: "session_meta", payload: { cwd: f.root, id, source } },
    { type: "event_msg", timestamp: at(20), payload: { type: "token_count", info: { total_token_usage: { input_tokens: input, output_tokens: output } } } },
  ].map((line) => JSON.stringify(line)).join("\n") + "\n");
  rollout("team-lead", "cli", 100, 10);
  rollout("child", { subagent: { thread_spawn: { parent_thread_id: "team-lead", agent_role: "pace-implementer" } } }, 30, 5);
  const options = { home: f.home, env: { CODEX_HOME: codex } };
  const totals = collectProjectStats(repo, ref, options).taskTokens[0]!.tokens.find((entry) => entry.tool === "Codex")!;
  assert.deepEqual([totals.usage.input, totals.usage.output], [130, 15]);
  const row = recordLeadCall(repo, ref, "T01", options);
  assert.deepEqual([row?.tokens.input.value, row?.tokens.output.value], [100, 10]);
});
