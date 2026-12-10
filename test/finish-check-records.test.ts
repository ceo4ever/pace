import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { basename, join, normalize } from "node:path";
import { PACE_BIN, runPace, sessionFreeEnv, tempDir } from "./helpers.ts";
import { hasSecret } from "../src/project/secrets.ts";
import { findProject, findSecrets, openRepo } from "../src/project/harness.ts";
import { recordEvent, validateEvent, type ProjectEvent } from "../src/project/event-log.ts";
import { collectDashboard, refreshProjectMetrics } from "../src/project/metrics-report.ts";
import { collectProjectDashboard } from "../src/project/project-dashboard.ts";
import { handoffPrivacyIssues } from "../src/project/handoff-private.ts";

// Secret-shaped fixture values are assembled at runtime so the repository scan does not flag this file.
const fakeToken = "gh" + "p_" + "A1b2C3d4".repeat(5);
const keyName = "tok" + "en";

function realisticCheck(target = "test/project-harness.test.ts"): ProjectEvent["check"] {
  return {
    target,
    command: `node --test ${target}`,
    inputSha: "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
    envSha: "0123456789abcdef",
    files: ["src/project/harness.ts", "src/project/event-log.ts", "C:/projects/app/test/a b.test.ts"],
    dbRevision: "20261210_01_add_index",
  };
}

function checkRow(p = "P001", extra: Partial<ProjectEvent> = {}): ProjectEvent {
  return { ts: new Date().toISOString(), p, type: "check", by: "cli", msg: "test/project-harness.test.ts 통과", ok: true, data: { tests: 12, ms: 3456 }, check: realisticCheck(), ...extra };
}

function fixture(check = "true", security = "true", extra = "") {
  const root = tempDir("pace-check-records-"), home = tempDir("pace-check-records-home-"), scratch = tempDir("pace-check-records-scratch-");
  const git = (...args: string[]) => spawnSync("git", ["-C", root, ...args], { encoding: "utf8", env: sessionFreeEnv() });
  assert.equal(git("init", "-q", "-b", "main").status, 0);
  assert.equal(git("config", "user.name", "SyntheticFixture").status, 0); assert.equal(git("config", "user.email", "fixture@example.invalid").status, 0);
  assert.equal(git("config", "core.autocrlf", "false").status, 0);
  mkdirSync(join(root, "docs")); writeFileSync(join(root, "docs/README.md"), `# Fixture\n\n## 환경\n\n- 검사: \`${check}\`\n- 보안 검사: \`${security}\`\n${extra}`);
  assert.equal(git("add", "-A").status, 0); assert.equal(git("commit", "-qm", "fixture").status, 0);
  const run = (args: string[], env: NodeJS.ProcessEnv = {}) => runPace(args, { cwd: root, home, env, timeout: 60_000 });
  assert.equal(run(["project", "new", "검사 기록 [합성]"]).status, 0);
  const dir = join(root, "projects", readdirSync(join(root, "projects")).find((p) => p.startsWith("P001_"))!);
  writeFileSync(join(dir, "log.jsonl"), "");
  return { root, home, dir, run, git, scratch };
}

const close = "# 합성 마감\n\n## 기준 대조\n\n| # | 결과 | 증거 |\n|---|---|---|\n| P-1 | 통과 | 합성 검증 |\n\n## 보안\n\ntrue 실행\n\n## 정본 반영\n\n| 정본 | 반영 | 비고 |\n|---|---|---|\n| `docs/README.md` | 해당 없음 | 합성 |\n\n## 지표\n\n[지표](METRICS.md)\n\n합성 구간의 집계를 확인한다.\n";

/** A worktree project whose declared command is `node <script>`; the script is committed before finish. */
function worktreeFixture(phase: "check" | "security" | "machine" | "audit", script: (log: string, scratch: string) => string) {
  const command = "node check-fixture.mjs";
  const f = fixture(phase === "check" ? command : "true", phase === "security" ? command : "true",
    phase === "machine" ? `- 기계 검사: \`${command}\`\n` : phase === "audit" ? `- 의존성 감사: \`${command}\`\n` : "");
  const started = f.run(["project", "start", "P001", "--agent", "codex", "--no-launch"]); assert.equal(started.status, 0, started.stderr);
  const worktree = f.git("worktree", "list", "--porcelain").stdout.split(/\r?\n/)
    .filter((line) => line.startsWith("worktree ")).map((line) => line.slice(9))
    .find((path) => normalize(path) !== normalize(f.root))!;
  const git = (...args: string[]) => spawnSync("git", ["-C", worktree, ...args], { encoding: "utf8", env: sessionFreeEnv() });
  const run = (args: string[], env: NodeJS.ProcessEnv = {}) => runPace(args, { cwd: worktree, home: f.home, env, timeout: 60_000 });
  const dir = join(worktree, "projects", basename(f.dir));
  const rel = `projects/${basename(f.dir)}`, log = `${rel}/log.jsonl`;
  const contract = join(dir, "PROJECT.md");
  writeFileSync(contract, readFileSync(contract, "utf8").replace(/\| P-1 \| <!--.*?--> \| <!--.*?--> \|/, "| P-1 | 합성 | 시험 |"));
  writeFileSync(join(dir, "PROJECT-CLOSE.md"), close);
  writeFileSync(join(worktree, "check-fixture.mjs"), script(log, f.scratch));
  assert.equal(git("add", "-A").status, 0); assert.equal(git("commit", "-qm", "synthetic-check-window").status, 0);
  return { f, worktree, git, run, dir, rel, log };
}

const appendScript = (rows: string) => (log: string) =>
  `import {appendFileSync} from "node:fs"; appendFileSync(${JSON.stringify(log)}, ${rows});\n`;
const rowText = (row: ProjectEvent) => JSON.stringify(JSON.stringify(row) + "\n");

for (const phase of ["check", "security"] as const) for (const writer of ["cli", "direct"] as const) {
  test(`P-1·P-6 ${phase} 명령이 더한 검사 기록은 마감 커밋에 담기고 병합 미리보기가 받는다 (${writer})`, () => {
    const h = worktreeFixture(phase, (log, scratch) => {
      if (writer === "direct") return appendScript(rowText(checkRow()))(log);
      const record = join(scratch, "record.json");
      writeFileSync(record, JSON.stringify({ msg: "test/project-harness.test.ts 통과", ok: true, data: { tests: 12, ms: 3456 }, check: realisticCheck() }));
      return `import {execFileSync} from "node:child_process"; execFileSync(process.execPath, [${JSON.stringify(PACE_BIN)}, "project", "log", "P001", "--type", "check", "--check-file", ${JSON.stringify(record)}], {stdio: "inherit"});\n`;
    });
    const committed = h.git("show", `HEAD:${h.log}`).stdout;
    const finish = h.run(["project", "finish", "P001"]);
    assert.equal(finish.status, 0, finish.stdout + finish.stderr);
    assert.equal(h.git("log", "-1", "--format=%s").stdout.trim(), "chore(P001): 마감");
    const sealed = h.git("show", `HEAD:${h.log}`).stdout;
    assert.ok(sealed.startsWith(committed));
    const rows = sealed.slice(committed.length).trim().split("\n").map((line) => JSON.parse(line) as ProjectEvent);
    const records = rows.filter((row) => row.type === "check");
    assert.equal(records.length, 1, sealed);
    assert.deepEqual(records[0]!.check, realisticCheck());
    assert.equal(h.git("status", "--porcelain").stdout, "");
    const preview = h.f.run(["project", "merge", "P001"]);
    assert.equal(preview.status, 0, preview.stdout + preview.stderr);
  });
}

test("P-1 CRLF로 더한 검사 기록 여러 줄도 받는다", () => {
  const rows = JSON.stringify(`${JSON.stringify(checkRow())}\r\n${JSON.stringify(checkRow("P001", { ok: false, msg: "test/b.test.ts 실패", check: { failed: ["b > case"] } }))}\r\n`);
  const h = worktreeFixture("check", appendScript(rows));
  const finish = h.run(["project", "finish", "P001"]);
  assert.equal(finish.status, 0, finish.stdout + finish.stderr);
  assert.equal(h.git("show", `HEAD:${h.log}`).stdout.split("\n").filter((line) => line.includes('"type":"check"')).length, 2);
});

test("P-1 core.autocrlf 작업본에서도 커밋된 로그와 더한 기록을 대조한다", () => {
  const h = worktreeFixture("check", appendScript(rowText(checkRow())));
  assert.equal(h.git("config", "core.autocrlf", "true").status, 0);
  const absolute = join(h.worktree, h.log);
  rmSync(absolute);
  assert.equal(h.git("checkout", "--", h.log).status, 0);
  assert.match(readFileSync(absolute, "utf8"), /\r\n/, "Git wrote a CRLF checkout");
  assert.equal(h.git("status", "--porcelain").stdout, "", "CRLF checkout of the committed log is clean");
  const finish = h.run(["project", "finish", "P001"]);
  assert.equal(finish.status, 0, finish.stdout + finish.stderr);
  assert.match(h.git("show", `HEAD:${h.log}`).stdout, /"type":"check"/);
});

const failures: { name: string; script: (log: string, scratch: string) => string; message: RegExp; prepare?: (h: ReturnType<typeof worktreeFixture>) => void; skip?: boolean; env?: NodeJS.ProcessEnv; restore?: boolean }[] = [
  { name: "기존 줄 수정", restore: true, message: /기존 줄이 바뀌었다/, script: (log) => `import {readFileSync, writeFileSync} from "node:fs"; const t = readFileSync(${JSON.stringify(log)}, "utf8"); writeFileSync(${JSON.stringify(log)}, t.replace('"by":"cli"', '"by":"agent"') + ${rowText(checkRow())});\n` },
  { name: "잘라내기", restore: true, message: /기존 줄이 바뀌었다/, script: (log) => `import {writeFileSync} from "node:fs"; writeFileSync(${JSON.stringify(log)}, ${rowText(checkRow())});\n` },
  { name: "로그 삭제", restore: true, message: /사건 로그가 사라졌다/, script: (log) => `import {rmSync} from "node:fs"; rmSync(${JSON.stringify(log)});\n` },
  { name: "다른 프로젝트 로그", message: /검사 뒤 staged\/unstaged/, script: () => `import {appendFileSync} from "node:fs"; appendFileSync("projects/P002_other/log.jsonl", ${rowText(checkRow("P002"))});\n`,
    prepare: (h) => { mkdirSync(join(h.worktree, "projects/P002_other")); writeFileSync(join(h.worktree, "projects/P002_other/log.jsonl"), ""); assert.equal(h.git("add", "-A").status, 0); assert.equal(h.git("commit", "-qm", "other project").status, 0); } },
  { name: "로그 스테이징", message: /검사 뒤 staged\/unstaged/, script: (log) => `import {appendFileSync} from "node:fs"; import {execFileSync} from "node:child_process"; appendFileSync(${JSON.stringify(log)}, ${rowText(checkRow())}); execFileSync("git", ["add", "--", ${JSON.stringify(log)}]);\n` },
  { name: "다른 프로젝트 번호", message: /검사 기록이 아닌 줄/, script: appendScript(rowText(checkRow("P002"))) },
  { name: "gate candidate_checked 행", message: /검사 기록이 아닌 줄/, script: appendScript(rowText({ ts: new Date().toISOString(), p: "P001", type: "gate", by: "cli", msg: "finish", ok: true, data: { finish: 1, candidate_checked: 1 } })) },
  { name: "check 칸의 비밀", message: /검사 기록이 아닌 줄/, script: appendScript(JSON.stringify(JSON.stringify(checkRow()).replace("}}", `,"note":"${fakeToken}"}}`) + "\n")) },
  { name: "키와 값으로 나뉜 비밀", message: /검사 기록이 아닌 줄/, script: appendScript(JSON.stringify(JSON.stringify(checkRow()).replace("}}", `,"${keyName}":"q8Zr4Lw2Xk9Pm3Ns"}}`) + "\n")) },
  { name: "비밀 이름 키 아래 배열", message: /검사 기록이 아닌 줄이 더해졌다 — \d+번째 줄: 형식 위반: check 키 이름에/, script: appendScript(JSON.stringify(JSON.stringify(checkRow()).replace("}}", `,"${keyName}":["q8Zr4Lw2Xk9Pm3Ns"]}}`) + "\n")) },
  { name: "비밀 낱말을 포함한 키 이름", message: /검사 기록이 아닌 줄이 더해졌다 — \d+번째 줄: 형식 위반: check 키 이름에/, script: appendScript(JSON.stringify(JSON.stringify(checkRow()).replace("}}", `,"${keyName}Sha":"0123456789abcdef"}}`) + "\n")) },
  { name: "모르는 칸", message: /검사 기록이 아닌 줄/, script: appendScript(JSON.stringify(JSON.stringify(checkRow()).replace("}}", `},"extra":1}`) + "\n")) },
  { name: "check 아닌 행의 check 칸", message: /검사 기록이 아닌 줄/, script: appendScript(rowText({ ...checkRow(), type: "note" })) },
  { name: "빈 줄", message: /검사 기록이 아닌 줄/, script: appendScript(JSON.stringify("\n")) },
  { name: "다른 추적 파일", message: /검사 뒤 staged\/unstaged/, script: () => `import {appendFileSync} from "node:fs"; appendFileSync("docs/README.md", "\\n");\n` },
  { name: "프로젝트 안 새 파일", message: /검사 뒤 staged\/unstaged/, script: (log) => `import {appendFileSync, writeFileSync} from "node:fs"; appendFileSync(${JSON.stringify(log)}, ${rowText(checkRow())}); writeFileSync(${JSON.stringify(log.replace(/log\.jsonl$/, "result.txt"))}, "x");\n` },
  { name: "GIT_LITERAL_PATHSPECS 상속", message: /검사 뒤 staged\/unstaged/, env: { GIT_LITERAL_PATHSPECS: "1" }, script: (log) => `import {appendFileSync} from "node:fs"; appendFileSync(${JSON.stringify(log)}, ${rowText(checkRow())}); appendFileSync("docs/README.md", "\\n");\n` },
  { name: "로그 모드 변경", message: /파일 모드가 바뀌었다|검사 뒤 staged\/unstaged/, skip: process.platform === "win32", script: (log) => `import {chmodSync} from "node:fs"; chmodSync(${JSON.stringify(log)}, 0o755);\n` },
];
for (const c of failures) test(`P-2·P-3 검사가 ${c.name}을(를) 하면 finish는 실패한다`, { skip: c.skip }, () => {
  const h = worktreeFixture("check", c.script);
  c.prepare?.(h);
  const head = h.git("rev-parse", "HEAD").stdout;
  const finish = h.run(["project", "finish", "P001"], c.env);
  assert.notEqual(finish.status, 0, finish.stdout + finish.stderr);
  assert.match(finish.stdout + finish.stderr, c.message);
  if (c.restore) {
    // Committing the log as it stands would seal the truncated, deleted or edited log: the worker is told to restore it.
    assert.match(finish.stdout + finish.stderr, /로그의 앞 \d+줄\(이 단계 시작 때 내용: HEAD 내용과 앞 단계에서 받아들인 검사 기록\)은 그대로 두고, 그 뒤에는 판정을 통과한 이 프로젝트의 검사 기록 줄만 남긴 뒤 커밋하고 finish를 다시 실행한다/);
    assert.doesNotMatch(finish.stdout + finish.stderr, /확인·커밋/);
  }
  assert.equal(h.git("rev-parse", "HEAD").stdout, head);
  assert.doesNotMatch(readFileSync(join(h.dir, "PROJECT.md"), "utf8"), /^- 상태: 병합 대기$/m);
});

test("P-2 보안 검사가 기록이 아닌 줄을 더해도 실패한다", () => {
  const h = worktreeFixture("security", appendScript(rowText({ ...checkRow(), p: "P002" })));
  const finish = h.run(["project", "finish", "P001"]);
  assert.notEqual(finish.status, 0, finish.stdout + finish.stderr);
  assert.match(finish.stdout + finish.stderr, /보안 검사\/의존성 감사 뒤 사건 로그에 검사 기록이 아닌 줄/);
});

for (const outcome of ["pass", "fail"] as const) test(`P-2 끊긴 끝 줄에는 실패 행을 붙이지 않는다 (검사 ${outcome})`, () => {
  const partial = JSON.stringify(checkRow()).slice(0, 40);
  const h = worktreeFixture("check", (log) => `import {appendFileSync} from "node:fs"; appendFileSync(${JSON.stringify(log)}, ${JSON.stringify(JSON.stringify(checkRow()) + "\n" + partial)});${outcome === "fail" ? " process.exit(1);" : ""}\n`);
  const finish = h.run(["project", "finish", "P001"]);
  assert.notEqual(finish.status, 0, finish.stdout + finish.stderr);
  assert.match(finish.stdout + finish.stderr, /끝 줄이 끊겼다/);
  assert.ok(readFileSync(join(h.worktree, h.log), "utf8").endsWith(partial), "no gate row glued onto the torn line");
});

// The completed lines and the earlier bytes are judged before a torn tail, so fixing only the tail never seals an unjudged line.
const tornAfter: { name: string; body: (log: string, partial: string) => string; message: RegExp }[] = [
  { name: "금지된 줄", message: /검사 기록이 아닌 줄이 더해졌다 — \d+번째 줄: check가 아닌 사건 종류/,
    body: (log, partial) => `appendFileSync(${JSON.stringify(log)}, ${JSON.stringify(JSON.stringify({ ts: new Date().toISOString(), p: "P001", type: "gate", by: "cli", msg: "finish", ok: true, data: { finish: 1, candidate_checked: 1 } }) + "\n" + partial)});` },
  { name: "기존 줄 수정", message: /기존 줄이 바뀌었다/,
    body: (log, partial) => `const t = readFileSync(${JSON.stringify(log)}, "utf8"); writeFileSync(${JSON.stringify(log)}, t.replace('"by":"cli"', '"by":"agent"') + ${JSON.stringify(partial)});` },
];
for (const c of tornAfter) test(`P-3·P-4 ${c.name} 뒤 끊긴 끝 줄은 앞선 거부를 가리지 않는다`, () => {
  const partial = JSON.stringify(checkRow()).slice(0, 40);
  const h = worktreeFixture("check", (log) => `import {appendFileSync, readFileSync, writeFileSync} from "node:fs"; ${c.body(log, partial)} process.exit(1);\n`);
  const finish = h.run(["project", "finish", "P001"]);
  const out = finish.stdout + finish.stderr;
  assert.notEqual(finish.status, 0, out);
  assert.match(out, c.message);
  assert.doesNotMatch(out, /끝 줄이 끊겼다/);
  assert.ok(readFileSync(join(h.worktree, h.log), "utf8").endsWith(partial), "no gate row glued onto the torn line");
});

test("P-4 main 직접 마감의 거부 안내는 HEAD로 되돌리라고 하지 않는다", () => {
  const f = fixture("node check-fixture.mjs");
  const rel = `projects/${basename(f.dir)}`;
  writeFileSync(join(f.root, "check-fixture.mjs"), appendScript(rowText(checkRow("P002")))(`${rel}/log.jsonl`));
  assert.equal(f.git("add", "check-fixture.mjs").status, 0); assert.equal(f.git("commit", "-qm", "check fixture").status, 0);
  const finish = f.run(["project", "finish", "P001"]);
  const out = finish.stdout + finish.stderr;
  assert.notEqual(finish.status, 0, out);
  assert.match(out, /검사 기록이 아닌 줄이 더해졌다 — \d+번째 줄: 형식 위반: 다른 프로젝트의 사건 행/);
  assert.match(out, /마감 시작 때 작업본 내용과 앞 단계에서 받아들인 검사 기록 — HEAD로 되돌리면 커밋하지 않은 기록을 잃는다\)은 그대로 두고, 그 뒤에는 판정을 통과한 이 프로젝트의 검사 기록 줄만 남긴 뒤 finish를 다시 실행한다/);
  assert.doesNotMatch(out, /커밋하고 finish/);
});

test("P-2 줄바꿈 없는 완전한 행도 끊긴 줄로 본다", () => {
  const h = worktreeFixture("check", appendScript(JSON.stringify(JSON.stringify(checkRow()))));
  const finish = h.run(["project", "finish", "P001"]);
  assert.notEqual(finish.status, 0, finish.stdout + finish.stderr);
  assert.match(finish.stdout + finish.stderr, /끝 줄이 끊겼다/);
  assert.ok(readFileSync(join(h.worktree, h.log), "utf8").endsWith("}"));
});

test("P-2 직접 덧붙인 줄이 64 KiB를 넘으면 크기 이유로 실패한다", () => {
  const padded = JSON.stringify(checkRow()).replace('{"ts"', `{${" ".repeat(70_000)}"ts"`);
  const h = worktreeFixture("check", appendScript(JSON.stringify(padded + "\n")));
  const finish = h.run(["project", "finish", "P001"]);
  assert.notEqual(finish.status, 0, finish.stdout + finish.stderr);
  assert.match(finish.stdout + finish.stderr, /번째 줄: 한 줄 크기 초과/);
});

test("P-1 main이 앞선 뒤 기계 검사가 더한 검사 기록도 마감 커밋에 담긴다", () => {
  const h = worktreeFixture("machine", (log, scratch) => {
    const marker = join(scratch, "machine-ran");
    // The first finish runs the full 검사 (`true`); only the 기계 검사 run appends.
    return `import {appendFileSync, writeFileSync} from "node:fs"; appendFileSync(${JSON.stringify(log)}, ${rowText(checkRow("P001", { msg: "기계 검사 기록" }))}); writeFileSync(${JSON.stringify(marker)}, "x");\n`;
  });
  const first = h.run(["project", "finish", "P001"]);
  assert.equal(first.status, 0, first.stdout + first.stderr);
  writeFileSync(join(h.f.root, "next.txt"), "main 변경\n");
  assert.equal(h.f.git("add", "next.txt").status, 0); assert.equal(h.f.git("commit", "-qm", "main 추가").status, 0);
  const second = h.run(["project", "finish", "P001"]);
  assert.equal(second.status, 0, second.stdout + second.stderr);
  assert.match(second.stdout, /기계 검사 통과/);
  assert.match(h.git("show", `HEAD:${h.log}`).stdout, /"msg":"기계 검사 기록"/);
  const preview = h.f.run(["project", "merge", "P001"]);
  assert.equal(preview.status, 0, preview.stdout + preview.stderr);
});

test("P-1 잠금 파일을 바꾼 브랜치의 의존성 감사가 더한 검사 기록도 마감 커밋에 담긴다", () => {
  const h = worktreeFixture("audit", appendScript(rowText(checkRow("P001", { msg: "의존성 감사 기록" }))));
  writeFileSync(join(h.worktree, "package-lock.json"), "{}\n");
  assert.equal(h.git("add", "package-lock.json").status, 0); assert.equal(h.git("commit", "-qm", "lock").status, 0);
  const finish = h.run(["project", "finish", "P001"]);
  assert.equal(finish.status, 0, finish.stdout + finish.stderr);
  assert.match(finish.stdout, /의존성 감사 통과/);
  assert.match(h.git("show", `HEAD:${h.log}`).stdout, /"msg":"의존성 감사 기록"/);
});

for (const [name, line, reason] of [
  ["다른 gate 행", JSON.stringify({ ts: "2099-01-01T00:00:00.000Z", p: "P001", type: "gate", by: "cli", msg: "finish: checks", ok: false, data: { finish: 1 } }), /번째 줄: check가 아닌 사건 종류/],
  ["JSON 아닌 줄", "not json at all", /번째 줄: 형식 위반/],
  ["비밀이 든 기록", JSON.stringify(checkRow("P001", { check: { failed: ["auth > " + keyName + ": validates expiry"] } })), /번째 줄: 비밀·원문 보호 후보/],
] as const) for (const phase of ["check", "security"] as const) test(`P-2 실패한 ${phase} 명령이 더한 ${name}은 이름을 대어 거부하고 실패 행을 붙이지 않는다`, () => {
  const h = worktreeFixture(phase, (log) => `import {appendFileSync} from "node:fs"; appendFileSync(${JSON.stringify(log)}, ${JSON.stringify(line + "\n")}); process.exit(1);\n`);
  const committedLines = h.git("show", `HEAD:${h.log}`).stdout.split("\n").filter(Boolean).length;
  const finish = h.run(["project", "finish", "P001"]);
  assert.notEqual(finish.status, 0, finish.stdout + finish.stderr);
  assert.match(finish.stdout + finish.stderr, new RegExp(`${committedLines + 1}번째 줄`));
  assert.match(finish.stdout + finish.stderr, reason);
  assert.ok(readFileSync(join(h.worktree, h.log), "utf8").endsWith(line + "\n"), "no gate row after the rejected line");
});

test("P-2 전체 로그 크기 상한(32 MiB)을 넘기는 덧붙이기는 실패한다", () => {
  // ~60 KB valid check rows until the whole log passes the ledger limit.
  const h = worktreeFixture("check", (log) => `import {appendFileSync} from "node:fs";
const row = JSON.stringify({ ts: new Date().toISOString(), p: "P001", type: "check", by: "cli", msg: "big", ok: true, check: { files: Array.from({ length: 14 }, (_, i) => String(i).padEnd(4000, "x")) } }) + "\\n";
appendFileSync(${JSON.stringify(log)}, row.repeat(Math.ceil((32 * 1024 * 1024) / row.length) + 1));
`);
  const finish = h.run(["project", "finish", "P001"]);
  assert.notEqual(finish.status, 0, finish.stdout + finish.stderr);
  assert.match(finish.stdout + finish.stderr, /전체 크기 상한/);
});

test("P-4 기록을 더하고 실패한 검사는 로그 커밋 뒤 다시 마감하면 기록이 마감 커밋에 담긴다", () => {
  const h = worktreeFixture("check", (log, scratch) => {
    const marker = join(scratch, "first-run-done");
    return `import {appendFileSync, existsSync, writeFileSync} from "node:fs";
const first = !existsSync(${JSON.stringify(marker)});
appendFileSync(${JSON.stringify(log)}, JSON.stringify({ ts: new Date().toISOString(), p: "P001", type: "check", by: "cli", msg: first ? "first run" : "second run", ok: !first, check: { target: first ? "a" : "b" } }) + "\\n");
if (first) { writeFileSync(${JSON.stringify(marker)}, "x"); process.exit(1); }
`;
  });
  const first = h.run(["project", "finish", "P001"]);
  assert.notEqual(first.status, 0, first.stdout + first.stderr);
  assert.match(first.stdout + first.stderr, /검사 실패/);
  assert.match(readFileSync(join(h.worktree, h.log), "utf8"), /"msg":"first run"/);
  assert.equal(h.git("add", "--", h.log).status, 0); assert.equal(h.git("commit", "-qm", "chore(P001): 검사 기록").status, 0);
  const second = h.run(["project", "finish", "P001"]);
  assert.equal(second.status, 0, second.stdout + second.stderr);
  const sealed = h.git("show", `HEAD:${h.log}`).stdout;
  assert.match(sealed, /"msg":"first run"/); assert.match(sealed, /"msg":"second run"/);
  const preview = h.f.run(["project", "merge", "P001"]);
  assert.equal(preview.status, 0, preview.stdout + preview.stderr);
});

test("P-1 main 직접 마감도 검사 기록을 마감 커밋에 담는다", () => {
  const f = fixture("node check-fixture.mjs");
  const rel = `projects/${basename(f.dir)}`;
  writeFileSync(join(f.root, "check-fixture.mjs"), appendScript(rowText(checkRow()))(`${rel}/log.jsonl`));
  assert.equal(f.git("add", "check-fixture.mjs").status, 0); assert.equal(f.git("commit", "-qm", "check fixture").status, 0);
  const finish = f.run(["project", "finish", "P001"]);
  assert.equal(finish.status, 0, finish.stdout + finish.stderr);
  assert.match(f.git("show", `HEAD:${rel}/log.jsonl`).stdout, /"type":"check"/);
});

test("P-6 --check-file은 검증한 한 줄만 쓰고 잘못된 입력·혼용은 거부한다", () => {
  const f = fixture();
  const log = join(f.dir, "log.jsonl");
  const record = (value: unknown, name = "r.json") => { const path = join(f.scratch, name); writeFileSync(path, typeof value === "string" ? value : JSON.stringify(value)); return path; };
  const good = record({ msg: "검사 통과", ok: true, data: { tests: 3 }, check: realisticCheck() });
  const status = () => f.git("status", "--porcelain", "--untracked-files=all").stdout;
  const before = status();
  const written = f.run(["project", "log", "P001", "--type", "check", "--check-file", good]);
  assert.equal(written.status, 0, written.stderr);
  const rows = readFileSync(log, "utf8").trim().split("\n");
  assert.equal(rows.length, 1);
  const row = JSON.parse(rows[0]!) as ProjectEvent;
  assert.deepEqual(Object.keys(row), ["ts", "p", "type", "by", "msg", "ok", "data", "check"]);
  assert.equal(row.by, "cli"); assert.equal(row.type, "check");
  assert.equal(status(), before, "only log.jsonl changes and it was already untracked");
  const rejected: [string, string[]][] = [
    ["extra field", ["--check-file", record({ msg: "m", ok: true, check: {}, by: "agent" }, "a.json")]],
    ["missing ok", ["--check-file", record({ msg: "m", check: {} }, "b.json")]],
    ["secret", ["--check-file", record({ msg: "m", ok: true, check: { note: fakeToken } }, "c.json")]],
    ["control", ["--check-file", record({ msg: "m", ok: true, check: { note: "a\nb" } }, "d.json")]],
    ["empty array", ["--check-file", record({ msg: "m", ok: true, check: { files: [] } }, "e.json")]],
    ["bad key", ["--check-file", record({ msg: "m", ok: true, check: { "1x": "v" } }, "f.json")]],
    ["float data", ["--check-file", record({ msg: "m", ok: true, data: { ms: 1.5 }, check: {} }, "g.json")]],
    ["too many keys", ["--check-file", record({ msg: "m", ok: true, check: Object.fromEntries(Array.from({ length: 33 }, (_, i) => [`k${i}`, "v"])) }, "h.json")]],
    ["too long", ["--check-file", record({ msg: "m", ok: true, check: { files: Array.from({ length: 20 }, () => "x".repeat(4000)) } }, "i.json")]],
    ["duplicate key", ["--check-file", record('{"msg":"m","ok":true,"ok":false,"check":{}}', "j.json")]],
    ["secret-named key with array", ["--check-file", record({ msg: "m", ok: true, check: { [keyName]: ["q8Zr4Lw2Xk9Pm3Ns"] } }, "k.json")]],
    ["secret word inside key", ["--check-file", record({ msg: "m", ok: true, check: { ["api" + "Key" + "Hash"]: "0123" } }, "l.json")]],
    ["mixed --msg", ["--check-file", good, "--msg", "x"]],
    ["mixed --by", ["--check-file", good, "--by", "agent"]],
    ["missing file", []],
    ["unknown task", ["--check-file", good]],
  ];
  for (const [name, args] of rejected) {
    const result = f.run(["project", "log", "P001", ...(name === "unknown task" ? ["T09"] : []), "--type", "check", ...args]);
    assert.notEqual(result.status, 0, `${name}: ${result.stdout}`);
  }
  assert.notEqual(f.run(["project", "log", "P001", "--type", "note", "--msg", "x", "--check-file", good]).status, 0);
  assert.equal(readFileSync(log, "utf8").trim().split("\n").length, 1, "rejected records are not written");
  writeFileSync(log, readFileSync(log, "utf8") + '{"ts":');
  const torn = f.run(["project", "log", "P001", "--type", "check", "--check-file", good]);
  assert.notEqual(torn.status, 0); assert.match(torn.stderr, /끝 줄이 끊겼다/);
});

test("P-6 --check-file은 명령을 실행한 작업본의 로그에만 쓴다", () => {
  const h = worktreeFixture("check", () => "\n");
  const record = join(h.f.scratch, "main-record.json");
  writeFileSync(record, JSON.stringify({ msg: "main에서 돈 검사", ok: true, check: realisticCheck() }));
  const projectLog = join(h.worktree, h.log), mainLog = join(h.f.dir, "log.jsonl");
  const worktreeBefore = readFileSync(projectLog), mainBefore = readFileSync(mainLog, "utf8");
  const written = h.f.run(["project", "log", "P001", "--type", "check", "--check-file", record]);
  assert.equal(written.status, 0, written.stdout + written.stderr);
  assert.deepEqual(readFileSync(projectLog), worktreeBefore, "the project worktree's log is untouched");
  const added = readFileSync(mainLog, "utf8").slice(mainBefore.length);
  assert.equal(added.split("\n").filter(Boolean).length, 1);
  assert.match(added, /"msg":"main에서 돈 검사"/);
  // A checkout without the project folder fails instead of writing elsewhere.
  const other = tempDir("pace-check-records-other-");
  assert.equal(spawnSync("git", ["-C", other, "init", "-q", "-b", "main"], { encoding: "utf8", env: sessionFreeEnv() }).status, 0);
  const missing = runPace(["project", "log", "P001", "--type", "check", "--check-file", record], { cwd: other, home: h.f.home });
  assert.notEqual(missing.status, 0, missing.stdout);
  assert.deepEqual(readFileSync(projectLog), worktreeBefore);
});

test("P-5 검사 기록이 있어도 통계·METRICS·대시보드 결과가 같고 실제 모양의 기록은 비밀 검사에 걸리지 않는다", () => {
  const f = fixture();
  const repo = openRepo(f.root), ref = findProject(repo, "P001");
  const at = (minute: number) => new Date(Date.UTC(2026, 11, 10, 1, minute)).toISOString();
  const events: ProjectEvent[] = [
    { ts: at(0), p: "P001", type: "start", by: "cli", msg: "start: codex · launch planned", ok: true },
    { ts: at(5), p: "P001", type: "question", by: "agent", msg: "범위 확인", to: "owner", requestId: "q1" },
    { ts: at(9), p: "P001", type: "answer", by: "user", msg: "확인", requestId: "q1" },
    { ts: at(12), p: "P001", type: "review", by: "agent", msg: "reviewer pass blocking 0 should_fix 1", data: { blocking: 0, should_fix: 1, tester: 0, reviewer: 1, pass: 1, fail: 0 } },
    { ts: at(20), p: "P001", type: "gate", by: "cli", msg: "finish: checks", ok: false, data: { finish: 1 } },
  ];
  for (const event of events) assert.ok(recordEvent(f.dir, event));
  const now = at(30), home = f.home;
  const snapshot = () => {
    const stats = JSON.stringify(collectDashboard(repo, ref, { now, home, env: {} }));
    refreshProjectMetrics(repo, ref, { now, home, env: {} });
    const metrics = readFileSync(join(f.dir, "METRICS.md"), "utf8") + readFileSync(join(f.root, "projects/METRICS.md"), "utf8");
    const dashboard = JSON.stringify(collectProjectDashboard(repo, now, false));
    return { stats, metrics, dashboard };
  };
  const plain = snapshot();
  const records = [checkRow("P001", { ts: at(1) }), checkRow("P001", { ts: at(25), ok: false, check: { failed: ["suite > case"], target: "a" } }), checkRow("P001", { ts: "2026-12-09T00:00:00.000Z" })];
  for (const record of records) {
    validateEvent(record);
    assert.equal(hasSecret(JSON.stringify(record)), false);
    assert.ok(recordEvent(f.dir, record));
  }
  assert.deepEqual(snapshot(), plain);
  assert.deepEqual(findSecrets(f.dir), []);
  assert.deepEqual(handoffPrivacyIssues(f.root), []);
});

test("check 칸과 형식 규칙", () => {
  const ok = checkRow();
  validateEvent(ok);
  validateEvent({ ...ok, t: "T01" });
  const bad: [string, ProjectEvent][] = [
    ["agent author", { ...ok, by: "agent" }],
    ["missing ok", { ...ok, ok: undefined }],
    ["missing check", { ...ok, check: undefined }],
    ["src", { ...ok, src: "자체 판단" }],
    ["array check", { ...ok, check: [] as unknown as ProjectEvent["check"] }],
    ["number value", { ...ok, check: { n: 1 } as unknown as ProjectEvent["check"] }],
    ["nested array", { ...ok, check: { n: [["a"]] } as unknown as ProjectEvent["check"] }],
    ["long key", { ...ok, check: { ["k".repeat(65)]: "v" } }],
    ["blank value", { ...ok, check: { k: "  " } }],
    ["too many items", { ...ok, check: { k: Array.from({ length: 1001 }, () => "v") } }],
    ["check on gate", { ...ok, type: "gate", data: { finish: 1 } }],
    ["secret-named key, array value", { ...ok, check: { [keyName]: ["q8Zr4Lw2Xk9Pm3Ns"] } }],
    ["secret word in key, any case", { ...ok, check: { ["DB" + "PASS" + "WORD"]: "x" } }],
    ["secret word in key, short value", { ...ok, check: { ["api" + "_key" + "Id"]: "1" } }],
  ];
  for (const [name, event] of bad) assert.throws(() => validateEvent(event), Error, name);
});
