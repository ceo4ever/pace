import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, existsSync, linkSync, lstatSync, mkdirSync, readFileSync, readdirSync, renameSync, rmdirSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { join, normalize } from "node:path";
import { spawnSync } from "node:child_process";
import { runPace, sessionFreeEnv, tempDir } from "./helpers.ts";
import { parseTeamSource, teamDescription } from "../src/team/model.ts";
import { loadTeamMember } from "../src/team/store.ts";
import { roleContext, teamRoleInstructions } from "../src/team/instructions.ts";
import { readWorkerTiers, resolveTeamSettings, setWorkerTier, WORKER_TIERS } from "../src/core/worker-tiers.ts";
import { resolveWorkerSettings, setWorkerSettings } from "../src/core/worker-settings.ts";

function fixture() {
  const root = tempDir("pace-team-");
  const home = tempDir("pace-team-home-");
  const config = join(home, "empty-git-config"); writeFileSync(config, "");
  const env = { ...sessionFreeEnv(), HOME: home, USERPROFILE: home, GIT_CONFIG_GLOBAL: config, GIT_CONFIG_SYSTEM: config };
  assert.equal(spawnSync("git", ["init", "-q", "-b", "main", root], { env }).status, 0);
  const run = (...args: string[]) => runPace(args, { cwd: root, home, env });
  return { root, home, run };
}

test("team CLI: 첫 커밋 없는 저장소에서 세 역할을 만들고 두 형식의 변경을 검출한다", () => {
  const { root, run } = fixture();
  for (const [name, role] of [["lead", "lead"], ["builder", "maker"], ["quality", "reviewer"]]) {
    const result = run("team", "new", name!, "--role", role!);
    assert.equal(result.status, 0, result.stderr);
  }
  const list = run("team", "list");
  assert.equal(list.status, 0, list.stderr);
  assert.match(list.stdout, /quality.*reviewer/);
  assert.notEqual(run("team", "sync", "--check").status, 0);
  assert.equal(existsSync(join(root, ".claude")), false, "check는 mkdir하지 않는다");
  assert.equal(run("team", "sync").status, 0);
  assert.equal(run("team", "sync", "--check").status, 0);
  for (const name of ["lead", "builder", "quality"]) {
    assert.equal(existsSync(join(root, ".claude", "agents", `${name}.md`)), true);
    assert.equal(existsSync(join(root, ".codex", "agents", `${name}.toml`)), true);
  }
  const source = join(root, ".pace", "team", "agents", "builder.md");
  writeFileSync(source, readFileSync(source, "utf8") + "\n추가 업무 조건\n");
  assert.notEqual(run("team", "sync", "--check").status, 0);
  assert.equal(run("team", "sync").status, 0);
  const output = join(root, ".codex", "agents", "builder.toml");
  writeFileSync(output, readFileSync(output, "utf8") + "\n# 손수정\n");
  assert.notEqual(run("team", "sync", "--check").status, 0);
  assert.equal(run("team", "sync").status, 0);
  assert.equal(run("team", "sync", "--check").status, 0);
});

test("역할 메모리: Git에서 무시한 원문을 추적 가능한 호스트 생성물에 복제하지 않는다", () => {
  const { root, run } = fixture();
  assert.equal(run("team", "new", "builder", "--role", "maker").status, 0);
  assert.equal(run("team", "sync").status, 0);
  const source = ".pace/team/memory/builder/local-note.md";
  const claude = ".claude/agents/builder.md";
  const codex = ".codex/agents/builder.toml";
  const outputPaths = [claude, codex].map((path) => join(root, path));
  const before = outputPaths.map((path) => readFileSync(path, "utf8"));
  const ignore = join(root, ".gitignore");
  writeFileSync(ignore, `${source}\n${claude}\n`);
  const add = ["memory", "add", "--role", "builder", "--name", "Local Note", "--description", "개인 맥락", "--body", "외부 기록 없이 보존할 역할 메모리"];
  const blocked = run(...add);
  assert.notEqual(blocked.status, 0);
  assert.ok(blocked.stderr.includes(normalize(source)), blocked.stderr);
  assert.ok(blocked.stderr.includes(normalize(codex)), blocked.stderr);
  assert.equal(existsSync(join(root, source)), false);
  assert.deepEqual(outputPaths.map((path) => readFileSync(path, "utf8")), before);

  writeFileSync(ignore, `${source}\n${claude}\n${codex}\n`);
  const local = run(...add);
  assert.equal(local.status, 0, local.stderr);
  for (const path of outputPaths) assert.match(readFileSync(path, "utf8"), /개인 맥락/);

  // 동기화 대상이 추적 중이면 ignore 패턴이 있어도 Git이 변경을 기록한다.
  assert.equal(spawnSync("git", ["-C", root, "add", "-f", "--", codex]).status, 0);
  const target = join(root, codex);
  writeFileSync(target, before[1]!);
  const sync = run("team", "sync");
  assert.notEqual(sync.status, 0);
  assert.ok(sync.stderr.includes(normalize(source)), sync.stderr);
  assert.ok(sync.stderr.includes(normalize(codex)), sync.stderr);
  assert.equal(readFileSync(target, "utf8"), before[1]);
});

test("역할 메모리: 쓰기 원칙, 상한과 역할 격리, 기존 생성물 갱신", () => {
  const { root, home, run } = fixture();
  for (const name of ["builder", "quality"]) assert.equal(run("team", "new", name, "--role", "maker").status, 0);
  assert.equal(run("team", "sync").status, 0);
  const paths = [".claude/agents/builder.md", ".codex/agents/builder.toml"].map((path) => join(root, path));
  const other = join(root, ".codex/agents/quality.toml");
  const untouched = "user-owned unrelated fixture\n";
  const sources = ["builder", "quality"].map((name) => join(root, `.pace/team/agents/${name}.md`));
  const sourceBefore = sources.map((path) => readFileSync(path, "utf8"));
  const add = (name: string, description: string, ...args: string[]) => run("memory", "add", "--role", "builder", "--name", name, "--description", description, ...args);
  const descriptions = ["violet orbit", "wind shear", "paper trail", "granite tower", "steady flame", "broken prism", "drifting comet"];
  const otherBefore = readFileSync(other, "utf8");
  writeFileSync(other, untouched);
  assert.equal(add("Memory 1", descriptions[0]!, "--body", "설명 본문").status, 0);
  for (const path of paths) assert.match(readFileSync(path, "utf8"), /violet orbit/);
  assert.equal(readFileSync(other, "utf8"), untouched);
  writeFileSync(other, otherBefore);
  assert.match(add("Duplicate", descriptions[0]!).stderr, /중복.*--role builder/);
  assert.match(add("Too long", "x".repeat(161)).stderr, /길이/);
  const large = runPace(["memory", "add", "--role", "builder", "--name", "Huge body",
    "--description", "too large even with force", "--body", "-", "--force"], { cwd: root, home, input: "x".repeat(65536) });
  assert.match(large.stderr, /64KiB/);
  const secret = "gh" + "p_" + "x".repeat(36);
  const denied = add("Secret", secret, "--force");
  assert.equal(denied.status, 1);
  assert.match(denied.stderr, /비밀/);
  assert.ok(!denied.stderr.includes(secret));
  for (const [i, description] of descriptions.slice(1).entries()) assert.equal(add(`Memory ${i + 2}`, description).status, 0);
  const before = run("memory", "list", "--role", "builder").stdout;
  assert.equal(before.trim().split("\n").length, 7);
  const count = add("Overflow", "overflow landmark", "--force");
  assert.equal(count.status, 1);
  assert.match(count.stderr, /상한 7건.*--role builder/);
  assert.equal(run("memory", "list", "--role", "builder").stdout, before);
  assert.match(run("memory", "show", "memory-1", "--role", "builder").stdout, /설명 본문/);
  assert.equal(run("memory", "list", "--role", "quality").stdout, "");
  assert.equal(run("memory", "list", "--role", "builder", "--project").status, 2);
  assert.equal(run("memory", "update", "memory-1", "--role", "builder", "--description", "rose quartz").status, 0);
  assert.equal(run("team", "sync", "--check").status, 0);
  for (const path of paths) {
    assert.match(readFileSync(path, "utf8"), /rose quartz/);
    assert.doesNotMatch(readFileSync(path, "utf8"), /violet orbit/);
  }
  assert.deepEqual(sources.map((path) => readFileSync(path, "utf8")), sourceBefore);
  unlinkSync(paths[1]!);
  assert.equal(run("memory", "remove", "memory-1", "--role", "builder").status, 0);
  for (const path of paths) assert.doesNotMatch(readFileSync(path, "utf8"), /rose quartz/);
  assert.equal(add("Replacement", "distant waterfall").status, 0);
});

test("역할 메모리: 생성물 초과·소유권·경로 오류에서 기존 기억과 두 출력을 보존한다", () => {
  const { root, run } = fixture();
  assert.equal(run("team", "new", "builder", "--role", "maker").status, 0);
  const add = (name: string, description: string, ...args: string[]) => run("memory", "add", "--role", "builder", "--name", name, "--description", description, ...args);
  assert.equal(add("Keep note", "existing lesson").status, 0);
  const source = join(root, ".pace/team/agents/builder.md");
  const claude = join(root, ".claude/agents/builder.md");
  const codex = join(root, ".codex/agents/builder.toml");
  assert.equal(run("team", "sync").status, 0);
  const pad = 65450 - readFileSync(codex).length - 2;
  writeFileSync(source, readFileSync(source, "utf8") + "\n" + "a".repeat(pad) + "\n");
  assert.equal(run("team", "sync").status, 0);
  assert.equal(run("team", "sync", "--check").status, 0);

  const dir = join(root, ".pace/team/memory/builder");
  const kept = [join(dir, "keep-note.md"), join(dir, "INDEX.md"), claude];
  const before = kept.map((path) => readFileSync(path, "utf8"));
  const codexBefore = readFileSync(codex, "utf8");
  const rejected = (result: ReturnType<typeof run>, reason: RegExp) => {
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stderr, reason);
    assert.equal(result.stdout, "");
    assert.deepEqual(kept.map((path) => readFileSync(path, "utf8")), before);
    assert.deepEqual(readdirSync(dir).sort(), ["INDEX.md", "keep-note.md"]);
  };
  rejected(add("One short note", "One ordinary role-note description.", "--body", "An ordinary fixture body smaller than the advisory limit."), /생성물 크기 초과: \.codex/);
  assert.equal(readFileSync(codex, "utf8"), codexBefore);
  assert.equal(run("team", "sync", "--check").status, 0);

  const lock = join(dir, ".write-lock");
  mkdirSync(lock);
  writeFileSync(claude, before[2]! + "\n");
  assert.match(run("team", "sync").stderr, /역할 메모리 쓰기가 진행 중/);
  assert.equal(readFileSync(claude, "utf8"), before[2]! + "\n");
  assert.equal(readFileSync(codex, "utf8"), codexBefore);
  assert.match(run("memory", "remove", "keep-note", "--role", "builder").stderr, /역할 메모리 쓰기가 진행 중/);
  assert.equal(readFileSync(kept[0]!, "utf8"), before[0]);
  writeFileSync(claude, before[2]!);
  // 기존 잠금은 두 명령 모두 회수하지 않는다.
  assert.deepEqual(readdirSync(lock), []);
  rmdirSync(lock);

  const foreign = "user-owned output\n";
  writeFileSync(codex, foreign);
  rejected(run("memory", "remove", "keep-note", "--role", "builder"), /사용자 소유/);
  assert.equal(readFileSync(codex, "utf8"), foreign);

  unlinkSync(codex);
  mkdirSync(codex);
  rejected(run("memory", "update", "keep-note", "--role", "builder", "--description", "changed lesson"), /일반 파일/);
  assert.deepEqual(readdirSync(codex), []);
});

test("역할 메모리: 저장소 밖을 가리키는 디렉터리·항목 링크를 읽거나 갱신하지 않는다", { skip: process.platform === "win32" }, () => {
  const { root, run } = fixture();
  assert.equal(run("team", "new", "builder", "--role", "maker").status, 0);
  assert.equal(run("team", "sync").status, 0);
  const output = join(root, ".codex/agents/builder.toml");
  const before = readFileSync(output, "utf8");
  const outside = tempDir(), target = join(outside, "entry.md");
  const outsideText = "# outside fixture\n";
  writeFileSync(target, outsideText);
  const parent = join(root, ".pace/team/memory"), dir = join(parent, "builder");
  rmdirSync(dir);
  symlinkSync(outside, dir, "dir");
  const inspect = () => {
    assert.notEqual(run("memory", "list", "--role", "builder").status, 0);
    assert.notEqual(run("memory", "add", "--role", "builder", "--name", "No write", "--description", "new entry").status, 0);
    assert.notEqual(run("team", "sync").status, 0);
    assert.equal(readFileSync(output, "utf8"), before);
    assert.deepEqual(readdirSync(outside), ["entry.md"]);
    assert.equal(readFileSync(target, "utf8"), outsideText);
  };
  inspect();
  unlinkSync(dir);
  mkdirSync(dir);
  const file = join(dir, "entry.md");
  symlinkSync(target, file, "file");
  inspect();
  unlinkSync(file);
  linkSync(target, file);
  inspect();
});

test("역할 공통 지시 갱신은 원본 지문을 유지하고 두 호스트 생성물 차이로 드러난다", () => {
  const { root, home, run } = fixture();
  assert.equal(run("team", "new", "builder", "--role", "maker").status, 0);
  const source = join(root, ".pace/team/agents/builder.md");
  const common = readFileSync(new URL("../templates/team/common.md", import.meta.url), "utf8");
  const originalLine = "완료 보고에는 수행 내용·검증 근거·남은 일을 기록한다.";
  const original = readFileSync(source, "utf8") + `\n## 맞춤 보고\n\n${originalLine}\n`;
  writeFileSync(source, original);
  assert.equal(run("team", "sync").status, 0);
  const destinations = [".claude/agents/builder.md", ".codex/agents/builder.toml"].map((path) => join(root, path));
  const before = destinations.map((path) => readFileSync(path, "utf8"));
  for (const text of before) assert.ok(text.includes(originalLine));
  const installed = tempDir("pace-team-update-");
  for (const path of ["src", "bin", "templates", "package.json"]) cpSync(new URL(`../${path}`, import.meta.url), join(installed, path), { recursive: true });
  const updated = "공통 갱신 식별 문장";
  writeFileSync(join(installed, "templates/team/common.md"), common.replace("완료 보고에는 수행 내용·검증 근거·남은 일을 담는다.", updated));
  const next = (...args: string[]) => spawnSync(process.execPath, [join(installed, "bin/pace.ts"), "team", "sync", ...args], {
    cwd: root, env: { ...sessionFreeEnv(), PACE_HOME: home }, encoding: "utf8", timeout: 15000,
  });
  const check = next("--check", "--json");
  assert.equal(check.status, 1, check.stderr);
  assert.deepEqual(JSON.parse(check.stdout).differences.map(({ kind }: { kind: string }) => kind), ["content", "content"]);
  assert.deepEqual(destinations.map((path) => readFileSync(path, "utf8")), before);
  assert.equal(next().status, 0);
  assert.equal(next("--check").status, 0);
  for (const path of destinations) {
    const text = readFileSync(path, "utf8");
    assert.ok(text.includes(updated));
    assert.ok(text.includes(originalLine));
  }
  assert.equal(readFileSync(source, "utf8"), original);
});

test("worker tier CLI: 별도 파일에 등급을 저장하고 일반 worker 설정은 보존한다", () => {
  const { home, run } = fixture();
  assert.equal(run("worker", "set", "codex", "model", "base-model").status, 0);
  const path = join(home, "worker-settings.json");
  const original = readFileSync(path, "utf8");
  assert.equal(run("worker", "set", "codex", "tier.high.model", "team-model").status, 0);
  assert.equal(run("worker", "set", "codex", "tier.high.effort", "low").status, 0);
  assert.equal(readFileSync(path, "utf8"), original);
  const shown = run("worker", "show");
  assert.equal(shown.status, 0, shown.stderr);
  const data = JSON.parse(shown.stdout);
  assert.equal(data.effective.codex.model, "base-model");
  assert.deepEqual(data.teamTiers.codex.high, { model: "team-model", effort: "low" });
  assert.equal(run("worker", "reset", "codex", "tier.high.model").status, 0);
  assert.equal(run("worker", "reset", "codex", "tier.high.effort").status, 0);
  assert.deepEqual(JSON.parse(readFileSync(join(home, "worker-tiers.json"), "utf8")), {});
  assert.equal(readFileSync(path, "utf8"), original);
});

test("team: 기존 원본과 생성물을 읽고 원본 이동만 동기화하며 중복 원본은 거부한다", () => {
  const { root, run } = fixture();
  const current = ".pace/team/agents/maker.md", legacy = ".pace/team/maker.md";
  assert.equal(run("team", "new", "maker", "--role", "maker").status, 0);
  renameSync(join(root, current), join(root, legacy));
  assert.equal(loadTeamMember(root, "maker").source, legacy);
  assert.equal(run("team", "new", "maker", "--role", "maker").status, 2);
  assert.equal(run("team", "sync").status, 0);
  assert.equal(run("team", "sync", "--check").status, 0);
  const output = join(root, ".codex/agents/maker.toml");
  const previous = readFileSync(output, "utf8");
  assert.ok(previous.startsWith(`# pace-team-generated: ${legacy}\n`));
  renameSync(join(root, legacy), join(root, current));
  const check = run("team", "sync", "--check", "--json");
  assert.equal(check.status, 1);
  assert.deepEqual(JSON.parse(check.stdout).differences.map((d: { kind: string }) => d.kind), ["source", "source"]);
  assert.equal(readFileSync(output, "utf8"), previous);
  assert.equal(run("team", "sync").status, 0);
  const updated = readFileSync(output, "utf8");
  assert.ok(updated.startsWith(`# pace-team-generated: ${current}\n`));
  assert.equal(run("team", "sync", "--check").status, 0);
  cpSync(join(root, current), join(root, legacy));
  assert.match(run("team", "list").stderr, /두 위치/);
  assert.equal(run("team", "sync").status, 2);
  assert.equal(readFileSync(output, "utf8"), updated);
});

test("team check JSON: 원본·설정·내용을 구별하고 복합 차이를 숨기지 않는다", () => {
  const { root, run } = fixture();
  assert.equal(run("team", "new", "sample", "--role", "maker").status, 0);
  const missing = run("team", "sync", "--check", "--json");
  assert.equal(missing.status, 1);
  assert.deepEqual(JSON.parse(missing.stdout).differences.map((d: { kind: string }) => d.kind), ["missing", "missing"]);
  assert.equal(existsSync(join(root, ".claude")), false);
  assert.equal(run("team", "sync").status, 0);
  const files = [join(root, ".claude/agents/sample.md"), join(root, ".codex/agents/sample.toml")];
  const before = files.map((path) => readFileSync(path, "utf8"));
  assert.equal(run("worker", "set", "codex", "tier.low.model", "unused").status, 0);
  assert.equal(run("team", "sync", "--check").status, 0, "사용하지 않는 등급은 생성 입력이 아니다");
  assert.equal(run("worker", "set", "codex", "tier.medium.model", "changed").status, 0);
  let checked = run("team", "sync", "--check", "--json");
  assert.equal(checked.status, 1);
  assert.deepEqual(JSON.parse(checked.stdout).differences, [{ path: ".codex/agents/sample.toml", kind: "settings" }]);
  assert.deepEqual(files.map((path) => readFileSync(path, "utf8")), before, "check는 파일을 갱신하지 않는다");
  writeFileSync(files[1]!, before[1] + "# 수정\n");
  checked = run("team", "sync", "--check", "--json");
  assert.deepEqual(JSON.parse(checked.stdout).differences.map((d: { kind: string }) => d.kind), ["settings", "content"]);
  assert.equal(run("team", "sync").status, 0);
  assert.equal(run("team", "sync", "--check").status, 0);
  const source = join(root, ".pace/team/agents/sample.md");
  writeFileSync(source, readFileSync(source, "utf8") + "\n추가 조건\n");
  checked = run("team", "sync", "--check", "--json");
  assert.equal(JSON.parse(checked.stdout).differences.filter((d: { kind: string }) => d.kind === "source").length, 2);
  assert.equal(run("team", "sync").status, 0);
  const output = readFileSync(files[0]!, "utf8");
  writeFileSync(files[0]!, output.replace(/(# pace-team-mapping-sha256: )[a-f0-9]+/, "$1invalid"));
  checked = run("team", "sync", "--check", "--json");
  assert.deepEqual(JSON.parse(checked.stdout).differences, [{ path: ".claude/agents/sample.md", kind: "content" }]);
});

test("team: CRLF 원본/생성물과 다른 위치에서도 입력이 같으면 일치한다", () => {
  const { root, run } = fixture();
  assert.equal(run("team", "new", "copy", "--role", "reviewer").status, 0);
  const source = join(root, ".pace/team/agents/copy.md");
  const extra = "\n: 공백 # 주석이 아닌 본문\n- 선행\n'작은따옴표' \"큰따옴표\" \"\"\" ''' \\역슬래시\n다음 줄\n";
  writeFileSync(source, (readFileSync(source, "utf8") + extra).replace(/\r?\n/g, "\r\n"));
  assert.equal(run("team", "sync").status, 0);
  const output = join(root, ".codex/agents/copy.toml");
  const text = readFileSync(output, "utf8");
  const instructionLine = text.split("\n").find((line) => line.startsWith("developer_instructions = "))!;
  const instructions = JSON.parse(instructionLine.slice("developer_instructions = ".length));
  assert.equal(instructions.includes(extra), true);
  writeFileSync(output, text.replaceAll("\n", "\r\n"));
  assert.equal(run("team", "sync", "--check").status, 0);
  const copy = fixture();
  for (const dir of [".pace", ".claude", ".codex"]) cpSync(join(root, dir), join(copy.root, dir), { recursive: true });
  assert.equal(copy.run("team", "sync", "--check").status, 0);
  assert.equal(text.includes(root), false);
  const sub = join(copy.root, "sub"); mkdirSync(sub);
  assert.equal(runPace(["team", "list"], { cwd: sub, home: copy.home }).status, 0);
});

test("team schema: 필수/중복/타입/이름과 빈 본문을 검증하고 설명은 첫 문단 500 코드포인트다", () => {
  const { root, run } = fixture();
  assert.equal(run("team", "new", "schema", "--role", "lead").status, 0);
  const source = readFileSync(join(root, ".pace/team/agents/schema.md"), "utf8").replaceAll("\r\n", "\n");
  const member = parseTeamSource(source, "schema");
  assert.deepEqual([member.role, member.stage, member.tier, member.resources, member.tools], ["lead", [], "high", [], []]);
  assert.match(teamRoleInstructions(member, roleContext(root, "schema")), /결정 주체·근거·선택지·추천/);
  for (const invalid of [
    source.replace("role: lead", "role: nope"), source.replace("tier: high", "tier: standard"),
    source.replace("name: schema", "name: other"), source.replace("role: lead", "role: lead\nrole: maker"),
    source.replace("stage: []", "stage: build"), source.replace("stage: []", "stage: [build, build]"),
    source.replace("stage: []", "stage: [\"bad,comma\"]"), source.replace("stage: []", "stage: []\nunknown: x"),
    source.replace("stage: []", "stage: [[nested]]"), source.replace("stage: []", "stage: [true]"),
    source.replace("tools: []", "tools:\n  - \"unclosed"), source.replace("tools: []", "tools:\n  - [nested]"),
    source.replace("tools: []\n", ""), source.replace("role: lead", "role: lead\ninvalid line"),
    source.slice(0, source.indexOf("\n---\n", 4) + 5), source + "\u0000", source + "\rbare", source + "\ud800", source + "x".repeat(65536),
  ]) assert.throws(() => parseTeamSource(invalid, "schema"));
  assert.throws(() => parseTeamSource(source, "../schema"));
  const description = teamDescription({ ...member, stage: ["설계"], body: "## 맡는 일\n\n" + "😀".repeat(600) + "\n\n둘째 문단" });
  assert.equal(Array.from(description).length, 500);
  assert.equal(description, "lead · 설계 · " + "😀".repeat(488));
  assert.equal(description.includes("둘째"), false);
  const previous = readFileSync(join(root, ".pace/team/agents/schema.md"), "utf8");
  assert.equal(run("team", "new", "schema", "--role", "maker").status, 2);
  assert.equal(readFileSync(join(root, ".pace/team/agents/schema.md"), "utf8"), previous);
  for (const name of ["../out", "Con", "con", "has_space", "-option", "x".repeat(65)]) assert.equal(run("team", "new", name, "--role", "maker").status, 2);
});

test("team 경로: 뒤 foreign 출력 충돌·관리 고아·무관 파일을 보존한다", () => {
  const { root, run } = fixture();
  for (const name of ["first", "last"]) assert.equal(run("team", "new", name, "--role", "maker").status, 0);
  mkdirSync(join(root, ".codex/agents"), { recursive: true });
  const foreign = join(root, ".codex/agents/last.toml"); writeFileSync(foreign, "user file\n");
  assert.equal(run("team", "sync").status, 2);
  assert.equal(existsSync(join(root, ".claude/agents/first.md")), false);
  assert.equal(readFileSync(foreign, "utf8"), "user file\n");
  unlinkSync(foreign);
  writeFileSync(join(root, ".codex/agents/unrelated.toml"), "keep me\n");
  assert.equal(run("team", "sync").status, 0);
  assert.equal(readFileSync(join(root, ".codex/agents/unrelated.toml"), "utf8"), "keep me\n");
  const original = readFileSync(join(root, ".claude/agents/last.md"), "utf8");
  unlinkSync(join(root, ".pace/team/agents/last.md"));
  const checked = run("team", "sync", "--check", "--json");
  assert.equal(checked.status, 1);
  assert.equal(JSON.parse(checked.stdout).differences.filter((d: { kind: string }) => d.kind === "orphan").length, 2);
  assert.equal(run("team", "sync").status, 2);
  assert.equal(readFileSync(join(root, ".claude/agents/last.md"), "utf8"), original);
});

test("team 경로: 원본·출력·조상 링크와 하드링크는 따라가지 않는다", () => {
  for (const target of [".pace", ".pace/team", ".pace/team/agents", ".claude", ".claude/agents", ".codex/agents"]) {
    const { root, run } = fixture(), external = tempDir("pace-team-outside-");
    writeFileSync(join(external, "sentinel"), "outside unchanged");
    if (!target.startsWith(".pace")) assert.equal(run("team", "new", "sample", "--role", "maker").status, 0);
    const path = join(root, target); mkdirSync(join(path, ".."), { recursive: true });
    symlinkSync(external, path, "dir");
    const result = target.startsWith(".pace") ? run("team", "new", "sample", "--role", "maker") : run("team", "sync");
    assert.equal(result.status, 2, target);
    assert.deepEqual(readdirSync(external), ["sentinel"]);
    assert.equal(readFileSync(join(external, "sentinel"), "utf8"), "outside unchanged");
    assert.equal(lstatSync(path).isSymbolicLink(), true);
  }
  for (const hard of [false, true]) {
    const { root, run } = fixture();
    assert.equal(run("team", "new", "sample", "--role", "maker").status, 0);
    const source = join(root, ".pace/team/agents/sample.md"), outside = join(tempDir(), "source.md");
    const original = readFileSync(source, "utf8");
    if (hard) linkSync(source, outside);
    else { writeFileSync(outside, original); unlinkSync(source); symlinkSync(outside, source); }
    assert.equal(run("team", "list").status, 2);
    assert.equal(run("team", "sync").status, 2);
    assert.equal(readFileSync(outside, "utf8"), original);
    assert.equal(existsSync(join(root, ".claude")), false);
  }
});

test("team JSON: 잘못된 원본과 인자/저장소 오류는2·단일 JSON이다", () => {
  const { root, run } = fixture();
  assert.equal(run("team", "new", "sample", "--role", "maker").status, 0);
  writeFileSync(join(root, ".pace/team/agents/sample.md"), "invalid");
  for (const args of [["team", "sync", "--check", "--json"], ["team", "list", "--json"], ["team", "sync", "--bad", "--json"]]) {
    const result = run(...args);
    assert.equal(result.status, 2);
    assert.equal(JSON.parse(result.stdout).ok, false);
    assert.equal(typeof JSON.parse(result.stdout).error, "string");
  }
  const outside = runPace(["team", "sync", "--check", "--json"], { cwd: tempDir(), home: tempDir() });
  assert.equal(outside.status, 2);
  assert.equal(JSON.parse(outside.stdout).ok, false);
  assert.throws(() => loadTeamMember(root, "missing"), /없다/);
});

test("team 출력: 파일 링크·하드링크·본문 안 표지는 관리 소유권이 아니다", () => {
  for (const host of ["claude", "codex"]) for (const hard of [false, true]) {
    const { root, run } = fixture();
    assert.equal(run("team", "new", "sample", "--role", "reviewer").status, 0);
    const dir = join(root, `.${host}/agents`); mkdirSync(dir, { recursive: true });
    const outside = join(tempDir(), "sentinel"); writeFileSync(outside, "outside unchanged");
    const output = join(dir, `sample.${host === "claude" ? "md" : "toml"}`);
    if (hard) linkSync(outside, output); else symlinkSync(outside, output);
    for (const args of [["team", "sync"], ["team", "sync", "--check", "--json"]]) {
      const result = run(...args); assert.equal(result.status, 2);
      if (args.includes("--json")) assert.equal(JSON.parse(result.stdout).ok, false);
    }
    assert.equal(readFileSync(outside, "utf8"), "outside unchanged");
    assert.equal(existsSync(join(root, ".claude/agents/sample.md")) && host === "codex", false, "뒤 대상 거부 전 앞 대상도 쓰지 않는다");
  }
  const { root, run } = fixture();
  assert.equal(run("team", "new", "sample", "--role", "maker").status, 0);
  mkdirSync(join(root, ".claude/agents"), { recursive: true });
  const path = join(root, ".claude/agents/sample.md");
  const foreign = '---\nname: "user"\n---\n# pace-team-generated: .pace/team/agents/sample.md\n';
  writeFileSync(path, foreign);
  const denied = run("team", "sync", "--check", "--json");
  assert.equal(denied.status, 2);
  assert.equal(JSON.parse(denied.stdout).differences, undefined);
  assert.equal(readFileSync(path, "utf8"), foreign);
});

test("worker tiers: 두 호스트×세 등급·잘못된 값·손상·링크를 검증한다", () => {
  const home = tempDir(), env = { PACE_HOME: home };
  for (const agent of ["claude", "codex"]) {
    setWorkerSettings(agent, "model", `${agent}-base`, env);
    setWorkerSettings(agent, "effort", "high", env);
    for (const tier of WORKER_TIERS.filter((tier) => tier !== "xhigh")) {
      assert.deepEqual(resolveTeamSettings(agent, tier, env), { model: `${agent}-base`, effort: tier });
    }
    setWorkerTier(agent, "tier.high.model", `${agent}-override`, env);
    setWorkerTier(agent, "tier.high.effort", "low", env);
    assert.deepEqual(resolveTeamSettings(agent, "high", env), { model: `${agent}-override`, effort: "low" });
    assert.deepEqual(resolveWorkerSettings(agent, undefined, undefined, env), { model: `${agent}-base`, effort: "high" });
  }
  for (const [field, value] of [["tier.standard.model", "x"], ["tier.high.other", "x"], ["tier.low.model", ""], ["tier.low.effort", "default"], ["tier.low.effort", "low\n"], ["tier.low.model", "\ud800"], ["tier.low.model", "x".repeat(1025)]]) assert.throws(() => setWorkerTier("codex", field!, value, env));
  const path = join(home, "worker-tiers.json");
  for (const text of ["{bad", "[]", '{"codex":{"standard":{}}}', '{"codex":{"high":{"extra":"x"}}}', '{"codex":{"high":{"model":3}}}', '{"codex":{"high":{"model":"\\ud800"}}}', " ".repeat(65537)]) {
    writeFileSync(path, text);
    assert.throws(() => readWorkerTiers(env));
    assert.throws(() => setWorkerTier("codex", "tier.low.model", "new", env));
    assert.equal(readFileSync(path, "utf8"), text);
  }
  unlinkSync(path);
  const outside = join(tempDir(), "tiers.json"); writeFileSync(outside, "{}");
  symlinkSync(outside, path);
  assert.throws(() => readWorkerTiers(env));
  assert.throws(() => setWorkerTier("codex", "tier.low.model", "new", env));
  assert.equal(readFileSync(outside, "utf8"), "{}");
});

test("worker xhigh: CLI defaults, shared tier file overrides and rejection", () => {
  const { home, run } = fixture();
  const tiers = join(home, "worker-tiers.json");
  assert.equal(run("worker", "set", "codex", "model", "general-model").status, 0);
  assert.equal(run("worker", "set", "codex", "tier.high.model", "legacy-model").status, 0);
  const shown = () => {
    const result = run("worker", "show");
    assert.equal(result.status, 0, result.stderr);
    return JSON.parse(result.stdout).teamTiers;
  };
  const defaults = {
    claude: { model: "claude-fable-5-2", effort: "high" },
    codex: { model: "gpt-6.2-astra", effort: "medium" },
  };
  for (const [host, settings] of Object.entries(defaults)) {
    const before = shown()[host];
    assert.deepEqual(before.xhigh, settings);
    for (const tier of ["high", "medium", "low"]) assert.equal(before[tier].effort, tier);
    assert.equal(run("worker", "set", host, "tier.xhigh.model", "override-model").status, 0);
    assert.deepEqual(shown()[host].xhigh, { ...settings, model: "override-model" });
    assert.equal(run("worker", "set", host, "tier.xhigh.effort", "low").status, 0);
    assert.deepEqual(shown()[host].xhigh, { model: "override-model", effort: "low" });
    assert.equal(run("worker", "reset", host, "tier.xhigh.model").status, 0);
    assert.deepEqual(shown()[host].xhigh, { ...settings, effort: "low" });
    assert.equal(run("worker", "reset", host, "tier.xhigh.effort").status, 0);
    assert.deepEqual(shown()[host].xhigh, settings);
  }
  assert.deepEqual(JSON.parse(readFileSync(tiers, "utf8")), { codex: { high: { model: "legacy-model" } } });
  assert.equal(existsSync(join(home, "worker-tiers-xhigh.json")), false);
  const invalidTier = run("worker", "set", "codex", "tier.ultra.effort", "high");
  assert.equal(invalidTier.status, 1);
  assert.match(invalidTier.stderr, /xhigh/);
  for (const content of ['{"codex":{"xhigh":{"effort":"default"}}}', " ".repeat(65537), Buffer.from([0xff])]) {
    writeFileSync(tiers, content);
    assert.equal(run("worker", "show").status, 2);
    assert.equal(run("worker", "set", "codex", "tier.xhigh.model", "override-model").status, 1);
    assert.deepEqual(readFileSync(tiers), Buffer.from(content));
    assert.throws(() => resolveTeamSettings("codex", "xhigh", { PACE_HOME: home }));
  }
});

test("team xhigh: same source folder and shared generation marker", () => {
  const { root, run } = fixture();
  for (const [name, role] of [["lead", "lead"], ["builder", "maker"], ["specialist", "reviewer"]]) {
    assert.equal(run("team", "new", name!, "--role", role!).status, 0);
  }
  assert.equal(run("team", "sync").status, 0);
  const ordinary = [join(root, ".claude/agents/lead.md"), join(root, ".codex/agents/builder.toml")];
  const originalBytes = ordinary.map((path) => readFileSync(path));
  const path = join(root, ".pace/team/agents/specialist.md");
  writeFileSync(path, readFileSync(path, "utf8").replace("tier: high", "tier: xhigh"));
  assert.match(run("team", "list").stdout, /specialist.*xhigh/);
  assert.equal(loadTeamMember(root, "specialist").source, ".pace/team/agents/specialist.md");
  assert.equal(run("team", "sync").status, 0);
  assert.equal(run("team", "sync", "--check", "--json").status, 0);
  assert.deepEqual(ordinary.map((file) => readFileSync(file)), originalBytes);
  const claude = join(root, ".claude/agents/specialist.md"), codex = join(root, ".codex/agents/specialist.toml");
  const claudeBefore = readFileSync(claude), codexBefore = readFileSync(codex);
  assert.match(claudeBefore.toString(), /^---\n# pace-team-generated: \.pace\/team\/agents\/specialist\.md\n/);
  assert.match(claudeBefore.toString(), /model: "claude-fable-5-2"\neffort: "high"/);
  assert.match(codexBefore.toString(), /model = "gpt-6.2-astra"\nmodel_reasoning_effort = "medium"/);
  assert.equal(run("worker", "set", "codex", "tier.xhigh.model", "specialist-override").status, 0);
  assert.equal(run("team", "sync").status, 0);
  assert.match(readFileSync(codex, "utf8"), /model = "specialist-override"/);
  assert.deepEqual(readFileSync(claude), claudeBefore);
  assert.equal(existsSync(join(root, ".pace/team/agents-xhigh")), false);
  mkdirSync(join(root, ".pace/team/agents-xhigh"));
  renameSync(path, join(root, ".pace/team/agents-xhigh/specialist.md"));
  const orphan = run("team", "sync", "--check", "--json");
  assert.equal(orphan.status, 1, "the removed separate folder is not read");
  assert.deepEqual(JSON.parse(orphan.stdout).differences.map((d: { kind: string }) => d.kind), ["orphan", "orphan"]);
});

test("worker xhigh: rejecting a linked configuration preserves the target", { skip: process.platform === "win32" }, () => {
  const { home, run } = fixture();
  const outside = join(tempDir(), "tiers.json");
  writeFileSync(outside, "{}");
  symlinkSync(outside, join(home, "worker-tiers.json"));
  assert.equal(run("worker", "show").status, 2);
  assert.equal(run("worker", "set", "codex", "tier.xhigh.model", "new").status, 1);
  assert.equal(readFileSync(outside, "utf8"), "{}");
});

test("worker tiers: constructor 이름은 상속 객체 대신 자기 설정에 저장한다", () => {
  const { home, run } = fixture();
  assert.equal(run("worker", "set", "constructor", "tier.high.model", "fixture-model").status, 0);
  const data = JSON.parse(readFileSync(join(home, "worker-tiers.json"), "utf8"));
  assert.equal(Object.hasOwn(data, "constructor"), true);
  assert.deepEqual(data.constructor, { high: { model: "fixture-model" } });
  assert.deepEqual(resolveTeamSettings("constructor", "high", { PACE_HOME: home }), { model: "fixture-model", effort: "high" });
  assert.equal(Object.hasOwn(Object, "high"), false);
});

test("worker show: 등급 파일 손상 시에도 기존 설정·유효값을 JSON으로 보존한다", () => {
  const { home, run } = fixture();
  assert.equal(run("worker", "set", "codex", "model", "original").status, 0);
  const base = readFileSync(join(home, "worker-settings.json"), "utf8");
  writeFileSync(join(home, "worker-tiers.json"), "invalid");
  const result = run("worker", "show");
  assert.equal(result.status, 2);
  const data = JSON.parse(result.stdout);
  assert.deepEqual(data.settings, { codex: { model: "original" } });
  assert.equal(data.effective.codex.model, "original");
  assert.equal(data.teamTiers, null);
  assert.equal(typeof data.teamTiersError, "string");
  assert.equal(readFileSync(join(home, "worker-settings.json"), "utf8"), base);
});

test("team 실행 전 대조는 두 호스트가 공유하고 원본 본문은 저장소가 정한다", () => {
  const { root, run } = fixture();
  const rule = "실행 전에 사용자 원문·확정 해석·계약에서 위임의 근거와 범위를 확인한다.";
  const boundary = "워크트리에서는 푸시·배포·삭제·외부 전송을 수행하지 않으며, 필요한 조치는 허브 PM에게 인계한다.";
  for (const role of ["lead", "maker", "reviewer", "coordinator"]) {
    assert.equal(run("team", "new", role, "--role", role).status, 0);
    const source = readFileSync(join(root, `.pace/team/agents/${role}.md`), "utf8");
    assert.ok(!source.includes(rule), role);
  }
  assert.equal(run("team", "sync").status, 0);
  for (const role of ["lead", "maker", "reviewer", "coordinator"]) {
    const claude = readFileSync(join(root, `.claude/agents/${role}.md`), "utf8");
    const toml = readFileSync(join(root, `.codex/agents/${role}.toml`), "utf8");
    for (const generated of [claude, toml]) {
      assert.ok(generated.includes(rule), role);
      assert.equal(generated.split(boundary).length - 1, 1, role);
    }
  }
  const path = join(root, ".pace/team/agents/maker.md");
  const source = readFileSync(path, "utf8").replaceAll("\r\n", "\n");
  const header = source.slice(0, source.indexOf("\n---\n", 4) + 5);
  writeFileSync(path, header + "\n<!-- 빈 역할 -->\n");
  assert.equal(run("team", "sync", "--check", "--json").status, 2);
  writeFileSync(path, header + "\n배정된 산출물과 검증 결과를 돌려준다.\n");
  assert.equal(run("team", "list").status, 0);
  assert.equal(run("team", "sync").status, 0);
  assert.equal(run("team", "sync", "--check").status, 0);
});

test("기존 맞춤 원본의 이전 책임 문구도 읽고 그대로 동기화한다", () => {
  const f = fixture();
  assert.equal(f.run("team", "new", "builder", "--role", "maker").status, 0);
  const file = join(f.root, ".pace/team/agents/builder.md");
  const previous = readFileSync(file, "utf8") + "\n## 실행 전 대조\n캡틴 원문과 저장소 계약을 대조한다.\n";
  writeFileSync(file, previous);
  assert.ok(loadTeamMember(f.root, "builder").body.includes("캡틴 원문"));
  assert.equal(f.run("team", "sync").status, 0);
  assert.equal(readFileSync(file, "utf8"), previous);
});
