diff --git a/src/project/harness.ts b/src/project/harness.ts
index e551617..0e99fab 100644
--- a/src/project/harness.ts
+++ b/src/project/harness.ts
@@ -1,7 +1,7 @@
 import { adoptTeamMetrics, teamRetrospectiveIssues, teamRetrospectiveRequired } from "./team-retrospective.ts";
 import { InputSnapshot } from "../core/input-snapshot.ts";
 import { assertTeamFinishDestination, assertTeamFinishInputs, assertTeamFinishScope, checkedTeamTarget, commitTeamFinish, hasTeamFinishHistory, teamFinishFile, writeTeamFinish } from "./team-finish.ts";
-import { resolveWorkerRole, roleInstruction, startRoleRecord, type WorkerRole } from "../team/worker-role.ts";
+import { resolveWorkerRole, roleInstruction, soleLeadRole, startRoleRecord, type WorkerRole } from "../team/worker-role.ts";
 import { safeTeamPath } from "../team/store.ts";
 import { hasPermissionReview, reviewIssues, taskPlanWarnings, workingReview, type PermissionCheck, type ReviewCandidate } from "./pre-review.ts";
 import { APPLIED_REVIEW, isGitObject, permissionPath, type ApprovedTaskEdit, type ReviewPermission } from "./review-permission.ts";
@@ -522,6 +522,8 @@ function requireOwnWorktree(repo: Repo, ref: ProjectRef, command: string): void
 export function newProject(repo: Repo, name: string, options: { from?: string; date?: string } = {}): ProjectRef {
   if (repo.inWorktree) throw new HarnessError("new는 main 체크아웃에서만 실행한다 — worktree 안에서는 새 프로젝트를 만들지 않는다");
   requireBase(repo, "new");
+  // Role discovery runs Git reads; finish it before the number is taken so it never widens number→write.
+  const lead = soleLeadRole(repo.root);
   const date = options.date ?? today();
   const number = String(nextProjectNumber(repo)).padStart(3, "0");
   const dirName = `P${number}_${yymmdd(date)}_${folderName(name)}`;
@@ -533,10 +535,21 @@ export function newProject(repo: Repo, name: string, options: { from?: string; d
   const rel = relativeGitPath(repo.mainRoot, ref.worktree);
   let filled = fillTemplate(template("PROJECT.md"), { projectId: ref.id, projectName: name.trim(), date, datetime: options.date ? `${options.date} ${memoDateTime(new Date()).slice(11)}` : memoDateTime(new Date()), source, branch: ref.branch, worktree: `${rel}/` });
   for (const brief of briefs) filled = appendRow(filled, "## 태스크", `| T${brief.id} | ${brief.name} | 대기 | |`);
+  filled = withLeadRole(filled, lead);
   writeFileAtomic(join(dir, "PROJECT.md"), withBrainMaterials(filled, brainCandidates(repo.root, name, backlog ? join(backlog, "BACKLOG.md") : undefined)));
   return ref;
 }
 
+/** 머리의 빈 `- 작업자 역할:` 줄 하나에만 이름을 넣는다. 주석은 남기고, 값이 있거나 줄이 없거나 여럿이면 그대로 둔다. */
+function withLeadRole(text: string, lead: string | undefined): string {
+  if (lead === undefined) return text;
+  const at = text.search(/\n## /), head = at < 0 ? text : text.slice(0, at);
+  const rows = [...head.matchAll(/^- 작업자 역할:([ \t]*)((?:<!--.*?-->)?)[ \t]*$/gm)];
+  if (rows.length !== 1 || [...head.matchAll(/^- 작업자 역할:/gm)].length !== 1) return text;
+  const row = rows[0]!;
+  return text.slice(0, row.index) + `- 작업자 역할: ${lead}${row[2] ? ` ${row[2]}` : ""}` + text.slice(row.index! + row[0].length);
+}
+
 /** 계약의 재료 후보 — 프로젝트 이름(과 백로그 단계 제목)으로 브레인을 찾는다. 브레인이 없으면 null. */
 export function brainCandidates(root: string, name: string, from?: string): string[] | null {
   if (!existsSync(join(brainDir(root), "SCHEMA.md"))) return null;
diff --git a/src/team/worker-role.ts b/src/team/worker-role.ts
index 66e2fb0..487075a 100644
--- a/src/team/worker-role.ts
+++ b/src/team/worker-role.ts
@@ -1,7 +1,7 @@
 import { spawnSync } from "node:child_process";
 import { readFileSync } from "node:fs";
 import { isAbsolute, join } from "node:path";
-import { parseTeamSource, type TeamMember } from "./model.ts";
+import { LEGACY_TEAM_DIR, parseTeamSource, TEAM_AGENTS_DIR, type TeamMember } from "./model.ts";
 import { findTeamSource, readTeamFile } from "./store.ts";
 import { resolveTeamSettings } from "../core/worker-tiers.ts";
 import { resolveWorkerSettings } from "../core/worker-settings.ts";
@@ -12,11 +12,12 @@ export interface WorkerRole {
   settings: { model: string; effort?: string };
 }
 /** Definitions are strict. PROJECT discovery preserves legacy reads until a role is selected. */
-function refText(root: string, ref: string, path: string, strict = true): string | null {
+/** `git` = leading global options; `project new` passes its lazy-fetch policy, start keeps the default. */
+function refText(root: string, ref: string, path: string, strict = true, git: string[] = []): string | null {
   const env: NodeJS.ProcessEnv = { ...process.env, GIT_OPTIONAL_LOCKS: "0", GIT_NO_LAZY_FETCH: "1", GIT_TERMINAL_PROMPT: "0" };
   for (const key of ["GIT_DIR", "GIT_WORK_TREE", "GIT_COMMON_DIR", "GIT_INDEX_FILE"]) delete env[key];
   const run = (args: string[], maxBuffer = 65537) => {
-    const r = spawnSync("git", ["--literal-pathspecs", "-c", "core.fsmonitor=false", "-C", root, ...args], { env, timeout: 5000, maxBuffer });
+    const r = spawnSync("git", [...git, "--literal-pathspecs", "-c", "core.fsmonitor=false", "-C", root, ...args], { env, timeout: 5000, maxBuffer });
     if (r.status !== 0 || r.error) throw new Error(`역할 원본 ref를 읽을 수 없다: ${path}`);
     return r.stdout;
   };
@@ -35,6 +36,86 @@ function refText(root: string, ref: string, path: string, strict = true): string
   if (strict && !Buffer.from(text).equals(bytes)) throw new Error(`역할 ref UTF-8 오류: ${path}`);
   return text;
 }
+/** Blob names directly under a committed team folder; strict reading stays in refText. */
+function refTeamFiles(root: string, ref: string, dir: string, git: string[]): string[] {
+  const env: NodeJS.ProcessEnv = { ...process.env, GIT_OPTIONAL_LOCKS: "0", GIT_NO_LAZY_FETCH: "1", GIT_TERMINAL_PROMPT: "0" };
+  for (const key of ["GIT_DIR", "GIT_WORK_TREE", "GIT_COMMON_DIR", "GIT_INDEX_FILE"]) delete env[key];
+  const list = (path: string) => {
+    const r = spawnSync("git", [...git, "--literal-pathspecs", "-c", "core.fsmonitor=false", "-C", root, "ls-tree", "-z", ref, "--", path], { env, timeout: 5000, maxBuffer: 8 << 20 });
+    if (r.status !== 0 || r.error) throw new Error(`팀 원본 목록을 읽을 수 없다: ${dir}`);
+    return r;
+  };
+  // The folder itself must be a tree; a committed link or file in its place is a damaged team, not an empty one.
+  const self = list(dir).stdout.toString("utf8").split("\0").filter(Boolean);
+  if (self.some((entry) => !/^\d+ tree /.test(entry))) throw new Error(`팀 폴더는 일반 디렉터리여야 한다: ${dir}`);
+  const r = list(`${dir}/`);
+  return r.stdout.toString("utf8").split("\0").filter(Boolean).flatMap((entry) => {
+    const match = /^\d+ (\w+) [a-f0-9]+\t([^\x00]+)$/.exec(entry);
+    if (!match || !match[2]!.startsWith(`${dir}/`)) throw new Error(`팀 원본 목록 형식 오류: ${dir}`);
+    const file = match[2]!.slice(dir.length + 1);
+    if (file.includes("/") || !file.endsWith(".md") || (dir === LEGACY_TEAM_DIR && file === "resources.md")) return [];
+    // A member-shaped name that is not a blob (folder, submodule) is a damaged team, never skipped.
+    if (match[1] !== "blob") throw new Error(`팀 원본은 일반 파일이어야 한다: ${match[2]}`);
+    return [file];
+  });
+}
+function gitEnv(): NodeJS.ProcessEnv {
+  const env: NodeJS.ProcessEnv = { ...process.env, GIT_OPTIONAL_LOCKS: "0", GIT_NO_LAZY_FETCH: "1", GIT_TERMINAL_PROMPT: "0" };
+  for (const key of ["GIT_DIR", "GIT_WORK_TREE", "GIT_COMMON_DIR", "GIT_INDEX_FILE"]) delete env[key];
+  return env;
+}
+function gitOut(root: string, args: string[], git: string[]): string {
+  const r = spawnSync("git", [...git, "--literal-pathspecs", "-c", "core.fsmonitor=false", "-C", root, ...args], { env: gitEnv(), timeout: 5000, maxBuffer: 8 << 20 });
+  if (r.error || r.status !== 0) throw new Error("팀 원본 트리를 읽을 수 없다");
+  return r.stdout.toString("utf8");
+}
+/**
+ * `project new` reads objects on its own initiative, so it must never fetch a missing one from a promisor remote.
+ * Every object read carries `--no-lazy-fetch` (a missing object then fails → blank; never retried without it).
+ * A Git that does not know the option gets no discovery at all (owner decision A-1): blank, `new` still succeeds.
+ * Decided per call with the same `git` and environment as the reads; start and shared Git paths are unchanged.
+ */
+function newReadOptions(): string[] {
+  const probe = spawnSync("git", ["--no-lazy-fetch", "--version"], { env: gitEnv(), timeout: 5000, maxBuffer: 1 << 16 });
+  if (probe.error || probe.status !== 0) throw new Error("Git이 지연 가져오기 차단(--no-lazy-fetch)을 지원하지 않는다");
+  return ["--no-lazy-fetch"];
+}
+/** Case- and normalization-insensitive key: what a case-folding filesystem (e.g. APFS, NTFS) may treat as the same name. */
+const fold = (name: string) => name.normalize("NFC").toUpperCase().toLowerCase().normalize("NFC");
+/**
+ * `new` reads the commit; start later opens the checked-out files. Fill only when every path start looks up
+ * means the same thing in any checkout: no entry beside a looked-up name may fold onto it with another spelling.
+ */
+function assertLookupNamesUnambiguous(root: string, ref: string, members: string[], git: string[]): void {
+  const entries = (dir: string) => gitOut(root, ["ls-tree", "-z", "--name-only", ref, ...(dir ? ["--", `${dir}/`] : [])], git).split("\0").filter(Boolean).map((path) => path.slice(dir ? dir.length + 1 : 0));
+  const files = members.map((name) => `${name}.md`);
+  for (const [dir, lookups] of [["", [".pace"]], [".pace", ["team"]], [".pace/team", ["agents", ...files]], [TEAM_AGENTS_DIR, files]] as const) {
+    const wanted = new Map(lookups.map((name) => [fold(name), name]));
+    for (const entry of entries(dir)) {
+      const name = wanted.get(fold(entry));
+      if (name !== undefined && name !== entry) throw new Error(`팀 원본 경로 별칭: ${dir}/${entry}`);
+    }
+  }
+}
+/** `project new` only: the committed team (the HEAD that start checks out) names exactly one lead → its name. None, many, or any unreadable source → undefined. */
+export function soleLeadRole(root: string, head = "HEAD"): string | undefined {
+  try {
+    const git = newReadOptions();
+    // One commit for every read: a HEAD that moves mid-discovery must not mix two trees.
+    const ref = gitOut(root, ["rev-parse", "--verify", "--quiet", `${head}^{commit}`], git).trim();
+    if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(ref)) throw new Error("HEAD 커밋을 확인할 수 없다");
+    const names = [...new Set([TEAM_AGENTS_DIR, LEGACY_TEAM_DIR].flatMap((dir) => refTeamFiles(root, ref, dir, git)).map((file) => file.slice(0, -3)))];
+    assertLookupNamesUnambiguous(root, ref, names, git);
+    const leads = names.flatMap((name) => {
+      const source = findTeamSource(name, (path) => refText(root, ref, path, true, git));
+      if (!source) throw new Error(`팀 역할 원본이 없다: ${name}`);
+      return parseTeamSource(source.text, name, source.path).role === "lead" ? [{ name }] : [];
+    });
+    return leads.length === 1 && safeRoleName(leads[0]!.name) ? leads[0]!.name : undefined;
+  } catch {
+    return undefined;
+  }
+}
 function projectRole(project: string): string | undefined {
   const text = project.replace(/<!--[\s\S]*?(?:-->|$)/g, "");
   const at = text.search(/\n## /), head = at < 0 ? text : text.slice(0, at);
diff --git a/test/project-role.test.ts b/test/project-role.test.ts
index 2a876cb..01f4726 100644
--- a/test/project-role.test.ts
+++ b/test/project-role.test.ts
@@ -1,6 +1,6 @@
 import { test } from "node:test";
 import assert from "node:assert/strict";
-import { chmodSync, existsSync, linkSync, mkdirSync, readFileSync, readdirSync, renameSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
+import { chmodSync, existsSync, rmSync, linkSync, mkdirSync, readFileSync, readdirSync, renameSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
 import { basename, join, sep } from "node:path";
 import { spawnSync } from "node:child_process";
 import { pathToFileURL } from "node:url";
@@ -465,3 +465,315 @@ test("project role: unknown and failed launches retain distinct statuses without
     assert.equal(orca.calls().filter((args) => args[1] === "worker-start").length, 1);
   }
 });
+
+// ── P018 T01: `project new` fills the worker role only from exactly one committed lead ──
+// owner decision A-1: a Git without --no-lazy-fetch never fills the role, so fill expectations need one that has it.
+const fillsOnly = { skip: spawnSync("git", ["--no-lazy-fetch", "--version"]).status === 0 ? false : "this Git lacks --no-lazy-fetch: new leaves the role blank (owner A-1)" };
+function leadRepo(setup: (t: { root: string; run: (...args: string[]) => ReturnType<typeof runPace>; git: (...args: string[]) => string }) => void, extra: (t: { root: string; git: (...args: string[]) => string }) => void = () => {}, newEnv: (env: NodeJS.ProcessEnv, root: string) => NodeJS.ProcessEnv = (env) => env) {
+  const parent = tempDir("pace-project-lead-"), root = join(parent, "app"), home = tempDir("pace-project-lead-home-");
+  mkdirSync(root); mkdirSync(join(root, "docs"));
+  const config = join(home, "git-config"); writeFileSync(config, "");
+  const env = { ...sessionFreeEnv(), HOME: home, USERPROFILE: home, GIT_CONFIG_GLOBAL: config, GIT_CONFIG_SYSTEM: config };
+  const git = (...args: string[]) => { const r = spawnSync("git", ["-C", root, ...args], { env, encoding: "utf8" }); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
+  git("init", "-q", "-b", "main"); git("config", "user.name", "test"); git("config", "user.email", "test@example.com");
+  writeFileSync(join(root, "AGENTS.md"), "# fixture\n");
+  writeFileSync(join(root, "docs/README.md"), "# fixture\n\n## 환경\n\n- 검사: `true`\n- 보안 검사: `true`\n");
+  const run = (...args: string[]) => runPace(args, { cwd: root, home, env, timeout: 30000 });
+  setup({ root, run, git });
+  git("add", "-A"); git("commit", "-qm", "fixture");
+  extra({ root, git });
+  const created = runPace(["project", "new", "lead-test"], { cwd: root, home, env: newEnv(env, root), timeout: 30000 });
+  return { root, home, env, git, run, created, worktree: join(parent, "app.wt/P001") };
+}
+const roleLine = (root: string) => /^- 작업자 역할:.*$/m.exec(readFileSync(projectPath(root), "utf8"))![0];
+const blankRole = /^- 작업자 역할:[ \t]*(?:<!--.*?-->)?[ \t]*$/;
+const leadSource = ".pace/team/agents/pm.md";
+const withLead = ({ run }: { run: (...args: string[]) => ReturnType<typeof runPace> }) => {
+  assert.equal(run("team", "new", "builder", "--role", "maker").status, 0);
+  assert.equal(run("team", "new", "pm", "--role", "lead").status, 0);
+};
+
+test("P018 T01 S-1: one committed lead fills the new PROJECT role and start selects it", fillsOnly, () => {
+  const f = leadRepo((t) => { withLead(t); writeFileSync(join(t.root, ".pace/team/resources.md"), "# 자원\n"); });
+  assert.equal(f.created.status, 0, f.created.stderr);
+  assert.match(roleLine(f.root), /^- 작업자 역할: pm <!-- 팀 구성원 이름 하나\..*-->$/);
+  const r = f.run("project", "start", "P001", "--agent", "codex", "--no-launch"); assert.equal(r.status, 0, r.stderr);
+  const start = starts(f.worktree).at(-1)!;
+  assert.equal(start.role.name, "pm"); assert.equal(start.role.source, "project"); assert.equal(start.role.definition, leadSource);
+});
+
+const blankCases: [string, Parameters<typeof leadRepo>[0], Parameters<typeof leadRepo>[1]?][] = [
+  ["no lead", ({ run }) => assert.equal(run("team", "new", "builder", "--role", "maker").status, 0)],
+  ["two leads", (t) => { withLead(t); assert.equal(t.run("team", "new", "pm2", "--role", "lead").status, 0); }],
+  ["no team folder", () => {}],
+  ["malformed lead", (t) => { withLead(t); writeFileSync(join(t.root, leadSource), "not a team source\n"); }],
+  ["lead in both locations", (t) => { withLead(t); writeFileSync(join(t.root, ".pace/team/pm.md"), readFileSync(join(t.root, leadSource), "utf8")); }],
+  ["corrupt maker beside a valid lead", (t) => { withLead(t); writeFileSync(join(t.root, ".pace/team/agents/builder.md"), "---\nname: builder\n---\n"); }],
+  ["committed agents folder is a file beside a valid legacy lead", ({ run, root }) => {
+    assert.equal(run("team", "new", "pm", "--role", "lead").status, 0); renameSync(join(root, leadSource), join(root, ".pace/team/pm.md"));
+    rmSync(join(root, ".pace/team/agents"), { recursive: true }); writeFileSync(join(root, ".pace/team/agents"), "x\n");
+  }],
+  ["committed member names that differ only by case beside a valid lead", withLead, ({ root, git }) => {
+    const blob = spawnSync("git", ["-C", root, "hash-object", "-w", "--stdin"], { input: readFileSync(join(root, ".pace/team/agents/builder.md"), "utf8").replace("name: builder", "name: Builder") }).stdout.toString().trim();
+    git("update-index", "--add", "--cacheinfo", `100644,${blob},.pace/team/agents/Builder.md`); git("commit", "-qm", "case twin"); git("reset", "-q", "--hard");
+  }],
+  ["committed case alias of the agents folder beside a valid legacy lead", ({ run, root }) => {
+    assert.equal(run("team", "new", "pm", "--role", "lead").status, 0); renameSync(join(root, leadSource), join(root, ".pace/team/pm.md"));
+    rmSync(join(root, ".pace/team/agents"), { recursive: true }); writeFileSync(join(root, ".pace/team/Agents"), "x\n");
+  }],
+  ["agents entry with an upper-case extension beside a valid legacy lead", ({ run, root }) => {
+    assert.equal(run("team", "new", "pm", "--role", "lead").status, 0); renameSync(join(root, leadSource), join(root, ".pace/team/pm.md"));
+    writeFileSync(join(root, ".pace/team/agents/pm.MD"), "x\n");
+  }],
+  ["compatibility alias of the agents folder beside a valid legacy lead", ({ run, root }) => {
+    assert.equal(run("team", "new", "pm", "--role", "lead").status, 0); renameSync(join(root, leadSource), join(root, ".pace/team/pm.md"));
+    rmSync(join(root, ".pace/team/agents"), { recursive: true }); writeFileSync(join(root, ".pace/team/agent\u017f"), "x\n");
+  }],
+  ["committed maker path is a folder beside a valid lead", (t) => {
+    withLead(t); const path = join(t.root, ".pace/team/agents/builder.md"); unlinkSync(path); mkdirSync(path); writeFileSync(join(path, "inner.txt"), "x\n");
+  }],
+  ["new lead file left uncommitted", ({ run }) => assert.equal(run("team", "new", "builder", "--role", "maker").status, 0),
+    ({ root }) => writeFileSync(join(root, leadSource), readFileSync(join(root, ".pace/team/agents/builder.md"), "utf8").replace("name: builder", "name: pm").replace("role: maker", "role: lead"))],
+  ["committed maker edited to lead but uncommitted", ({ run }) => assert.equal(run("team", "new", "pm", "--role", "maker").status, 0),
+    ({ root }) => writeFileSync(join(root, leadSource), readFileSync(join(root, leadSource), "utf8").replace("role: maker", "role: lead"))],
+];
+if (process.platform !== "win32") blankCases.push(["linked lead source", (t) => {
+  withLead(t); const real = join(t.root, "pm-real.md"); renameSync(join(t.root, leadSource), real); symlinkSync(real, join(t.root, leadSource));
+}]);
+for (const [name, setup, extra] of blankCases) test(`P018 T01 S-2: ${name} leaves the role blank and new succeeds`, () => {
+  const f = leadRepo(setup, extra);
+  assert.equal(f.created.status, 0, f.created.stderr);
+  assert.match(roleLine(f.root), blankRole);
+  const r = f.run("project", "start", "P001", "--agent", "codex", "--no-launch"); assert.equal(r.status, 0, r.stderr);
+  const start = starts(f.worktree).at(-1)!;
+  assert.equal(start.ok, true); assert.equal(Object.hasOwn(start, "role"), false); assert.equal(start.data?.teamMetricsVersion, undefined);
+});
+
+test("P018 T01 S-3: a new-filled lead launches with its definition, tier settings and team measurement", fillsOnly, async () => {
+  const f = leadRepo(withLead), orca = fakeOrca(f.home);
+  assert.equal(f.created.status, 0, f.created.stderr);
+  const r = runPace(["project", "start", "P001", "--agent", "claude"], { cwd: f.root, home: f.home, env: { ...f.env, ...orca.env }, timeout: 30000 });
+  assert.equal(r.status, 0, r.stderr);
+  const worker = orca.calls().find((entry) => entry[1] === "worker-start")!;
+  const value = (flag: string) => worker[worker.indexOf(flag) + 1];
+  const definition = readFileSync(join(f.root, leadSource), "utf8");
+  const hash = createHash("sha256").update(definition.replaceAll("\r\n", "\n")).digest("hex");
+  const first = value("--spec")!.split("\n")[0]!;
+  assert.ok(first.startsWith(`먼저 ${leadSource}를 읽고 팀 구성원 pm의 정의대로 일한다`), first);
+  assert.ok(first.includes(hash));
+  assert.equal(value("--model"), "claude-opus-5-5"); assert.equal(value("--effort"), "high");
+  const start = starts(f.worktree).at(-1)!;
+  assert.deepEqual(start.data, { teamMetricsVersion: 1 }); assert.equal(start.role.settingsStatus, "arguments"); assert.equal(start.role.hash, hash);
+  const { readEvents } = await import("../src/project/event-log.ts");
+  const { hasTeamContract } = await import("../src/project/team-contract.ts");
+  const path = projectPath(f.worktree);
+  assert.equal(hasTeamContract("P001", readFileSync(path, "utf8"), false, readEvents(join(path, ".."))), true);
+});
+
+test("P018 T01 S-4: an older blank PROJECT stays role-free even when a lead exists", () => {
+  const f = fixture();
+  assert.match(roleLine(f.root), blankRole);
+  assert.equal(f.run("team", "new", "pm", "--role", "lead").status, 0); f.git("add", ".pace/team"); f.git("commit", "-qm", "lead");
+  const r = f.run("project", "start", "P001", "--agent", "codex", "--no-launch"); assert.equal(r.status, 0, r.stderr);
+  const start = starts(f.worktree).at(-1)!;
+  assert.equal(Object.hasOwn(start, "role"), false); assert.equal(start.data?.teamMetricsVersion, undefined);
+  assert.doesNotMatch(readFileSync(projectPath(f.worktree), "utf8"), /^- 팀 측정: v1$/m);
+});
+
+test("P018 T01 S-4: a new-filled role with a non-role host is refused before any worktree, branch or worker", fillsOnly, async () => {
+  const f = leadRepo(withLead), orca = fakeOrca(f.home);
+  assert.equal(f.created.status, 0, f.created.stderr); assert.match(roleLine(f.root), /^- 작업자 역할: pm /);
+  const r = runPace(["project", "start", "P001", "--agent", "cursor"], { cwd: f.root, home: f.home, env: { ...f.env, ...orca.env }, timeout: 30000 });
+  assert.notEqual(r.status, 0); assert.match(r.stderr, /팀 역할은 --agent claude\|codex에서 지원한다/);
+  assert.equal(existsSync(f.worktree), false); assert.equal(f.git("branch", "--list", "project/P001"), ""); assert.deepEqual(orca.calls(), []);
+  const path = projectPath(f.root), log = join(path, "../log.jsonl");
+  const events = existsSync(log) ? readFileSync(log, "utf8").trim().split("\n").filter(Boolean).map((line) => JSON.parse(line)) : [];
+  const startRows = events.filter((event) => event.type === "start");
+  assert.equal(startRows.length, 1); assert.equal(startRows[0].ok, false);
+  assert.equal(Object.hasOwn(startRows[0], "role"), false); assert.equal(startRows[0].data?.teamMetricsVersion, undefined);
+  const { readEvents } = await import("../src/project/event-log.ts");
+  const { hasTeamContract } = await import("../src/project/team-contract.ts");
+  assert.equal(hasTeamContract("P001", readFileSync(path, "utf8"), false, readEvents(join(path, ".."))), false);
+});
+
+test("P018 T01 S-1: a small lead checked out with CRLF still fills and starts", fillsOnly, () => {
+  const f = leadRepo((t) => { withLead(t); writeFileSync(join(t.root, ".gitattributes"), "*.md text eol=crlf\n"); });
+  assert.equal(f.created.status, 0, f.created.stderr); assert.match(roleLine(f.root), /^- 작업자 역할: pm /);
+  const r = f.run("project", "start", "P001", "--agent", "codex", "--no-launch"); assert.equal(r.status, 0, r.stderr);
+  assert.equal(starts(f.worktree).at(-1)!.role.name, "pm");
+});
+
+const padTo = (path: string, size: number) => writeFileSync(path, readFileSync(path, "utf8") + "\n" + "xxxxxxxxx\n".repeat(Math.floor((size - readFileSync(path).length - 1) / 10)));
+test("P018 T01 S-1: a large LF lead kept LF by eol=lf despite core.autocrlf=true still fills and starts", fillsOnly, () => {
+  const f = leadRepo((t) => { withLead(t); padTo(join(t.root, leadSource), 65000); writeFileSync(join(t.root, ".gitattributes"), "*.md text eol=lf\n"); t.git("config", "core.autocrlf", "true"); });
+  assert.equal(f.created.status, 0, f.created.stderr); assert.match(roleLine(f.root), /^- 작업자 역할: pm /);
+  const r = f.run("project", "start", "P001", "--agent", "codex", "--no-launch"); assert.equal(r.status, 0, r.stderr);
+  assert.equal(starts(f.worktree).at(-1)!.role.name, "pm");
+});
+
+test("P018 T01 S-1: a full-width look-alike folder beside a valid legacy lead still fills and starts", fillsOnly, () => {
+  const f = leadRepo(({ run, root }) => { assert.equal(run("team", "new", "pm", "--role", "lead").status, 0); renameSync(join(root, leadSource), join(root, ".pace/team/pm.md")); rmSync(join(root, ".pace/team/agents"), { recursive: true }); writeFileSync(join(root, ".pace/team/\uff41\uff47\uff45\uff4e\uff54\uff53"), "x\n"); });
+  assert.equal(f.created.status, 0, f.created.stderr); assert.match(roleLine(f.root), /^- 작업자 역할: pm /);
+  const r = f.run("project", "start", "P001", "--agent", "codex", "--no-launch"); assert.equal(r.status, 0, r.stderr);
+  assert.equal(starts(f.worktree).at(-1)!.role.name, "pm");
+});
+
+test("P018 T01 S-1: a lead with ident but no $Id marker still fills and starts", fillsOnly, () => {
+  const f = leadRepo((t) => { withLead(t); writeFileSync(join(t.root, ".gitattributes"), "*.md ident\n"); });
+  assert.equal(f.created.status, 0, f.created.stderr); assert.match(roleLine(f.root), /^- 작업자 역할: pm /);
+  const r = f.run("project", "start", "P001", "--agent", "codex", "--no-launch"); assert.equal(r.status, 0, r.stderr);
+});
+
+test("P018 T01 S-1: a main-only relative attributes file that the new worktree will not see does not blank a lead that fits", fillsOnly, () => {
+  const f = leadRepo((t) => { withLead(t); padTo(join(t.root, leadSource), 65000); t.git("config", "core.attributesFile", "local-attributes"); },
+    ({ root }) => writeFileSync(join(root, "local-attributes"), "*.md text eol=crlf\n"));
+  assert.equal(f.created.status, 0, f.created.stderr); assert.match(roleLine(f.root), /^- 작업자 역할: pm /);
+  const r = f.run("project", "start", "P001", "--agent", "codex", "--no-launch"); assert.equal(r.status, 0, r.stderr);
+});
+
+test("P018 T01 boundary: checkout-only growth is outside new; start's existing re-check refuses before any worker", fillsOnly, () => {
+  const f = leadRepo((t) => { withLead(t); padTo(join(t.root, leadSource), 65000); writeFileSync(join(t.root, ".gitattributes"), "*.md text eol=crlf\n"); }), orca = fakeOrca(f.home);
+  assert.equal(f.created.status, 0, f.created.stderr); assert.match(roleLine(f.root), /^- 작업자 역할: pm /);
+  const r = runPace(["project", "start", "P001", "--agent", "codex"], { cwd: f.root, home: f.home, env: { ...f.env, ...orca.env }, timeout: 30000 });
+  assert.notEqual(r.status, 0); assert.match(r.stderr, /64KiB|크기/);
+  assert.equal(orca.calls().some((call) => call[1] === "worker-start"), false);
+});
+
+for (const [name, change] of [
+  ["committed lead deleted only in the working tree", (root: string) => unlinkSync(join(root, leadSource))],
+  ["committed maker path replaced by a folder only in the working tree", (root: string) => { unlinkSync(join(root, ".pace/team/agents/builder.md")); mkdirSync(join(root, ".pace/team/agents/builder.md")); }],
+] as const) test(`P018 T01 S-1: ${name} still fills from the committed HEAD that start checks out`, fillsOnly, () => {
+  const f = leadRepo(withLead, ({ root }) => change(root));
+  assert.equal(f.created.status, 0, f.created.stderr);
+  assert.match(roleLine(f.root), /^- 작업자 역할: pm /);
+  const r = f.run("project", "start", "P001", "--agent", "codex", "--no-launch"); assert.equal(r.status, 0, r.stderr);
+  const start = starts(f.worktree).at(-1)!;
+  assert.equal(start.role.name, "pm"); assert.equal(start.role.source, "project");
+});
+
+// ── P018 T01: `new` never lazily fetches a missing role object from a promisor remote ──
+// Real Git runs the reads; a `git` shim on PATH only simulates (a) a Git that ignores GIT_NO_LAZY_FETCH but knows
+// `--no-lazy-fetch` and (b) an old Git that rejects the option — simulations, not measurements of old binaries.
+const realGit = spawnSync(process.platform === "win32" ? "where" : "which", ["git"], { encoding: "utf8" }).stdout.split(/\r?\n/)[0]!.trim();
+const realGitLazyOption = spawnSync(realGit, ["--no-lazy-fetch", "--version"]).status === 0;
+function partialLead(missing: "none" | "blob" | "tree" | "plain", shim: "real" | "env-ignored" | "old" = "real") {
+  const parent = tempDir("pace-project-partial-"), src = join(parent, "src"), root = join(parent, "app"), home = tempDir("pace-project-partial-home-");
+  const config = join(home, "git-config"); writeFileSync(config, "");
+  const env: NodeJS.ProcessEnv = { ...sessionFreeEnv(), HOME: home, USERPROFILE: home, GIT_CONFIG_GLOBAL: config, GIT_CONFIG_SYSTEM: config };
+  const git = (cwd: string, ...args: string[]) => { const r = spawnSync(realGit, ["-C", cwd, ...args], { env, encoding: "utf8" }); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
+  mkdirSync(join(src, "docs"), { recursive: true });
+  git(src, "init", "-q", "-b", "main"); git(src, "config", "user.name", "test"); git(src, "config", "user.email", "test@example.com");
+  writeFileSync(join(src, "AGENTS.md"), "# fixture\n");
+  writeFileSync(join(src, "docs/README.md"), "# fixture\n\n## 환경\n\n- 검사: `true`\n- 보안 검사: `true`\n");
+  withLead({ run: (...args: string[]) => runPace(args, { cwd: src, home, env, timeout: 30000 }) });
+  git(src, "add", "-A"); git(src, "commit", "-qm", "fixture"); git(src, "config", "uploadpack.allowFilter", "true");
+  const url = pathToFileURL(src).href;
+  if (missing === "plain") git(parent, "clone", "-q", url, root);
+  else if (missing === "blob") {
+    git(parent, "clone", "-q", "--filter=blob:none", "--no-checkout", url, root);
+    git(root, "sparse-checkout", "set", "--no-cone", "/*", `!/${leadSource}`); git(root, "checkout", "-q", "main");
+  } else git(parent, "clone", "-q", "--filter=blob:none", url, root);
+  if (missing === "tree") {
+    // Loose copies of every fetched object, then drop the agents tree: a promisor repository missing one tree.
+    const pack = join(root, ".git/objects/pack"), moved = join(parent, "packs"), tree = git(root, "rev-parse", "HEAD:.pace/team/agents");
+    renameSync(pack, moved); mkdirSync(pack);
+    for (const file of readdirSync(moved).filter((name) => name.endsWith(".pack"))) assert.equal(spawnSync(realGit, ["-C", root, "unpack-objects", "-q"], { env, input: readFileSync(join(moved, file)) }).status, 0);
+    unlinkSync(join(root, ".git/objects", tree.slice(0, 2), tree.slice(2)));
+  }
+  git(root, "config", "user.name", "test"); git(root, "config", "user.email", "test@example.com");
+  const fetches = join(parent, "fetch.log"), calls = join(parent, "git.log"), bin = join(parent, "bin"); writeFileSync(fetches, ""); writeFileSync(calls, ""); mkdirSync(bin);
+  const uploadPack = join(parent, "upload-pack.sh");
+  writeFileSync(uploadPack, `#!/bin/sh\necho "$*" >> '${fetches}'\nexec git-upload-pack "$@"\n`); chmodSync(uploadPack, 0o755);
+  git(root, "config", "remote.origin.uploadpack", uploadPack);
+  const local = (object: string) => spawnSync(realGit, ["-C", root, "--no-lazy-fetch", "cat-file", "-e", object], { env }).status === 0;
+  if (shim !== "real") {
+    const old = shim !== "env-ignored";
+    writeFileSync(join(bin, "git"), `#!/bin/sh\nunset GIT_NO_LAZY_FETCH\necho "$*" >> '${calls}'\n` +
+      (old ? `case " $* " in *" --no-lazy-fetch "*) echo "unknown option: --no-lazy-fetch" >&2; exit 129;; esac\n` : "") +
+      `exec '${realGit}' "$@"\n`);
+    chmodSync(join(bin, "git"), 0o755);
+    env.PATH = `${bin}:${process.env.PATH}`;
+  }
+  const before = { lead: local(`HEAD:${leadSource}`), agents: local("HEAD:.pace/team/agents") };
+  writeFileSync(fetches, ""); writeFileSync(calls, "");
+  const created = runPace(["project", "new", "lead-test"], { cwd: root, home, env, timeout: 30000 });
+  const lines = (file: string) => readFileSync(file, "utf8").split("\n").filter(Boolean);
+  return { root, created, before, fetches: lines(fetches), roleReads: lines(calls).filter((line) => / (ls-tree|cat-file) /.test(` ${line} `)), local };
+}
+// The fixture checks object presence with the real Git's --no-lazy-fetch; without it presence would be misread.
+const posixOnly = { skip: process.platform === "win32" ? "POSIX shell upload-pack logger and git shim" : !realGitLazyOption ? "this Git lacks --no-lazy-fetch for fixture checks" : false };
+
+test("P018 T01 S-1: a supported Git fills the lead in a partial clone whose role objects are already local, with no fetch", posixOnly, () => {
+  const f = partialLead("none");
+  assert.deepEqual(f.before, { lead: true, agents: true });
+  assert.equal(f.created.status, 0, f.created.stderr); assert.match(roleLine(f.root), /^- 작업자 역할: pm /);
+  assert.deepEqual(f.fetches, []);
+});
+for (const [missing, shim] of [["blob", "real"], ["tree", "real"], ["blob", "env-ignored"], ["tree", "env-ignored"]] as const) test(`P018 T01 S-2: a missing ${missing} in a partial clone (${shim} Git) leaves the role blank with no fetch`, posixOnly, () => {
+  const f = partialLead(missing, shim);
+  assert.equal(missing === "blob" ? f.before.lead : f.before.agents, false);
+  assert.equal(f.created.status, 0, f.created.stderr); assert.match(roleLine(f.root), blankRole);
+  assert.deepEqual(f.fetches, []);
+  assert.equal(f.local(missing === "blob" ? `HEAD:${leadSource}` : "HEAD:.pace/team/agents"), false);
+});
+for (const missing of ["none", "plain"] as const) test(`P018 T01 S-2: a Git without --no-lazy-fetch (simulated) reads no role object and leaves the role blank (${missing === "none" ? "partial clone" : "plain repository"})`, posixOnly, () => {
+  // owner decision A-1: no lazy-fetch guard → no discovery, even where a local read would have been harmless.
+  const f = partialLead(missing, "old");
+  assert.equal(f.created.status, 0, f.created.stderr); assert.match(roleLine(f.root), blankRole);
+  assert.deepEqual(f.roleReads, []); assert.deepEqual(f.fetches, []);
+});
+test("P018 T01 boundary: a local replacement object is Git's view for new, start and checkout alike", fillsOnly, () => {
+  // Out of contract (hub): a user-made `git replace` is applied by checkout and start; new reads the same view.
+  const f = leadRepo(({ run }) => {
+    assert.equal(run("team", "new", "builder", "--role", "maker").status, 0);
+    assert.equal(run("team", "new", "pm", "--role", "maker").status, 0);
+  }, ({ root, git }) => {
+    const original = git("rev-parse", `HEAD:${leadSource}`);
+    const lead = spawnSync("git", ["-C", root, "hash-object", "-w", "--stdin"], { input: readFileSync(join(root, leadSource), "utf8").replace("role: maker", "role: lead") }).stdout.toString().trim();
+    git("replace", original, lead);
+  });
+  assert.equal(f.created.status, 0, f.created.stderr); assert.match(roleLine(f.root), /^- 작업자 역할: pm /);
+  const r = f.run("project", "start", "P001", "--agent", "codex", "--no-launch"); assert.equal(r.status, 0, r.stderr);
+  assert.equal(starts(f.worktree).at(-1)!.role.name, "pm");
+  assert.match(readFileSync(join(f.worktree, leadSource), "utf8"), /^role: lead$/m);
+});
+test("P018 T01 S-2: HEAD moving between the member listing and the source reads cannot mix two commits", posixOnly, () => {
+  // Commit A: pm and review are both leads (blank). Commit B: review becomes a maker, owner a lead.
+  // Reading A's names with B's bodies would count only pm and fill it.
+  const f = leadRepo(({ run }) => {
+    assert.equal(run("team", "new", "pm", "--role", "lead").status, 0);
+    assert.equal(run("team", "new", "review", "--role", "lead").status, 0);
+  }, ({ root, git }) => {
+    const a = git("rev-parse", "HEAD");
+    const review = join(root, ".pace/team/agents/review.md");
+    writeFileSync(review, readFileSync(review, "utf8").replace("role: lead", "role: maker"));
+    writeFileSync(join(root, ".pace/team/agents/owner.md"), readFileSync(join(root, leadSource), "utf8").replace("name: pm", "name: owner"));
+    git("add", "-A"); git("commit", "-qm", "B"); const b = git("rev-parse", "HEAD");
+    git("reset", "-q", "--hard", a);
+    const bin = join(root, "..", "bin"), flag = join(root, "..", "moved"); mkdirSync(bin);
+    writeFileSync(join(bin, "git"), `#!/bin/sh\nfor a in "$@"; do case "$a" in .pace/team/agents/) if [ ! -e '${flag}' ]; then : > '${flag}'; '${realGit}' "$@"; s=$?; '${realGit}' -C '${root}' update-ref refs/heads/main ${b}; exit $s; fi;; esac; done\nexec '${realGit}' "$@"\n`);
+    chmodSync(join(bin, "git"), 0o755);
+  }, (env, root) => ({ ...env, PATH: `${join(root, "..", "bin")}:${process.env.PATH}` }));
+  assert.ok(existsSync(join(f.root, "..", "moved")), "the listing ran and HEAD moved");
+  assert.equal(f.created.status, 0, f.created.stderr); assert.match(roleLine(f.root), blankRole);
+});
+test("P018 T01 S-1: thousands of non-member files beside the team still leave the listing readable and fill the lead", fillsOnly, () => {
+  // A listing over the old 1 MiB buffer (about 1.2 MB here) must not silently blank a valid lead.
+  const f = leadRepo((t) => {
+    withLead(t);
+    for (let i = 0; i < 4000; i++) writeFileSync(join(t.root, `.pace/team/agents/notes-${String(i).padStart(5, "0")}-${"x".repeat(200)}.txt`), "");
+  });
+  assert.equal(f.created.status, 0, f.created.stderr); assert.match(roleLine(f.root), /^- 작업자 역할: pm /);
+});
+test("P018 T01 S-1: role discovery finishes before the project number is taken, so it never widens number→write", { skip: process.platform === "win32" ? "POSIX git shim" : fillsOnly.skip }, () => {
+  // A concurrent `new` that claims P001 while discovery is listing the team must push this one to P002.
+  const f = leadRepo(withLead, ({ root }) => {
+    const bin = join(root, "..", "bin"), flag = join(root, "..", "claimed"); mkdirSync(bin);
+    writeFileSync(join(bin, "git"), `#!/bin/sh\nfor a in "$@"; do case "$a" in .pace/team/agents/) if [ ! -e '${flag}' ]; then : > '${flag}'; '${realGit}' -C '${root}' branch project/P001 >/dev/null 2>&1; fi;; esac; done\nexec '${realGit}' "$@"\n`);
+    chmodSync(join(bin, "git"), 0o755);
+  }, (env, root) => ({ ...env, PATH: `${join(root, "..", "bin")}:${process.env.PATH}` }));
+  assert.ok(existsSync(join(f.root, "..", "claimed")), "discovery listed the team and the competing number was claimed");
+  assert.equal(f.created.status, 0, f.created.stderr);
+  assert.match(f.created.stdout, /projects\/P002_/);
+  assert.match(readFileSync(join(f.root, readdirSync(join(f.root, "projects")).filter((n) => n.startsWith("P002_")).map((n) => `projects/${n}/PROJECT.md`)[0]!), "utf8"), /^- 작업자 역할: pm /m);
+});
