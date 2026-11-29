import { test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, existsSync, rmSync, linkSync, mkdirSync, readFileSync, readdirSync, renameSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { basename, join, sep } from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
import { runPace, sessionFreeEnv, tempDir } from "./helpers.ts";
import { EXECUTION_CHECK_RULE, parseTeamSource } from "../src/team/model.ts";
function fixture() {
  const parent = tempDir("pace-project-role-"), root = join(parent, "app"), home = tempDir("pace-project-role-home-");
  mkdirSync(root); mkdirSync(join(root, "docs"));
  const config = join(home, "git-config"); writeFileSync(config, "");
  const env = { ...sessionFreeEnv(), HOME: home, USERPROFILE: home, GIT_CONFIG_GLOBAL: config, GIT_CONFIG_SYSTEM: config };
  const git = (...args: string[]) => { const r = spawnSync("git", ["-C", root, ...args], { env, encoding: "utf8" }); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
  git("init", "-q", "-b", "main"); git("config", "user.name", "test"); git("config", "user.email", "test@example.com");
  writeFileSync(join(root, "AGENTS.md"), "# fixture\n");
  writeFileSync(join(root, "docs/README.md"), "# fixture\n\n## 환경\n\n- 검사: `true`\n- 보안 검사: `true`\n");
  const run = (...args: string[]) => runPace(args, { cwd: root, home, env, timeout: 30000 });
  assert.equal(run("team", "new", "builder", "--role", "maker").status, 0);
  git("add", "-A"); git("commit", "-qm", "fixture");
  const created = run("project", "new", "role-test"); assert.equal(created.status, 0, created.stderr);
  const worktree = join(parent, "app.wt/P001");
  return { root, home, env, git, run, worktree };
}
test("project role: a checkout with a legacy source still starts and records that path", () => {
  const f = fixture();
  const legacy = ".pace/team/builder.md";
  renameSync(join(f.root, ".pace/team/agents/builder.md"), join(f.root, legacy));
  f.git("add", ".pace/team");
  f.git("commit", "-qm", "legacy team layout");
  const result = f.run("project", "start", "P001", "--role", "builder", "--agent", "codex", "--no-launch");
  assert.equal(result.status, 0, result.stderr);
  assert.equal(starts(f.worktree).at(-1)!.role.definition, legacy);
});
test("project role RED: explicit member is accepted and no-launch carries the role", () => {
  const { run, worktree } = fixture();
  const r = run("project", "start", "P001", "--role", "builder", "--agent", "codex", "--no-launch");
  assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /builder/);
  assert.equal(existsSync(worktree), true);
  const dir = join(worktree, "projects", readdirSync(join(worktree, "projects")).find((s) => s.startsWith("P001_"))!);
  assert.match(readFileSync(join(dir, "PROJECT.md"), "utf8"), /^- 팀 측정: v1$/m);
  assert.equal(readFileSync(join(dir, "log.jsonl"), "utf8").trim().split("\n").map((line) => JSON.parse(line)).find((e) => e.type === "start").data.teamMetricsVersion, 1);
});
test("project role RED: missing member is rejected before worktree creation", () => {
  const { run, worktree } = fixture();
  const r = run("project", "start", "P001", "--role", "missing", "--no-launch");
  assert.notEqual(r.status, 0); assert.match(r.stderr, /팀 역할이 없다/); assert.equal(existsSync(worktree), false);
});

test("project role: no-role workerSpec matches the decision-rights golden", async () => {
  const { workerSpec } = await import("../src/project/harness.ts");
  const ref = { id: "P123", dir: "P123_261124_role-test", name: "role-test", branch: "project/P123", worktree: "/fixture/app.wt/P123" };
  assert.equal(workerSpec(ref, ref.worktree), readFileSync(new URL("./fixtures/worker-spec-before-role.txt", import.meta.url), "utf8"));
});

/** 시작 한 장이 늘 담아야 하는 것 — 항목 제목과 검토·한도의 핵심 문장. 옛 절차 줄은 없어야 한다. */
const ONE_PAGE = [
  /\[목표\] projects\/\S+\/PROJECT\.md의 목적.*백로그의 목표·정의.*작업 위치\(worktree\)/,
  /\[완료 정의\] .*"항상 ~이다".*실제 사용 경로.*TASK\.md.*링크.*pace project finish P\d{3} 성공 후.*worker_done/,
  /\[넘지 않을 선\] AGENTS\.md.*검사 코드·테스트와 비밀·보안 검사.*새 양식·검사·명령·프로젝트별 스위치.*로그와 팀 역할.*푸시·배포·삭제·외부 전송·main 병합·설치를 하지 않는다.*허브에 인계/,
  /\[방법\] 태스크의 선택·순서·방법과 병렬 실행은 PM.*팀 에이전트.*목표·완료 정의·넘지 않을 선.*다른 파일.*그 태스크의 파일만/,
  /\[검토\] 태스크마다 구현 전 계약 검토 한 번과 구현 후 테스터·검토자 각 한 번이 기본.*배정·재호출은 PM.*사전 판정과 태스크별 검토 횟수는 구현·완료의 조건이 아니다.*보안·데이터 손실 지적.*병합 대상의 허브 검토.*references\/finish\.md/,
  /\[한도\] .*프로젝트 예산\(시간 우선.*pace project stats P\d{3}.*허브.*계정 사용 한도에 닿으면 멈추고 알린다.*유료 초과 사용은 하지 않는다.*두 번째로 돌아오면.*설계로 없애기.*한계를 기록하고 끝내기.*문제 해결자 호출/,
  /\[마감\] main을 워크트리에 반영한 결합본에서 전체 검사를 한 번.*같은 충돌이 커밋마다 반복되면 main을 merge.*현재 마감 명령의 검사 순서.*병합 뒤 허브가 main에/,
  /\[로그\] 결정과 이유를 사건 로그.*보고하기 전에 로그의 자체 판단.*합의된 목적·기준·범위와 대조.*한 일·막힌 곳·다음에 바꿀 것.*역할 이름.*원문·비밀은 사건 로그에 남기지 않는다.*references\/commands\.md/,
  /\[허브에 올릴 것\] 새 유료 비용·계정·권한 또는 비밀 노출.*릴리즈·배포·외부 전송·저장소 밖 삭제.*프로젝트 목적 변경·포기.*보안·데이터 손실 위험을 안은 병합 또는 보안 검사 생략.*사람만 할 수 있는 일.*마감 때 모아 요청.*references\/decision-rights\.md.*그 밖은 허브가 결정하고 기록.*ask 명령.*"main 판단"/,
];
function assertOnePage(spec: string, label: string): void {
  for (const item of ONE_PAGE) assert.match(spec, item, label);
  assert.doesNotMatch(spec, /TASK\.md → 구현 → 테스트/, label);
  for (const old of ["upper_review", "budget_exhausted", "test_failures", "reviewer.md#"]) assert.equal(spec.includes(old), false, `${label}: ${old}`);
  assert.match(spec, /pace-project-dev 스킬에서 명령과 파일 위치/, label);
}

test("project role: workerSpec is one page of goal, done, limits — not the procedure", async () => {
  const { workerSpec } = await import("../src/project/harness.ts");
  const ref = { id: "P123", dir: "P123_261124_role-test", name: "role-test", branch: "project/P123", worktree: "/fixture/app.wt/P123" };
  const spec = workerSpec(ref, ref.worktree);
  assertOnePage(spec, "no role");
  const lines = spec.split("\n");
  const heads = lines.slice(1).map((line) => /^\[([^\]]+)\]/.exec(line)?.[1]);
  assert.deepEqual(heads, ["목표", "완료 정의", "넘지 않을 선", "방법", "검토", "한도", "마감", "로그", "허브에 올릴 것"], "항목 하나당 한 줄");
});

test("project role: every start path hands the one page — role/no-role × Orca/--no-launch", () => {
  for (const role of [true, false]) {
    const f = fixture(), orca = fakeOrca(f.home);
    const roleArgs = role ? ["--role", "builder"] : [];
    const manual = f.run("project", "start", "P001", "--agent", "codex", ...roleArgs, "--no-launch");
    assert.equal(manual.status, 0, manual.stderr);
    const command = manual.stdout.split("직접 열기: ")[1]!;
    assertOnePage(command, `--no-launch role=${role}`);
    if (role) assert.match(command, /먼저 \.pace\/team\/agents\/builder\.md를 읽고/);
    const launched = runPace(["project", "start", "P001", "--agent", "codex", "--launch", ...roleArgs], { cwd: f.root, home: f.home, env: { ...f.env, ...orca.env }, timeout: 30000 });
    assert.equal(launched.status, 0, launched.stderr);
    const args = orca.calls().filter((a) => a[1] === "worker-start").at(-1)!;
    const spec = args[args.indexOf("--spec") + 1]!;
    assertOnePage(spec, `Orca role=${role}`);
    assert.equal(spec.startsWith("먼저 .pace/team/agents/builder.md를 읽고"), role);
  }
});

test("project role: workerSpec and all team sources apply the same decision and execution boundary", async () => {
  const { workerSpec } = await import("../src/project/harness.ts");
  const ref = { id: "P123", dir: "P123_261124_role-test", name: "role-test", branch: "project/P123", worktree: "/fixture/app.wt/P123" };
  const spec = workerSpec(ref, ref.worktree);
  const prohibited = "푸시·배포·삭제·외부 전송";
  assert.ok(spec.includes(`${prohibited}·main 병합·설치를 하지 않는다. 필요하면 허브에 인계한다.`));
  assert.match(spec, /owner 결정 정본은 pace-project-dev의 references\/decision-rights\.md다\. 그 밖은 허브가 결정하고 기록/);
  assert.match(spec, /막힌 결정이나 장애는 근거와 함께 허브에 보낸다/);

  const root = join(import.meta.dirname, "..");
  const sourceDir = join(root, ".pace/team/agents");
  const sources = readdirSync(sourceDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
    .map((entry) => join(sourceDir, entry.name));
  assert.ok(sources.length > 0, "팀 원본을 적어도 하나 대조한다");
  const template = join(root, "templates/team/member.md");
  const { roles: rolePolicies } = JSON.parse(readFileSync(join(root, ".pace/team/required-roles.json"), "utf8")) as { roles: { role: string; scope: "hub" | "worktree"; conditional: boolean }[] };
  const hubRoles = new Set(rolePolicies.filter((policy) => policy.scope === "hub").map((policy) => policy.role));
  // 조건부로 호출되어 해결안을 반환하는 역할만 호출 PM에게 해결안·결정 요청을 돌려준다.
  const solutionRoles = new Set(rolePolicies.filter((policy) => policy.conditional).map((policy) => policy.role));
  for (const filename of [...sources, template]) {
    const text = readFileSync(filename, "utf8").replace(/\r\n/g, "\n");
    const paragraphs = text.split("\n\n");
    const index = paragraphs.indexOf(EXECUTION_CHECK_RULE);
    assert.notEqual(index, -1, `${filename}: 실행 전 대조 계약 v1`);
    const supplement = paragraphs[index + 1] ?? "";
    assert.match(supplement, /먼저 조사.*실행을 보류.*HANDOFF 수신자.*호출자/, filename);
    assert.match(supplement, /decision-rights\.md`의 A로 판정/, filename);
    assert.ok(supplement.includes(`${prohibited} 금지와 병합 인계`), filename);
    assert.match(supplement, /독립 작업은 계속/, filename);
    if (filename === template) {
      assert.match(text, /구현자·검토자·테스터는 워크트리 lead에게, lead는 허브 PM에게 인계/, filename);
      continue;
    }
    const member = parseTeamSource(text, basename(filename, ".md"));
    const roleSpec = workerSpec(ref, ref.worktree, { member, source: "option", settings: { model: "fixture" } });
    const [instruction, ...workerInstructions] = roleSpec.split("\n");
    assert.ok(instruction!.includes(member.source) && instruction!.includes(member.hash), filename);
    assert.equal(workerInstructions.join("\n"), spec, filename);
    if (solutionRoles.has(member.name)) {
      assert.ok(text.includes("`HANDOFF: <호출 PM> | 해결안·검증 계획 또는 결정 요청 | 근거`"), filename);
      continue;
    }
    const receiver = /`HANDOFF: ([^|]+) \| 요청 \| 근거`/.exec(text)?.[1];
    if (member.role === "lead" || hubRoles.has(member.name)) assert.equal(receiver, "허브 PM", filename);
    else assert.match(receiver ?? "", /^(?:pace-project-lead|호출자)$/, filename);
  }
  const decision = readFileSync(join(root, "skills/pace-project-dev/references/decision-rights.md"), "utf8");
  assert.match(decision, /릴리즈, 배포, 외부 전송, 저장소 밖 삭제/);
  assert.ok(decision.includes(`워크트리는 ${prohibited}을 수행하지 않고`));
});
function projectPath(root: string): string {
  return join(root, "projects", readdirSync(join(root, "projects")).find((name) => name.startsWith("P001_"))!, "PROJECT.md");
}
function fakeOrca(home: string, mode: "ok" | "unknown" | "fail" = "ok") {
  const log = join(home, "orca-calls.jsonl"), command = join(home, "fake-orca"), preload = join(home, "orca-preload.mjs");
  writeFileSync(preload, `import cp from 'node:child_process'; import fs from 'node:fs'; import {syncBuiltinESMExports} from 'node:module'; const real=cp.spawnSync; cp.spawnSync=(file,args,options)=>{if(file!==${JSON.stringify(command)})return real(file,args,options);fs.appendFileSync(${JSON.stringify(log)},JSON.stringify(args)+'\\n');const bad=args[1]==='worker-start'&&${JSON.stringify(mode)}!=='ok';return {status:bad&&${JSON.stringify(mode)}==='fail'?1:0,signal:null,pid:0,stdout:JSON.stringify(bad?{ok:false,error:{code:${JSON.stringify(mode === "unknown" ? "outcome_unknown" : "setup_failed")}}}:{ok:true,result:args[1]==='run-current'?{runId:'fake-run'}:{dispatchId:'fake-dispatch'}}),stderr:''};};syncBuiltinESMExports();`);
  return { env: { ORCA_STRUCTURED_SESSION: "1", ORCA_CLI_COMMAND: command, NODE_OPTIONS: `--import=${pathToFileURL(preload).href}` }, calls: () => existsSync(log) ? readFileSync(log, "utf8").trim().split("\n").map((line) => JSON.parse(line) as string[]) : [] };
}
function starts(worktree: string) {
  return readFileSync(join(projectPath(worktree), "../log.jsonl"), "utf8").trim().split("\n").map((line) => JSON.parse(line)).filter((event) => event.type === "start");
}
const xhighBuilderSource = ".pace/team/agents/builder.md";
function promoteBuilder(f: ReturnType<typeof fixture>): string {
  const promoted = join(f.root, xhighBuilderSource);
  const text = readFileSync(promoted, "utf8").replace("tier: medium", "tier: xhigh");
  writeFileSync(promoted, text);
  f.git("add", ".pace/team"); f.git("commit", "-qm", "xhigh role");
  return text;
}

for (const [host, model, effort] of [
  ["claude", "claude-fable-5-2", "high"],
  ["codex", "gpt-6.2-astra", "medium"],
] as const) test(`project role ${host}: xhigh settings and start row`, async () => {
  const f = fixture(), orca = fakeOrca(f.home);
  const definition = promoteBuilder(f);
  const args = ["project", "start", "P001", "--agent", host, "--role", "builder"];
  const run = (...extra: string[]) => runPace([...args, ...extra], { cwd: f.root, home: f.home, env: { ...f.env, ...orca.env }, timeout: 30000 });
  const launched = run();
  assert.equal(launched.status, 0, launched.stderr);
  const worker = orca.calls().find((entry) => entry[1] === "worker-start")!;
  const value = (flag: string) => worker[worker.indexOf(flag) + 1];
  assert.equal(value("--model"), model);
  assert.equal(value("--effort"), effort);
  assert.ok(value("--spec")?.startsWith(`먼저 ${xhighBuilderSource}를 읽고`));
  const stored = starts(f.worktree).at(-1)!;
  assert.equal(stored.role.definition, xhighBuilderSource);
  assert.deepEqual(stored.data, { teamMetricsVersion: 1 });
  assert.equal(stored.role.model, model);
  assert.equal(stored.role.effort, effort);
  const { readEvents } = await import("../src/project/event-log.ts");
  const { readTeamEvents } = await import("../src/project/team-input.ts");
  const dir = join(projectPath(f.worktree), "..");
  for (const read of [readEvents(dir), readTeamEvents(dir, "P001")!]) {
    const restored = read.find((event) => event.type === "start")!;
    assert.deepEqual(restored.role, stored.role);
    assert.deepEqual(restored.data, { teamMetricsVersion: 1 });
    assert.equal(restored.role!.hash, createHash("sha256").update(definition.replaceAll("\r\n", "\n")).digest("hex"));
  }
  assert.equal(f.run("worker", "set", host, "tier.xhigh.model", "xhigh-override").status, 0);
  assert.equal(f.run("worker", "set", host, "tier.xhigh.effort", "low").status, 0);
  const relaunched = run("--launch");
  assert.equal(relaunched.status, 0, relaunched.stderr);
  assert.equal(starts(f.worktree).at(-1)!.role.model, "xhigh-override");
  assert.equal(starts(f.worktree).at(-1)!.role.effort, "low");
});

test("project role: both start readers reject unknown definition paths including the removed xhigh folder", async () => {
  const { readEvents } = await import("../src/project/event-log.ts");
  const { readTeamEvents } = await import("../src/project/team-input.ts");
  const dir = tempDir("pace-role-record-");
  const role = { name: "builder", source: "option", definition: ".pace/team/agents/builder.md", hash: "a".repeat(64), method: "prompt", model: "fixture-model", effort: "medium", settingsStatus: "planned", toolsPermissionApplied: false, runtimeObserved: false } as const;
  const start = { ts: "2026-11-26T00:00:00Z", p: "P001", type: "start", by: "cli", ok: true, msg: "start", role, data: { teamMetricsVersion: 1 } } as const;
  const path = join(dir, "log.jsonl");
  writeFileSync(path, JSON.stringify(start) + "\n");
  assert.equal(readEvents(dir).length, 1);
  assert.equal(readTeamEvents(dir, "P001")!.length, 1);
  for (const bad of [
    { ...start, role: { ...role, name: "other" } },
    ...[".pace/team/agents/other.md", ".pace/team/agents-xhigh/builder.md", ".pace/team/other/builder.md", ".pace/team/agents/../builder.md", ".pace/team/agents/*.md"]
      .map((definition) => ({ ...start, role: { ...role, definition } })),
  ]) {
    writeFileSync(path, JSON.stringify(bad) + "\n");
    assert.deepEqual(readEvents(dir), []);
    assert.throws(() => readTeamEvents(dir, "P001"), /팀 사건 로그 손상/);
  }
});

test("project role: xhigh source rejects unsafe file types, bytes and size", async () => {
  const f = fixture();
  const original = promoteBuilder(f);
  const { resolveWorkerRole } = await import("../src/team/worker-role.ts");
  const path = join(f.root, xhighBuilderSource);
  const resolve = (ref?: string) => resolveWorkerRole(f.root, "PROJECT.md", { role: "builder", agent: "codex", ref, env: { PACE_HOME: f.home } });
  for (const malformed of [Buffer.from([0xff]), " ".repeat(65537)]) {
    writeFileSync(path, malformed);
    f.git("add", xhighBuilderSource); f.git("commit", "-qm", "invalid source fixture");
    assert.throws(() => resolve());
    assert.throws(() => resolve("HEAD"));
  }
  unlinkSync(path);
  mkdirSync(path);
  assert.throws(() => resolve());
  if (process.platform === "win32") return;
  const outside = join(f.home, "outside.md");
  writeFileSync(outside, original);
  const parked = path + ".fixture-dir";
  renameSync(path, parked);
  symlinkSync(outside, path);
  f.git("add", xhighBuilderSource); f.git("commit", "-qm", "linked source fixture");
  assert.throws(() => resolve());
  assert.throws(() => resolve("HEAD"));
  assert.equal(readFileSync(outside, "utf8"), original);
});

test("project role: xhigh source edits during preparation hold launch", () => {
  const f = fixture(), orca = fakeOrca(f.home);
  promoteBuilder(f);
  writeFileSync(join(f.root, "prepare.mjs"), `import { appendFileSync } from "node:fs"; appendFileSync(${JSON.stringify(xhighBuilderSource)}, "\\nPREPARED-XHIGH-CHANGE\\n");\n`);
  const docs = join(f.root, "docs/README.md");
  writeFileSync(docs, readFileSync(docs, "utf8") + "- worktree 준비: `node prepare.mjs`\n");
  f.git("add", "docs", "prepare.mjs"); f.git("commit", "-qm", "prepare");
  const result = runPace(["project", "start", "P001", "--role", "builder", "--agent", "codex"], { cwd: f.root, home: f.home, env: { ...f.env, ...orca.env }, timeout: 30000 });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /준비 뒤 달라졌다/);
  assert.deepEqual(orca.calls(), []);
  assert.match(readFileSync(join(f.worktree, xhighBuilderSource), "utf8"), /PREPARED-XHIGH-CHANGE/);
});

for (const host of ["claude", "codex"]) test(`project role ${host}: argv overrides, default effort, and start provenance`, () => {
  const f = fixture(), orca = fakeOrca(f.home);
  writeFileSync(join(f.home, "worker-settings.json"), JSON.stringify({ [host]: { model: `worker-${host}`, effort: "general" } }));
  writeFileSync(join(f.home, "worker-tiers.json"), JSON.stringify({ [host]: { medium: { model: `tier-${host}`, effort: "high" } } }));
  const cases = [
    { flags: [], model: `tier-${host}`, effort: "high" },
    { flags: ["--model", "explicit-model"], model: "explicit-model", effort: "high" },
    { flags: ["--effort", "low"], model: `tier-${host}`, effort: "low" },
    { flags: ["--model", "explicit-model", "--effort", "medium"], model: "explicit-model", effort: "medium" },
    { flags: ["--effort", "default"], model: `tier-${host}`, effort: undefined },
  ];
  for (const [index, c] of cases.entries()) {
    const r = runPace(["project", "start", "P001", "--agent", host, "--role", "builder", ...(index ? ["--launch"] : []), ...c.flags], { cwd: f.root, home: f.home, env: { ...f.env, ...orca.env }, timeout: 30000 });
    assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /작업자를 띄웠다/);
    const args = orca.calls().filter((a) => a[1] === "worker-start").at(-1)!;
    const value = (flag: string) => args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined;
    assert.equal(value("--model"), c.model); assert.equal(value("--effort"), c.effort);
    assert.equal(value("--agent"), host);
    assert.match(value("--spec")!, /^먼저 \.pace\/team\/agents\/builder\.md를 읽고/);
    assert.match(value("--spec")!, /적재하지 못하면.*보류/);
    assertOnePage(value("--spec")!, host);
    const event = starts(f.worktree).at(-1)!;
    assert.equal(event.role.name, "builder"); assert.equal(event.role.source, "option");
    assert.equal(event.role.definition, ".pace/team/agents/builder.md"); assert.match(event.role.hash, /^[a-f0-9]{64}$/);
    assert.equal(event.role.model, c.model); assert.equal(event.role.effort, c.effort);
    assert.equal(event.role.method, "prompt"); assert.equal(event.role.settingsStatus, "arguments");
    assert.equal(event.role.toolsPermissionApplied, false); assert.equal(event.role.runtimeObserved, false);
    assert.equal(JSON.stringify(event).includes(f.home), false);
  }
});
test("project role: PROJECT selection, explicit precedence, existing launch requirement, and worktree source", () => {
  const f = fixture();
  assert.equal(f.run("team", "new", "quality", "--role", "reviewer").status, 0);
  f.git("add", ".pace/team"); f.git("commit", "-qm", "quality");
  const path = projectPath(f.root); writeFileSync(path, readFileSync(path, "utf8").replace(/^- 작업자 역할:.*$/m, "- 작업자 역할: builder"));
  const r = f.run("project", "start", "P001", "--agent", "codex", "--no-launch"); assert.equal(r.status, 0, r.stderr);
  assert.equal(starts(f.worktree).at(-1)!.role.source, "project"); assert.equal(starts(f.worktree).at(-1)!.role.name, "builder");
  assert.equal(starts(f.worktree).at(-1)!.role.settingsStatus, "planned");
  const rejected = f.run("project", "start", "P001", "--role", "quality"); assert.notEqual(rejected.status, 0); assert.match(rejected.stderr, /--launch/);
  const override = f.run("project", "start", "P001", "--role", "quality", "--launch", "--agent", "codex", "--no-launch"); assert.equal(override.status, 0, override.stderr);
  assert.equal(starts(f.worktree).at(-1)!.role.name, "quality"); assert.equal(starts(f.worktree).at(-1)!.role.source, "option");
  const actual = projectPath(f.worktree); writeFileSync(actual, readFileSync(actual, "utf8").replace("- 작업자 역할: builder", "- 작업자 역할: quality"));
  const resumed = f.run("project", "start", "P001", "--launch", "--agent", "codex", "--no-launch"); assert.equal(resumed.status, 0, resumed.stderr);
  assert.equal(starts(f.worktree).at(-1)!.role.name, "quality"); assert.equal(starts(f.worktree).at(-1)!.role.source, "project");
});
test("project role: a team and native files do not imply a default role", () => {
  for (const host of ["claude", "codex", "cursor"]) {
    const f = fixture(), orca = fakeOrca(f.home);
    assert.equal(f.run("team", "sync").status, 0); f.git("add", ".claude", ".codex"); f.git("commit", "-qm", "native files");
    const r = runPace(["project", "start", "P001", "--agent", host], { cwd: f.root, home: f.home, env: { ...f.env, ...orca.env }, timeout: 30000 }); assert.equal(r.status, 0, r.stderr);
    const args = orca.calls().find((a) => a[1] === "worker-start")!;
    const spec = args[args.indexOf("--spec") + 1]!;
    const dir = projectPath(f.worktree).split(sep).at(-2)!;
    const expected = readFileSync(new URL("./fixtures/worker-spec-before-role.txt", import.meta.url), "utf8").replaceAll("P123_261124_role-test", dir).replaceAll("P123", "P001").replaceAll("/fixture/app.wt/P001", f.worktree);
    assert.equal(spec, expected); assert.equal(args[args.indexOf("--agent") + 1], host);
    assert.equal(args.includes("--effort"), false);
    assert.equal(args.includes("--model"), host !== "cursor");
    if (host !== "cursor") assert.equal(args[args.indexOf("--model") + 1], host === "codex" ? "gpt-6.2-sol" : "claude-opus-5-5");
    assert.equal(Object.hasOwn(starts(f.worktree).at(-1)!, "role"), false);
  }
});
test("project role: nonhost, unsafe name/settings and misplaced option fail before any worker", () => {
  for (const flags of [["--role", "../outside"], ["--role", "builder", "--agent", "cursor"], ["--role", "builder", "--model", "--danger"], ["--role", "builder", "--effort", "bad\nvalue"]]) {
    const f = fixture(), orca = fakeOrca(f.home);
    const r = runPace(["project", "start", "P001", "--agent", "codex", ...flags], { cwd: f.root, home: f.home, env: { ...f.env, ...orca.env } });
    assert.notEqual(r.status, 0, r.stdout); assert.equal(existsSync(f.worktree), false); assert.deepEqual(orca.calls(), []);
  }
  const f = fixture(); assert.notEqual(f.run("project", "check", "P001", "T01", "--role", "builder").status, 0);
});
test("project role: draft source is preserved and only committed role enters a new worktree", async () => {
  const f = fixture(), path = join(f.root, ".pace/team/agents/builder.md"), original = readFileSync(path, "utf8");
  writeFileSync(path, original + "\nUNCOMMITTED-ROLE-MARKER\n");
  const r = f.run("project", "start", "P001", "--role", "builder", "--agent", "codex", "--no-launch"); assert.equal(r.status, 0, r.stderr);
  assert.equal(readFileSync(join(f.worktree, ".pace/team/agents/builder.md"), "utf8"), original);
  assert.equal(readFileSync(path, "utf8").includes("UNCOMMITTED-ROLE-MARKER"), true);
  const { parseTeamSource } = await import("../src/team/model.ts");
  assert.equal(starts(f.worktree).at(-1)!.role.hash, parseTeamSource(original, "builder").hash);
  assert.equal(readFileSync(join(projectPath(f.worktree), "../log.jsonl"), "utf8").includes("UNCOMMITTED-ROLE-MARKER"), false);
});

test("project role: preparation edits hold launch and preserve the prepared worktree", () => {
  const f = fixture(), orca = fakeOrca(f.home);
  writeFileSync(join(f.root, "prepare.mjs"), "import {appendFileSync} from 'node:fs'; appendFileSync('.pace/team/agents/builder.md','\\nPREPARED-CHANGE\\n');\n");
  const docs = join(f.root, "docs/README.md"); writeFileSync(docs, readFileSync(docs, "utf8") + "- worktree 준비: `node prepare.mjs`\n");
  f.git("add", "docs", "prepare.mjs"); f.git("commit", "-qm", "prepare");
  const r = runPace(["project", "start", "P001", "--role", "builder", "--agent", "codex"], { cwd: f.root, home: f.home, env: { ...f.env, ...orca.env }, timeout: 30000 });
  assert.notEqual(r.status, 0); assert.match(r.stderr, /준비 뒤 달라졌다/); assert.deepEqual(orca.calls(), []);
  assert.equal(existsSync(f.worktree), true); assert.match(readFileSync(join(f.worktree, ".pace/team/agents/builder.md"), "utf8"), /PREPARED-CHANGE/);
});
test("project role: restored branch reads its own committed PROJECT and source before creation", () => {
  const f = fixture();
  assert.equal(f.run("project", "start", "P001", "--role", "builder", "--agent", "codex", "--no-launch").status, 0);
  for (const args of [["add", "-A"], ["commit", "-qm", "checkpoint"]]) {
    const r = spawnSync("git", ["-C", f.worktree, ...args], { env: f.env, encoding: "utf8" }); assert.equal(r.status, 0, r.stderr);
  }
  const original = readFileSync(join(f.worktree, ".pace/team/agents/builder.md"), "utf8");
  f.git("worktree", "remove", f.worktree);
  writeFileSync(join(f.root, ".pace/team/agents/builder.md"), "INVALID MAIN DRAFT");
  const r = f.run("project", "start", "P001", "--role", "builder", "--agent", "codex", "--no-launch"); assert.equal(r.status, 0, r.stderr);
  assert.equal(readFileSync(join(f.worktree, ".pace/team/agents/builder.md"), "utf8"), original);
  assert.equal(readFileSync(join(f.root, ".pace/team/agents/builder.md"), "utf8"), "INVALID MAIN DRAFT");
});
test("project role: existing source links and malformed source fail without a worker", { skip: process.platform === "win32" ? "file symlink privilege varies on Windows" : false }, () => {
  const f = fixture(), orca = fakeOrca(f.home);
  assert.equal(f.run("project", "start", "P001", "--role", "builder", "--agent", "codex", "--no-launch").status, 0);
  const source = join(f.worktree, ".pace/team/agents/builder.md"), outside = join(f.home, "outside.md");
  const original = readFileSync(source, "utf8"); writeFileSync(outside, original); unlinkSync(source); symlinkSync(outside, source);
  const run = () => runPace(["project", "start", "P001", "--role", "builder", "--launch", "--agent", "codex"], { cwd: f.root, home: f.home, env: { ...f.env, ...orca.env } });
  assert.notEqual(run().status, 0); assert.equal(readFileSync(outside, "utf8"), original); assert.deepEqual(orca.calls(), []);
  unlinkSync(source); writeFileSync(source, "invalid"); assert.notEqual(run().status, 0); assert.deepEqual(orca.calls(), []);
});
test("project role: settings and shell metacharacters are a single quoted value", { skip: process.platform === "win32" ? "POSIX shell quoting; argv capture is tested on every platform" : false }, () => {
  const f = fixture(), orca = fakeOrca(f.home), model = "model;$(touch sentinel-role)", bin = join(f.home, "bin");
  const r = runPace(["project", "start", "P001", "--role", "builder", "--agent", "codex", "--model", model], { cwd: f.root, home: f.home, env: { ...f.env, ...orca.env }, timeout: 30000 }); assert.equal(r.status, 0, r.stderr);
  const args = orca.calls().find((a) => a[1] === "worker-start")!; assert.equal(args[args.indexOf("--model") + 1], model);
  const manual = f.run("project", "start", "P001", "--role", "builder", "--launch", "--agent", "codex", "--model", model, "--no-launch"); assert.equal(manual.status, 0, manual.stderr);
  const command = manual.stdout.split("직접 열기: ")[1]!.trim();
  mkdirSync(bin); const recorded = join(f.home, "manual-args.json");
  const fake = join(bin, "codex"); writeFileSync(fake, `#!/usr/bin/env node\nrequire('node:fs').writeFileSync(${JSON.stringify(recorded)},JSON.stringify(process.argv.slice(2)));\n`); chmodSync(fake, 0o755);
  const executed = spawnSync("sh", ["-c", command], { env: { ...f.env, PATH: `${bin}:${process.env.PATH}` }, encoding: "utf8" }); assert.equal(executed.status, 0, executed.stderr);
  const captured = JSON.parse(readFileSync(recorded, "utf8")) as string[];
  assert.equal(captured[captured.indexOf("--model") + 1], model); assert.match(captured.at(-1)!, /^먼저 \.pace\/team\/agents\/builder\.md/);
  assert.equal(existsSync(join(f.worktree, "sentinel-role")), false);
});
test("project role: start record validation preserves legacy events and rejects malformed role rows", async () => {
  const { recordEvent, readEvents, validateEvent } = await import("../src/project/event-log.ts");
  const { validStartRole } = await import("../src/project/role-record.ts");
  const dir = tempDir("pace-role-record-"), role = { name: "builder", source: "option", definition: ".pace/team/builder.md", hash: "a".repeat(64), method: "prompt", model: "fixture-model", effort: "medium", settingsStatus: "arguments", toolsPermissionApplied: false, runtimeObserved: false } as const;
  const base = { ts: "2026-11-24T00:00:00Z", p: "P001", type: "start", by: "cli", ok: true, msg: "start" } as const;
  assert.equal(recordEvent(dir, base), true); assert.equal(recordEvent(dir, { ...base, role }), true);
  assert.equal(readEvents(dir).length, 2); assert.equal(Object.hasOwn(readEvents(dir)[0]!, "role"), false); assert.deepEqual(readEvents(dir)[1]!.role, role);
  for (const bad of [null, [], { ...role, hash: "bad" }, { ...role, definition: "../outside" }, { ...role, runtimeObserved: true }, { ...role, toolsPermissionApplied: true }, { ...role, model: "-danger" }, { ...role, model: "x".repeat(1025) }, { ...role, effort: "bad\nvalue" }, { ...role, extra: "not allowed" }]) {
    assert.equal(validStartRole(bad), false); assert.throws(() => validateEvent({ ...base, role: bad } as never));
    writeFileSync(join(dir, "log.jsonl"), JSON.stringify({ ...base, role: bad }) + "\n", { flag: "a" });
  }
  assert.throws(() => validateEvent({ ...base, type: "note", role }));
  assert.equal(readEvents(dir).length, 2, "strict read policy excludes malformed rows without changing valid legacy start");
});

test("project role: role-free legacy PROJECT may be large and hardlinked", async () => {
  const f = fixture(), path = projectPath(f.root);
  const text = readFileSync(path, "utf8") + "\n## Large legacy body\n" + "x".repeat(70000);
  writeFileSync(path, text); linkSync(path, join(f.home, "legacy-project-copy.md"));
  const result = f.run("project", "start", "P001", "--agent", "codex", "--no-launch");
  assert.equal(result.status, 0, result.stderr); assert.equal(existsSync(f.worktree), true);
  assert.equal(Object.hasOwn(starts(f.worktree).at(-1)!, "role"), false);
  assert.equal(readFileSync(join(f.home, "legacy-project-copy.md"), "utf8"), text);
  const { resolveWorkerRole } = await import("../src/team/worker-role.ts");
  assert.equal(resolveWorkerRole(f.root, `projects/${projectPath(f.root).split(sep).at(-2)!}/PROJECT.md`, { ref: "project/P001", projectRef: "project/P001", agent: "codex", env: f.env }), undefined);
});
test("project role: ref PROJECT names use literal Git paths", async () => {
  const f = fixture(), folder = "P321_261124_[literal]", dir = join(f.root, "projects", folder);
  mkdirSync(dir); writeFileSync(join(dir, "PROJECT.md"), "# fixture\n\n- 작업자 역할: builder\n\n## 목적\nfixture\n");
  f.git("add", "projects"); f.git("commit", "-qm", "literal project fixture");
  const { resolveWorkerRole } = await import("../src/team/worker-role.ts");
  assert.equal(resolveWorkerRole(f.root, `projects/${folder}/PROJECT.md`, { ref: "HEAD", projectRef: "HEAD", agent: "codex", env: f.env })!.member.name, "builder");
});
test("project role: normalization guidance names CRLF to LF UTF-8 SHA256", async () => {
  const f = fixture(), { resolveWorkerRole, roleInstruction } = await import("../src/team/worker-role.ts");
  const path = join(f.root, ".pace/team/agents/builder.md"), lf = readFileSync(path, "utf8");
  writeFileSync(path, lf.replace(/\n/g, "\r\n"));
  const role = resolveWorkerRole(f.root, `projects/${projectPath(f.root).split(sep).at(-2)!}/PROJECT.md`, { role: "builder", agent: "codex", env: f.env })!;
  assert.match(roleInstruction(role), /CRLF.*LF.*UTF-8.*SHA256/);
  assert.equal(roleInstruction(role).includes(role.member.hash), true);
  assert.equal(role.member.hash, createHash("sha256").update(lf).digest("hex"));
});
test("project role: unsafe settings reach semantic preflight and never create a worker", async () => {
  const { hasSecret } = await import("../src/project/secrets.ts");
  const synthetic = "gh" + "p_" + "x".repeat(36);
  assert.equal(hasSecret(synthetic), true);
  const cases = [
    { label: "leading dash", args: ["--model=-x"] },
    { label: "oversize model", args: ["--model", "x".repeat(1025)] },
    { label: "secret candidate", args: ["--model", synthetic] },
    { label: "C1 control", args: ["--model", "model\u0085value"] },
    { label: "bidi control", args: ["--model", "model\u202evalue"] },
    { label: "tier surrogate", args: [], tier: { model: "\ud800" } },
    { label: "tier oversize", args: [], tier: { effort: "x".repeat(1025) } },
  ];
  for (const c of cases) {
    const f = fixture(), orca = fakeOrca(f.home);
    if (c.tier) writeFileSync(join(f.home, "worker-tiers.json"), JSON.stringify({ codex: { medium: c.tier } }));
    const r = runPace(["project", "start", "P001", "--agent", "codex", "--role", "builder", ...c.args], { cwd: f.root, home: f.home, env: { ...f.env, ...orca.env } });
    assert.notEqual(r.status, 0, c.label); assert.equal(existsSync(f.worktree), false, c.label);
    assert.equal(orca.calls().length, 0, c.label); assert.equal(r.stderr.includes(synthetic), false);
  }
});
test("project role: secret-looking member names never reach logs or diagnostics", async () => {
  const { hasSecret } = await import("../src/project/secrets.ts"), { validStartRole } = await import("../src/project/role-record.ts");
  const name = "sk-" + "x".repeat(30); assert.equal(hasSecret(name), true);
  const f = fixture(), orca = fakeOrca(f.home);
  const result = runPace(["project", "start", "P001", "--role", name, "--agent", "codex"], { cwd: f.root, home: f.home, env: { ...f.env, ...orca.env } });
  assert.notEqual(result.status, 0); assert.equal(result.stderr.includes(name), false);
  assert.equal(existsSync(f.worktree), false); assert.equal(orca.calls().length, 0);
  const log = join(projectPath(f.root), "../log.jsonl");
  if (existsSync(log)) assert.equal(readFileSync(log, "utf8").includes(name), false);
  assert.equal(validStartRole({ name, source: "option", definition: `.pace/team/${name}.md`, hash: "a".repeat(64), method: "prompt", model: "fixture", settingsStatus: "planned", toolsPermissionApplied: false, runtimeObserved: false }), false);
});
test("project role: invalid PROJECT names and deleted PROJECT-selected sources hold before workers", () => {
  for (const name of ["../outside", "missing"]) {
    const f = fixture(), orca = fakeOrca(f.home), path = projectPath(f.root);
    writeFileSync(path, readFileSync(path, "utf8").replace(/^- 작업자 역할:.*$/m, `- 작업자 역할: ${name}`));
    const r = runPace(["project", "start", "P001", "--agent", "codex"], { cwd: f.root, home: f.home, env: { ...f.env, ...orca.env } });
    assert.notEqual(r.status, 0); assert.equal(existsSync(f.worktree), false); assert.equal(orca.calls().length, 0);
  }
  const f = fixture(), orca = fakeOrca(f.home), path = projectPath(f.root);
  writeFileSync(path, readFileSync(path, "utf8").replace(/^- 작업자 역할:.*$/m, "- 작업자 역할: builder"));
  assert.equal(f.run("project", "start", "P001", "--agent", "codex", "--no-launch").status, 0);
  unlinkSync(join(f.worktree, ".pace/team/agents/builder.md"));
  const r = runPace(["project", "start", "P001", "--agent", "codex", "--launch"], { cwd: f.root, home: f.home, env: { ...f.env, ...orca.env } });
  assert.notEqual(r.status, 0); assert.equal(orca.calls().length, 0);
});
test("project role: unknown and failed launches retain distinct statuses without automatic retries", () => {
  for (const [mode, status] of [["unknown", "unconfirmed"], ["fail", "rejected"]] as const) {
    const f = fixture(), orca = fakeOrca(f.home, mode);
    const r = runPace(["project", "start", "P001", "--role", "builder", "--agent", "codex"], { cwd: f.root, home: f.home, env: { ...f.env, ...orca.env }, timeout: 30000 });
    assert.equal(r.status, 0, r.stderr); assert.equal(starts(f.worktree).at(-1)!.role.settingsStatus, status);
    assert.equal(starts(f.worktree).at(-1)!.ok, true, "legacy command-result semantics are preserved");
    assert.equal(orca.calls().filter((args) => args[1] === "worker-start").length, 1);
  }
});

// ── P018 T01: `project new` fills the worker role only from exactly one committed lead ──
// owner decision A-1: a Git without --no-lazy-fetch never fills the role, so fill expectations need one that has it.
const fillsOnly = { skip: spawnSync("git", ["--no-lazy-fetch", "--version"]).status === 0 ? false : "this Git lacks --no-lazy-fetch: new leaves the role blank (owner A-1)" };
function leadRepo(setup: (t: { root: string; run: (...args: string[]) => ReturnType<typeof runPace>; git: (...args: string[]) => string }) => void, extra: (t: { root: string; git: (...args: string[]) => string }) => void = () => {}, newEnv: (env: NodeJS.ProcessEnv, root: string) => NodeJS.ProcessEnv = (env) => env) {
  const parent = tempDir("pace-project-lead-"), root = join(parent, "app"), home = tempDir("pace-project-lead-home-");
  mkdirSync(root); mkdirSync(join(root, "docs"));
  const config = join(home, "git-config"); writeFileSync(config, "");
  const env = { ...sessionFreeEnv(), HOME: home, USERPROFILE: home, GIT_CONFIG_GLOBAL: config, GIT_CONFIG_SYSTEM: config };
  const git = (...args: string[]) => { const r = spawnSync("git", ["-C", root, ...args], { env, encoding: "utf8" }); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
  git("init", "-q", "-b", "main"); git("config", "user.name", "test"); git("config", "user.email", "test@example.com");
  writeFileSync(join(root, "AGENTS.md"), "# fixture\n");
  writeFileSync(join(root, "docs/README.md"), "# fixture\n\n## 환경\n\n- 검사: `true`\n- 보안 검사: `true`\n");
  const run = (...args: string[]) => runPace(args, { cwd: root, home, env, timeout: 30000 });
  setup({ root, run, git });
  git("add", "-A"); git("commit", "-qm", "fixture");
  extra({ root, git });
  const created = runPace(["project", "new", "lead-test"], { cwd: root, home, env: newEnv(env, root), timeout: 30000 });
  return { root, home, env, git, run, created, worktree: join(parent, "app.wt/P001") };
}
const roleLine = (root: string) => /^- 작업자 역할:.*$/m.exec(readFileSync(projectPath(root), "utf8"))![0];
const blankRole = /^- 작업자 역할:[ \t]*(?:<!--.*?-->)?[ \t]*$/;
const leadSource = ".pace/team/agents/pm.md";
const withLead = ({ run }: { run: (...args: string[]) => ReturnType<typeof runPace> }) => {
  assert.equal(run("team", "new", "builder", "--role", "maker").status, 0);
  assert.equal(run("team", "new", "pm", "--role", "lead").status, 0);
};

test("P018 T01 S-1: one committed lead fills the new PROJECT role and start selects it", fillsOnly, () => {
  const f = leadRepo((t) => { withLead(t); writeFileSync(join(t.root, ".pace/team/resources.md"), "# 자원\n"); });
  assert.equal(f.created.status, 0, f.created.stderr);
  assert.match(roleLine(f.root), /^- 작업자 역할: pm <!-- 팀 구성원 이름 하나\..*-->$/);
  const r = f.run("project", "start", "P001", "--agent", "codex", "--no-launch"); assert.equal(r.status, 0, r.stderr);
  const start = starts(f.worktree).at(-1)!;
  assert.equal(start.role.name, "pm"); assert.equal(start.role.source, "project"); assert.equal(start.role.definition, leadSource);
});

const blankCases: [string, Parameters<typeof leadRepo>[0], Parameters<typeof leadRepo>[1]?][] = [
  ["no lead", ({ run }) => assert.equal(run("team", "new", "builder", "--role", "maker").status, 0)],
  ["two leads", (t) => { withLead(t); assert.equal(t.run("team", "new", "pm2", "--role", "lead").status, 0); }],
  ["no team folder", () => {}],
  ["malformed lead", (t) => { withLead(t); writeFileSync(join(t.root, leadSource), "not a team source\n"); }],
  ["lead in both locations", (t) => { withLead(t); writeFileSync(join(t.root, ".pace/team/pm.md"), readFileSync(join(t.root, leadSource), "utf8")); }],
  ["corrupt maker beside a valid lead", (t) => { withLead(t); writeFileSync(join(t.root, ".pace/team/agents/builder.md"), "---\nname: builder\n---\n"); }],
  ["committed agents folder is a file beside a valid legacy lead", ({ run, root }) => {
    assert.equal(run("team", "new", "pm", "--role", "lead").status, 0); renameSync(join(root, leadSource), join(root, ".pace/team/pm.md"));
    rmSync(join(root, ".pace/team/agents"), { recursive: true }); writeFileSync(join(root, ".pace/team/agents"), "x\n");
  }],
  ["committed member names that differ only by case beside a valid lead", withLead, ({ root, git }) => {
    const blob = spawnSync("git", ["-C", root, "hash-object", "-w", "--stdin"], { input: readFileSync(join(root, ".pace/team/agents/builder.md"), "utf8").replace("name: builder", "name: Builder") }).stdout.toString().trim();
    git("update-index", "--add", "--cacheinfo", `100644,${blob},.pace/team/agents/Builder.md`); git("commit", "-qm", "case twin"); git("reset", "-q", "--hard");
  }],
  ["committed case alias of the agents folder beside a valid legacy lead", ({ run, root }) => {
    assert.equal(run("team", "new", "pm", "--role", "lead").status, 0); renameSync(join(root, leadSource), join(root, ".pace/team/pm.md"));
    rmSync(join(root, ".pace/team/agents"), { recursive: true }); writeFileSync(join(root, ".pace/team/Agents"), "x\n");
  }],
  ["agents entry with an upper-case extension beside a valid legacy lead", ({ run, root }) => {
    assert.equal(run("team", "new", "pm", "--role", "lead").status, 0); renameSync(join(root, leadSource), join(root, ".pace/team/pm.md"));
    writeFileSync(join(root, ".pace/team/agents/pm.MD"), "x\n");
  }],
  ["compatibility alias of the agents folder beside a valid legacy lead", ({ run, root }) => {
    assert.equal(run("team", "new", "pm", "--role", "lead").status, 0); renameSync(join(root, leadSource), join(root, ".pace/team/pm.md"));
    rmSync(join(root, ".pace/team/agents"), { recursive: true }); writeFileSync(join(root, ".pace/team/agent\u017f"), "x\n");
  }],
  ["committed maker path is a folder beside a valid lead", (t) => {
    withLead(t); const path = join(t.root, ".pace/team/agents/builder.md"); unlinkSync(path); mkdirSync(path); writeFileSync(join(path, "inner.txt"), "x\n");
  }],
  ["new lead file left uncommitted", ({ run }) => assert.equal(run("team", "new", "builder", "--role", "maker").status, 0),
    ({ root }) => writeFileSync(join(root, leadSource), readFileSync(join(root, ".pace/team/agents/builder.md"), "utf8").replace("name: builder", "name: pm").replace("role: maker", "role: lead"))],
  ["committed maker edited to lead but uncommitted", ({ run }) => assert.equal(run("team", "new", "pm", "--role", "maker").status, 0),
    ({ root }) => writeFileSync(join(root, leadSource), readFileSync(join(root, leadSource), "utf8").replace("role: maker", "role: lead"))],
];
if (process.platform !== "win32") blankCases.push(["linked lead source", (t) => {
  withLead(t); const real = join(t.root, "pm-real.md"); renameSync(join(t.root, leadSource), real); symlinkSync(real, join(t.root, leadSource));
}]);
for (const [name, setup, extra] of blankCases) test(`P018 T01 S-2: ${name} leaves the role blank and new succeeds`, () => {
  const f = leadRepo(setup, extra);
  assert.equal(f.created.status, 0, f.created.stderr);
  assert.match(roleLine(f.root), blankRole);
  const r = f.run("project", "start", "P001", "--agent", "codex", "--no-launch"); assert.equal(r.status, 0, r.stderr);
  const start = starts(f.worktree).at(-1)!;
  assert.equal(start.ok, true); assert.equal(Object.hasOwn(start, "role"), false); assert.equal(start.data?.teamMetricsVersion, undefined);
});

test("P018 T01 S-3: a new-filled lead launches with its definition, tier settings and team measurement", fillsOnly, async () => {
  const f = leadRepo(withLead), orca = fakeOrca(f.home);
  assert.equal(f.created.status, 0, f.created.stderr);
  const r = runPace(["project", "start", "P001", "--agent", "claude"], { cwd: f.root, home: f.home, env: { ...f.env, ...orca.env }, timeout: 30000 });
  assert.equal(r.status, 0, r.stderr);
  const worker = orca.calls().find((entry) => entry[1] === "worker-start")!;
  const value = (flag: string) => worker[worker.indexOf(flag) + 1];
  const definition = readFileSync(join(f.root, leadSource), "utf8");
  const hash = createHash("sha256").update(definition.replaceAll("\r\n", "\n")).digest("hex");
  const first = value("--spec")!.split("\n")[0]!;
  assert.ok(first.startsWith(`먼저 ${leadSource}를 읽고 팀 구성원 pm의 정의대로 일한다`), first);
  assert.ok(first.includes(hash));
  assert.equal(value("--model"), "claude-opus-5-5"); assert.equal(value("--effort"), "high");
  const start = starts(f.worktree).at(-1)!;
  assert.deepEqual(start.data, { teamMetricsVersion: 1 }); assert.equal(start.role.settingsStatus, "arguments"); assert.equal(start.role.hash, hash);
  const { readEvents } = await import("../src/project/event-log.ts");
  const { hasTeamContract } = await import("../src/project/team-contract.ts");
  const path = projectPath(f.worktree);
  assert.equal(hasTeamContract("P001", readFileSync(path, "utf8"), false, readEvents(join(path, ".."))), true);
});

test("P018 T01 S-4: an older blank PROJECT stays role-free even when a lead exists", () => {
  const f = fixture();
  assert.match(roleLine(f.root), blankRole);
  assert.equal(f.run("team", "new", "pm", "--role", "lead").status, 0); f.git("add", ".pace/team"); f.git("commit", "-qm", "lead");
  const r = f.run("project", "start", "P001", "--agent", "codex", "--no-launch"); assert.equal(r.status, 0, r.stderr);
  const start = starts(f.worktree).at(-1)!;
  assert.equal(Object.hasOwn(start, "role"), false); assert.equal(start.data?.teamMetricsVersion, undefined);
  assert.doesNotMatch(readFileSync(projectPath(f.worktree), "utf8"), /^- 팀 측정: v1$/m);
});

test("P018 T01 S-4: a new-filled role with a non-role host is refused before any worktree, branch or worker", fillsOnly, async () => {
  const f = leadRepo(withLead), orca = fakeOrca(f.home);
  assert.equal(f.created.status, 0, f.created.stderr); assert.match(roleLine(f.root), /^- 작업자 역할: pm /);
  const r = runPace(["project", "start", "P001", "--agent", "cursor"], { cwd: f.root, home: f.home, env: { ...f.env, ...orca.env }, timeout: 30000 });
  assert.notEqual(r.status, 0); assert.match(r.stderr, /팀 역할은 --agent claude\|codex에서 지원한다/);
  assert.equal(existsSync(f.worktree), false); assert.equal(f.git("branch", "--list", "project/P001"), ""); assert.deepEqual(orca.calls(), []);
  const path = projectPath(f.root), log = join(path, "../log.jsonl");
  const events = existsSync(log) ? readFileSync(log, "utf8").trim().split("\n").filter(Boolean).map((line) => JSON.parse(line)) : [];
  const startRows = events.filter((event) => event.type === "start");
  assert.equal(startRows.length, 1); assert.equal(startRows[0].ok, false);
  assert.equal(Object.hasOwn(startRows[0], "role"), false); assert.equal(startRows[0].data?.teamMetricsVersion, undefined);
  const { readEvents } = await import("../src/project/event-log.ts");
  const { hasTeamContract } = await import("../src/project/team-contract.ts");
  assert.equal(hasTeamContract("P001", readFileSync(path, "utf8"), false, readEvents(join(path, ".."))), false);
});

test("P018 T01 S-1: a small lead checked out with CRLF still fills and starts", fillsOnly, () => {
  const f = leadRepo((t) => { withLead(t); writeFileSync(join(t.root, ".gitattributes"), "*.md text eol=crlf\n"); });
  assert.equal(f.created.status, 0, f.created.stderr); assert.match(roleLine(f.root), /^- 작업자 역할: pm /);
  const r = f.run("project", "start", "P001", "--agent", "codex", "--no-launch"); assert.equal(r.status, 0, r.stderr);
  assert.equal(starts(f.worktree).at(-1)!.role.name, "pm");
});

const padTo = (path: string, size: number) => writeFileSync(path, readFileSync(path, "utf8") + "\n" + "xxxxxxxxx\n".repeat(Math.floor((size - readFileSync(path).length - 1) / 10)));
test("P018 T01 S-1: a large LF lead kept LF by eol=lf despite core.autocrlf=true still fills and starts", fillsOnly, () => {
  const f = leadRepo((t) => { withLead(t); padTo(join(t.root, leadSource), 65000); writeFileSync(join(t.root, ".gitattributes"), "*.md text eol=lf\n"); t.git("config", "core.autocrlf", "true"); });
  assert.equal(f.created.status, 0, f.created.stderr); assert.match(roleLine(f.root), /^- 작업자 역할: pm /);
  const r = f.run("project", "start", "P001", "--agent", "codex", "--no-launch"); assert.equal(r.status, 0, r.stderr);
  assert.equal(starts(f.worktree).at(-1)!.role.name, "pm");
});

test("P018 T01 S-1: a full-width look-alike folder beside a valid legacy lead still fills and starts", fillsOnly, () => {
  const f = leadRepo(({ run, root }) => { assert.equal(run("team", "new", "pm", "--role", "lead").status, 0); renameSync(join(root, leadSource), join(root, ".pace/team/pm.md")); rmSync(join(root, ".pace/team/agents"), { recursive: true }); writeFileSync(join(root, ".pace/team/\uff41\uff47\uff45\uff4e\uff54\uff53"), "x\n"); });
  assert.equal(f.created.status, 0, f.created.stderr); assert.match(roleLine(f.root), /^- 작업자 역할: pm /);
  const r = f.run("project", "start", "P001", "--agent", "codex", "--no-launch"); assert.equal(r.status, 0, r.stderr);
  assert.equal(starts(f.worktree).at(-1)!.role.name, "pm");
});

test("P018 T01 S-1: a lead with ident but no $Id marker still fills and starts", fillsOnly, () => {
  const f = leadRepo((t) => { withLead(t); writeFileSync(join(t.root, ".gitattributes"), "*.md ident\n"); });
  assert.equal(f.created.status, 0, f.created.stderr); assert.match(roleLine(f.root), /^- 작업자 역할: pm /);
  const r = f.run("project", "start", "P001", "--agent", "codex", "--no-launch"); assert.equal(r.status, 0, r.stderr);
});

test("P018 T01 S-1: a main-only relative attributes file that the new worktree will not see does not blank a lead that fits", fillsOnly, () => {
  const f = leadRepo((t) => { withLead(t); padTo(join(t.root, leadSource), 65000); t.git("config", "core.attributesFile", "local-attributes"); },
    ({ root }) => writeFileSync(join(root, "local-attributes"), "*.md text eol=crlf\n"));
  assert.equal(f.created.status, 0, f.created.stderr); assert.match(roleLine(f.root), /^- 작업자 역할: pm /);
  const r = f.run("project", "start", "P001", "--agent", "codex", "--no-launch"); assert.equal(r.status, 0, r.stderr);
});

test("P018 T01 boundary: checkout-only growth is outside new; start's existing re-check refuses before any worker", fillsOnly, () => {
  const f = leadRepo((t) => { withLead(t); padTo(join(t.root, leadSource), 65000); writeFileSync(join(t.root, ".gitattributes"), "*.md text eol=crlf\n"); }), orca = fakeOrca(f.home);
  assert.equal(f.created.status, 0, f.created.stderr); assert.match(roleLine(f.root), /^- 작업자 역할: pm /);
  const r = runPace(["project", "start", "P001", "--agent", "codex"], { cwd: f.root, home: f.home, env: { ...f.env, ...orca.env }, timeout: 30000 });
  assert.notEqual(r.status, 0); assert.match(r.stderr, /64KiB|크기/);
  assert.equal(orca.calls().some((call) => call[1] === "worker-start"), false);
});

for (const [name, change] of [
  ["committed lead deleted only in the working tree", (root: string) => unlinkSync(join(root, leadSource))],
  ["committed maker path replaced by a folder only in the working tree", (root: string) => { unlinkSync(join(root, ".pace/team/agents/builder.md")); mkdirSync(join(root, ".pace/team/agents/builder.md")); }],
] as const) test(`P018 T01 S-1: ${name} still fills from the committed HEAD that start checks out`, fillsOnly, () => {
  const f = leadRepo(withLead, ({ root }) => change(root));
  assert.equal(f.created.status, 0, f.created.stderr);
  assert.match(roleLine(f.root), /^- 작업자 역할: pm /);
  const r = f.run("project", "start", "P001", "--agent", "codex", "--no-launch"); assert.equal(r.status, 0, r.stderr);
  const start = starts(f.worktree).at(-1)!;
  assert.equal(start.role.name, "pm"); assert.equal(start.role.source, "project");
});

// ── P018 T01: `new` never lazily fetches a missing role object from a promisor remote ──
// Real Git runs the reads; a `git` shim on PATH only simulates (a) a Git that ignores GIT_NO_LAZY_FETCH but knows
// `--no-lazy-fetch` and (b) an old Git that rejects the option — simulations, not measurements of old binaries.
const realGit = spawnSync(process.platform === "win32" ? "where" : "which", ["git"], { encoding: "utf8" }).stdout.split(/\r?\n/)[0]!.trim();
const realGitLazyOption = spawnSync(realGit, ["--no-lazy-fetch", "--version"]).status === 0;
function partialLead(missing: "none" | "blob" | "tree" | "plain", shim: "real" | "env-ignored" | "old" = "real") {
  const parent = tempDir("pace-project-partial-"), src = join(parent, "src"), root = join(parent, "app"), home = tempDir("pace-project-partial-home-");
  const config = join(home, "git-config"); writeFileSync(config, "");
  const env: NodeJS.ProcessEnv = { ...sessionFreeEnv(), HOME: home, USERPROFILE: home, GIT_CONFIG_GLOBAL: config, GIT_CONFIG_SYSTEM: config };
  const git = (cwd: string, ...args: string[]) => { const r = spawnSync(realGit, ["-C", cwd, ...args], { env, encoding: "utf8" }); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
  mkdirSync(join(src, "docs"), { recursive: true });
  git(src, "init", "-q", "-b", "main"); git(src, "config", "user.name", "test"); git(src, "config", "user.email", "test@example.com");
  writeFileSync(join(src, "AGENTS.md"), "# fixture\n");
  writeFileSync(join(src, "docs/README.md"), "# fixture\n\n## 환경\n\n- 검사: `true`\n- 보안 검사: `true`\n");
  withLead({ run: (...args: string[]) => runPace(args, { cwd: src, home, env, timeout: 30000 }) });
  git(src, "add", "-A"); git(src, "commit", "-qm", "fixture"); git(src, "config", "uploadpack.allowFilter", "true");
  const url = pathToFileURL(src).href;
  if (missing === "plain") git(parent, "clone", "-q", url, root);
  else if (missing === "blob") {
    git(parent, "clone", "-q", "--filter=blob:none", "--no-checkout", url, root);
    git(root, "sparse-checkout", "set", "--no-cone", "/*", `!/${leadSource}`); git(root, "checkout", "-q", "main");
  } else git(parent, "clone", "-q", "--filter=blob:none", url, root);
  if (missing === "tree") {
    // Loose copies of every fetched object, then drop the agents tree: a promisor repository missing one tree.
    const pack = join(root, ".git/objects/pack"), moved = join(parent, "packs"), tree = git(root, "rev-parse", "HEAD:.pace/team/agents");
    renameSync(pack, moved); mkdirSync(pack);
    for (const file of readdirSync(moved).filter((name) => name.endsWith(".pack"))) assert.equal(spawnSync(realGit, ["-C", root, "unpack-objects", "-q"], { env, input: readFileSync(join(moved, file)) }).status, 0);
    unlinkSync(join(root, ".git/objects", tree.slice(0, 2), tree.slice(2)));
  }
  git(root, "config", "user.name", "test"); git(root, "config", "user.email", "test@example.com");
  const fetches = join(parent, "fetch.log"), calls = join(parent, "git.log"), bin = join(parent, "bin"); writeFileSync(fetches, ""); writeFileSync(calls, ""); mkdirSync(bin);
  const uploadPack = join(parent, "upload-pack.sh");
  writeFileSync(uploadPack, `#!/bin/sh\necho "$*" >> '${fetches}'\nexec git-upload-pack "$@"\n`); chmodSync(uploadPack, 0o755);
  git(root, "config", "remote.origin.uploadpack", uploadPack);
  const local = (object: string) => spawnSync(realGit, ["-C", root, "--no-lazy-fetch", "cat-file", "-e", object], { env }).status === 0;
  if (shim !== "real") {
    const old = shim !== "env-ignored";
    writeFileSync(join(bin, "git"), `#!/bin/sh\nunset GIT_NO_LAZY_FETCH\necho "$*" >> '${calls}'\n` +
      (old ? `case " $* " in *" --no-lazy-fetch "*) echo "unknown option: --no-lazy-fetch" >&2; exit 129;; esac\n` : "") +
      `exec '${realGit}' "$@"\n`);
    chmodSync(join(bin, "git"), 0o755);
    env.PATH = `${bin}:${process.env.PATH}`;
  }
  const before = { lead: local(`HEAD:${leadSource}`), agents: local("HEAD:.pace/team/agents") };
  writeFileSync(fetches, ""); writeFileSync(calls, "");
  const created = runPace(["project", "new", "lead-test"], { cwd: root, home, env, timeout: 30000 });
  const lines = (file: string) => readFileSync(file, "utf8").split("\n").filter(Boolean);
  return { root, created, before, fetches: lines(fetches), roleReads: lines(calls).filter((line) => / (ls-tree|cat-file) /.test(` ${line} `)), local };
}
// The fixture checks object presence with the real Git's --no-lazy-fetch; without it presence would be misread.
const posixOnly = { skip: process.platform === "win32" ? "POSIX shell upload-pack logger and git shim" : !realGitLazyOption ? "this Git lacks --no-lazy-fetch for fixture checks" : false };

test("P018 T01 S-1: a supported Git fills the lead in a partial clone whose role objects are already local, with no fetch", posixOnly, () => {
  const f = partialLead("none");
  assert.deepEqual(f.before, { lead: true, agents: true });
  assert.equal(f.created.status, 0, f.created.stderr); assert.match(roleLine(f.root), /^- 작업자 역할: pm /);
  assert.deepEqual(f.fetches, []);
});
for (const [missing, shim] of [["blob", "real"], ["tree", "real"], ["blob", "env-ignored"], ["tree", "env-ignored"]] as const) test(`P018 T01 S-2: a missing ${missing} in a partial clone (${shim} Git) leaves the role blank with no fetch`, posixOnly, () => {
  const f = partialLead(missing, shim);
  assert.equal(missing === "blob" ? f.before.lead : f.before.agents, false);
  assert.equal(f.created.status, 0, f.created.stderr); assert.match(roleLine(f.root), blankRole);
  assert.deepEqual(f.fetches, []);
  assert.equal(f.local(missing === "blob" ? `HEAD:${leadSource}` : "HEAD:.pace/team/agents"), false);
});
for (const missing of ["none", "plain"] as const) test(`P018 T01 S-2: a Git without --no-lazy-fetch (simulated) reads no role object and leaves the role blank (${missing === "none" ? "partial clone" : "plain repository"})`, posixOnly, () => {
  // owner decision A-1: no lazy-fetch guard → no discovery, even where a local read would have been harmless.
  const f = partialLead(missing, "old");
  assert.equal(f.created.status, 0, f.created.stderr); assert.match(roleLine(f.root), blankRole);
  assert.deepEqual(f.roleReads, []); assert.deepEqual(f.fetches, []);
});
test("P018 T01 boundary: a local replacement object is Git's view for new, start and checkout alike", fillsOnly, () => {
  // Out of contract (hub): a user-made `git replace` is applied by checkout and start; new reads the same view.
  const f = leadRepo(({ run }) => {
    assert.equal(run("team", "new", "builder", "--role", "maker").status, 0);
    assert.equal(run("team", "new", "pm", "--role", "maker").status, 0);
  }, ({ root, git }) => {
    const original = git("rev-parse", `HEAD:${leadSource}`);
    const lead = spawnSync("git", ["-C", root, "hash-object", "-w", "--stdin"], { input: readFileSync(join(root, leadSource), "utf8").replace("role: maker", "role: lead") }).stdout.toString().trim();
    git("replace", original, lead);
  });
  assert.equal(f.created.status, 0, f.created.stderr); assert.match(roleLine(f.root), /^- 작업자 역할: pm /);
  const r = f.run("project", "start", "P001", "--agent", "codex", "--no-launch"); assert.equal(r.status, 0, r.stderr);
  assert.equal(starts(f.worktree).at(-1)!.role.name, "pm");
  assert.match(readFileSync(join(f.worktree, leadSource), "utf8"), /^role: lead$/m);
});
test("P018 T01 S-2: HEAD moving between the member listing and the source reads cannot mix two commits", posixOnly, () => {
  // Commit A: pm and review are both leads (blank). Commit B: review becomes a maker, owner a lead.
  // Reading A's names with B's bodies would count only pm and fill it.
  const f = leadRepo(({ run }) => {
    assert.equal(run("team", "new", "pm", "--role", "lead").status, 0);
    assert.equal(run("team", "new", "review", "--role", "lead").status, 0);
  }, ({ root, git }) => {
    const a = git("rev-parse", "HEAD");
    const review = join(root, ".pace/team/agents/review.md");
    writeFileSync(review, readFileSync(review, "utf8").replace("role: lead", "role: maker"));
    writeFileSync(join(root, ".pace/team/agents/owner.md"), readFileSync(join(root, leadSource), "utf8").replace("name: pm", "name: owner"));
    git("add", "-A"); git("commit", "-qm", "B"); const b = git("rev-parse", "HEAD");
    git("reset", "-q", "--hard", a);
    const bin = join(root, "..", "bin"), flag = join(root, "..", "moved"); mkdirSync(bin);
    writeFileSync(join(bin, "git"), `#!/bin/sh\nfor a in "$@"; do case "$a" in .pace/team/agents/) if [ ! -e '${flag}' ]; then : > '${flag}'; '${realGit}' "$@"; s=$?; '${realGit}' -C '${root}' update-ref refs/heads/main ${b}; exit $s; fi;; esac; done\nexec '${realGit}' "$@"\n`);
    chmodSync(join(bin, "git"), 0o755);
  }, (env, root) => ({ ...env, PATH: `${join(root, "..", "bin")}:${process.env.PATH}` }));
  assert.ok(existsSync(join(f.root, "..", "moved")), "the listing ran and HEAD moved");
  assert.equal(f.created.status, 0, f.created.stderr); assert.match(roleLine(f.root), blankRole);
});
test("P018 T01 S-1: thousands of non-member files beside the team still leave the listing readable and fill the lead", fillsOnly, () => {
  // A listing over the old 1 MiB buffer (about 1.2 MB here) must not silently blank a valid lead.
  const f = leadRepo((t) => {
    withLead(t);
    for (let i = 0; i < 4000; i++) writeFileSync(join(t.root, `.pace/team/agents/notes-${String(i).padStart(5, "0")}-${"x".repeat(200)}.txt`), "");
  });
  assert.equal(f.created.status, 0, f.created.stderr); assert.match(roleLine(f.root), /^- 작업자 역할: pm /);
});
test("P018 T01 S-1: role discovery finishes before the project number is taken, so it never widens number→write", { skip: process.platform === "win32" ? "POSIX git shim" : fillsOnly.skip }, () => {
  // A concurrent `new` that claims P001 while discovery is listing the team must push this one to P002.
  const f = leadRepo(withLead, ({ root }) => {
    const bin = join(root, "..", "bin"), flag = join(root, "..", "claimed"); mkdirSync(bin);
    writeFileSync(join(bin, "git"), `#!/bin/sh\nfor a in "$@"; do case "$a" in .pace/team/agents/) if [ ! -e '${flag}' ]; then : > '${flag}'; '${realGit}' -C '${root}' branch project/P001 >/dev/null 2>&1; fi;; esac; done\nexec '${realGit}' "$@"\n`);
    chmodSync(join(bin, "git"), 0o755);
  }, (env, root) => ({ ...env, PATH: `${join(root, "..", "bin")}:${process.env.PATH}` }));
  assert.ok(existsSync(join(f.root, "..", "claimed")), "discovery listed the team and the competing number was claimed");
  assert.equal(f.created.status, 0, f.created.stderr);
  assert.match(f.created.stdout, /projects\/P002_/);
  assert.match(readFileSync(join(f.root, readdirSync(join(f.root, "projects")).filter((n) => n.startsWith("P002_")).map((n) => `projects/${n}/PROJECT.md`)[0]!), "utf8"), /^- 작업자 역할: pm /m);
});
test("project role: done writes the worker role's own call row once, from the CLI", () => {
  const f = fixture();
  assert.equal(f.run("project", "start", "P001", "--role", "builder", "--agent", "codex", "--no-launch").status, 0);
  const run = (...args: string[]) => runPace(args, { cwd: f.worktree, home: f.home, env: f.env, timeout: 30000 });
  const task = run("project", "task", "P001", "work"); assert.equal(task.status, 0, task.stderr);
  const calls = join(projectPath(f.worktree), "../calls/log.jsonl");
  const first = run("project", "done", "P001", "T01"); assert.equal(first.status, 0, first.stdout + first.stderr);
  const rows = readFileSync(calls, "utf8").trim().split("\n").map((line) => JSON.parse(line));
  assert.deepEqual(rows.map((row) => [row.agent, row.task, row.engine, row.route, row.status]), [["builder", "T01", "codex", "manual", "completed"]]);
  assert.equal(typeof rows[0].duration_ms.value, "number");
  const before = readFileSync(calls, "utf8");
  assert.equal(run("project", "done", "P001", "T01").status, 0);
  assert.equal(readFileSync(calls, "utf8"), before);
});
