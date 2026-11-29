diff --git a/docs/AGENT-CALL.md b/docs/AGENT-CALL.md
index a8c70c3..e2a2376 100644
--- a/docs/AGENT-CALL.md
+++ b/docs/AGENT-CALL.md
@@ -44,7 +44,7 @@
 
 ### 호스트의 팀 구성원 호출
 
-Claude 설치는 `SubagentStart`·`SubagentStop`·`PostToolUse(Agent)`를 등록한다. 프로젝트·백로그 위치에서 저장소에 정의된 구성원을 호출하면 프로젝트 또는 백로그 호출 원장에 동일 ID의 행을 보강한다. 설정 요청값은 동기화된 생성물에서 확인한다. 자식 effort는 종료 훅, 모델·시간·토큰은 Agent가 반환한 자식 보고에서 확인한다. Agent 결과의 `usage`와 `totalTokens`는 자식의 마지막 모델 요청에 대한 호스트 보고다. 여러 요청에 걸친 호출의 전체 토큰 사용량은 미확인이다. 백그라운드와 중단 등에서 결과를 받지 못하면 확인한 값만 기록한다.
+Claude 설치는 `SubagentStart`·`SubagentStop`·`PostToolUse(Agent)`를 등록한다. 프로젝트·백로그 위치에서 저장소에 정의된 구성원을 호출하면 프로젝트 또는 백로그 호출 원장에 동일 ID의 행을 보강한다. 설정 요청값은 동기화된 생성물에서 확인한다. 자식 effort는 종료 훅, 모델·시간·토큰은 Agent가 반환한 자식 보고에서 확인한다. Agent 결과의 `usage`와 `totalTokens`는 자식의 마지막 모델 요청에 대한 호스트 보고다. 여러 요청에 걸친 호출의 전체 토큰 사용량은 미확인이다. 백그라운드와 중단 등에서 결과를 받지 못하면 확인한 값만 기록한다. `pace project done`은 그 프로젝트의 Claude native 행 중 시간·토큰·상태가 빈 것을 같은 ID(세션·자식·부모 프롬프트)의 호스트 하위 에이전트 기록 구간에서 채운다 — 구간의 첫→끝 시각, 메시지별 입력·출력 토큰 합, 끝난 자식이면 completed. 아직 이어질 수 있는 마지막 구간과 기록을 찾지 못한 행은 그대로 두고, 기록의 원문은 옮기지 않는다.
 
 훅 입력에서 호스트별 세션과 자식 식별자를 알고 있다면 PM은 JSON에 `session_id`, `agent_id`를 넣고, Claude가 부모 턴의 `prompt_id`를 보고하면 그 필드도 함께 넣어 `pace agent call-id --host claude|codex`의 표준입력에 넣는다. 이 명령은 호출 ID 해시만 반환한다. 같은 자식의 연속 턴을 구분할 때는 보고된 턴 식별자를 함께 사용한다. 선택된 범위는 Git 로컬 영수증에 고정되고 뒤늦게 다른 작업 경로에서 온 이벤트도 같은 범위를 사용한다. 뒤이은 수동 입력은 그 ID, 기존 행의 `at`와 `task`, `route: "native"`를 사용한다. 자동 기록보다 먼저 쓰는 경우에도 같은 해시를 사용한다. 자동 관측이 시작 이후에 처음 도착하면 최초 관측 시각을 사용한다. 원장의 최초 시각과 귀속은 후속 관측으로 바뀌지 않는다. 자식의 상태·측정이 없으면 미확인으로 두며 PM이 호스트의 직접 관측으로 보강할 수 있다.
 
diff --git a/docs/TEAM-METRICS.md b/docs/TEAM-METRICS.md
index 6927d76..42f5516 100644
--- a/docs/TEAM-METRICS.md
+++ b/docs/TEAM-METRICS.md
@@ -61,7 +61,7 @@ Team finish는 기존 src 필드의 `finish:<24자리 hex>`로 시도를 구별
 
 증거는 프로젝트 폴더 안의 기존 v1 `team-evidence` 영수증을 사용한다. `purposes`는 `role-observation`을 포함하고 `period.start/end/unit`은 조회 구간과 일치해야 한다. 출처의 `sourceRef`는 `role-observation:<role>:condition-not-triggered:<locator>` 또는 `role-observation:<role>:none:<locator>`다. 영수증은 같은 구간의 프로젝트 `note`에서 `src: "team-role-nonparticipation"`과 프로젝트 기준 상대 `ref`로 연결한다. 파일 경로는 슬래시로 구분한다. JSON의 각 분류 행은 `{role,status,refs}`로 관측에 쓴 영수증을 남긴다. 신고는 실제 사용 여부의 인증 수단이 아니며 관측 범위가 바뀌면 다시 대조한다.
 
-호출 로그(`calls/log.jsonl`)는 프로젝트 사건 로그의 `role`, `to`, `requestId` 및 소통 원장을 채우지 않는 별도 자료로 수집한다. 이 필드는 역할 시작·질문·답과 실제 인계가 있을 때 그 사건에 사용한다. 팀 채택은 기존 `hasTeamContract`로 판정한다. `pace project stats`는 팀 채택 여부와 관계없이 호출을 이름·실행기별 별도 절(`--json`의 `agentCalls`)로 보여 준다. 이 절은 기록된 시도 수, 시간과 토큰의 알려진 합 및 미확인 건수를 보고한다. 입력·출력·호스트 총 토큰을 서로 더하지 않는다. Codex p의 `tokens used`는 호출 원장의 총량이다. 검토 원장에는 동일 값이 기존 `usage.output_tokens` 호환 슬롯에 남으며 호출 집계의 출력 토큰은 미확인으로 둔다. 호출 수치와 검토 원장 및 기존 구간 토큰은 합산하지 않는다. 호출 기록만 있을 때는 팀 `METRICS.md` 절과 팀 회고·마감 요구를 만들지 않는다. 팀 지표가 만들어지는 프로젝트에서는 구간 안의 `completed`이고 `definition`(적재한 정의 지문)이 있는 호출 행의 구성원을 참여로 센다. 지문 없는 옛 라벨 행·실패·중단 행은 참여 근거가 아니다. 조회(`pace project stats`)는 호출 절과 같은 원장 범위 — 소유 worktree와 main 원장을 같은 ID 한 번으로 합친 것 — 를 읽는다. 마감과 `stats --write`의 지표는 결산 체크아웃의 원장만 읽으므로, main에서 부른 호출이 그 원장에 없으면 마감 지표의 참여로 잡히지 않는다. 원장을 읽을 수 없으면 경고를 남기고 원장에서 얻는 참여만 세지 않는다. 허브가 main에서 부른 native 서브에이전트 호출은 호출 원장 밖이라 사용·미사용 근거로 쓰지 않는다. 실제 역할·질문·요청 사건이나 소통 원장이 있는 미채택 프로젝트의 기존 팀 요약은 계속 제공한다. 호출 형식과 수집기는 BL261125_01 BR03에서 이 경계를 적용한다.
+호출 로그(`calls/log.jsonl`)에는 `pace agent` 호출, 호스트 훅의 native 호출(done이 호스트 기록으로 시간·토큰 보강), done이 쓰는 역할 PM 행이 들어간다. 호출 로그는 프로젝트 사건 로그의 `role`, `to`, `requestId` 및 소통 원장을 채우지 않는 별도 자료로 수집한다. 이 필드는 역할 시작·질문·답과 실제 인계가 있을 때 그 사건에 사용한다. 팀 채택은 기존 `hasTeamContract`로 판정한다. `pace project stats`는 팀 채택 여부와 관계없이 호출을 이름·실행기별 별도 절(`--json`의 `agentCalls`)로 보여 준다. 이 절은 기록된 시도 수, 시간과 토큰의 알려진 합 및 미확인 건수를 보고한다. 입력·출력·호스트 총 토큰을 서로 더하지 않는다. Codex p의 `tokens used`는 호출 원장의 총량이다. 검토 원장에는 동일 값이 기존 `usage.output_tokens` 호환 슬롯에 남으며 호출 집계의 출력 토큰은 미확인으로 둔다. 호출 수치와 검토 원장 및 기존 구간 토큰은 합산하지 않는다. 호출 기록만 있을 때는 팀 `METRICS.md` 절과 팀 회고·마감 요구를 만들지 않는다. 팀 지표가 만들어지는 프로젝트에서는 구간 안의 `completed`이고 `definition`(적재한 정의 지문)이 있는 호출 행의 구성원을 참여로 센다. 지문 없는 옛 라벨 행·실패·중단 행은 참여 근거가 아니다. 조회(`pace project stats`)는 호출 절과 같은 원장 범위 — 소유 worktree와 main 원장을 같은 ID 한 번으로 합친 것 — 를 읽는다. 마감과 `stats --write`의 지표는 결산 체크아웃의 원장만 읽으므로, main에서 부른 호출이 그 원장에 없으면 마감 지표의 참여로 잡히지 않는다. 원장을 읽을 수 없으면 경고를 남기고 원장에서 얻는 참여만 세지 않는다. 허브가 main에서 부른 native 서브에이전트 호출은 호출 원장 밖이라 사용·미사용 근거로 쓰지 않는다. 실제 역할·질문·요청 사건이나 소통 원장이 있는 미채택 프로젝트의 기존 팀 요약은 계속 제공한다. 호출 형식과 수집기는 BL261125_01 BR03에서 이 경계를 적용한다.
 
 ## 측정 입력
 
diff --git a/docs/WORK-PROCESS.md b/docs/WORK-PROCESS.md
index bb1aed2..068f11e 100644
--- a/docs/WORK-PROCESS.md
+++ b/docs/WORK-PROCESS.md
@@ -29,7 +29,7 @@
 
 ### 에이전트 호출 원장
 
-프로젝트의 호출 시도는 `projects/P###_…/calls/log.jsonl`에, 백로그 단계 호출은 `backlogs/BL…/calls/log.jsonl`에 남긴다. 다섯 측정 항목을 시도당 한 JSON 행에 직접 쓴다. 기존 루트 `log.jsonl`은 사건 기록이다. 새 행이 루트에 들어가면 구판 판독 단계에서 팀 측정이 거부되거나 대표 태스크 범위가 달라질 수 있으므로 호출 원장은 별도 경로를 사용한다. 일반 stats 조회는 동일 프로젝트의 활성 worktree와 main 원장을 함께 읽고 같은 시도 ID를 한 번만 센다. 마감·파일로 쓰는 지표는 해당 결산 체크아웃에 보존된 원장을 기준으로 한다.
+프로젝트의 호출 시도는 `projects/P###_…/calls/log.jsonl`에, 백로그 단계 호출은 `backlogs/BL…/calls/log.jsonl`에 남긴다. 다섯 측정 항목을 시도당 한 JSON 행에 직접 쓴다. 역할로 시작한 worktree PM은 따로 불리지 않으므로 `pace project done`이 성공할 때 그 태스크의 PM 행 하나(`route: "manual"`, 시간은 태스크 시작→첫 done, 토큰은 stats의 그 태스크 작업자 값)를 쓴다. 같은 worktree의 하위 에이전트 토큰도 그 값에 들어 있어 구현자 행과 겹친다. 기존 루트 `log.jsonl`은 사건 기록이다. 새 행이 루트에 들어가면 구판 판독 단계에서 팀 측정이 거부되거나 대표 태스크 범위가 달라질 수 있으므로 호출 원장은 별도 경로를 사용한다. 일반 stats 조회는 동일 프로젝트의 활성 worktree와 main 원장을 함께 읽고 같은 시도 ID를 한 번만 센다. 마감·파일로 쓰는 지표는 해당 결산 체크아웃에 보존된 원장을 기준으로 한다.
 
 `pace project log P### [T##] --type agent_call --call-file <JSON> [--json]`은 입력 JSON 한 개를 쓴다. 백로그는 P번호 대신 BL번호를 쓰고 태스크 인자는 생략한다. 백로그 호출은 그 검토 대상이 있는 체크아웃에서 조회하고 기록한다. 입력은 단일 링크 일반 파일이어야 한다. 예시의 두 null 표시처럼 없는 값도 키를 남긴다.
 
diff --git a/src/agent/call-hook.ts b/src/agent/call-hook.ts
index c2c2129..3f1e86c 100644
--- a/src/agent/call-hook.ts
+++ b/src/agent/call-hook.ts
@@ -1,9 +1,8 @@
-import { createHash } from "node:crypto";
 import { closeSync, lstatSync, mkdirSync, openSync, writeFileSync } from "node:fs";
 import { dirname, isAbsolute } from "node:path";
 import { parseArgs } from "node:util";
 import { parseFrontmatter } from "../core/frontmatter.ts";
-import { AgentCallError, callIdentifier, recordAgentCall, unknownCallValue, type AgentCall, type CallTarget, type CallValue } from "../project/agent-calls.ts";
+import { AgentCallError, callIdentifier, nativeCallId, recordAgentCall, unknownCallValue, type AgentCall, type CallTarget, type CallValue } from "../project/agent-calls.ts";
 import { regularBytes, strictJson, utf8 } from "../project/handoff-files.ts";
 import { normalizeLines, validTeamName, type TeamMember } from "../team/model.ts";
 import { commonGitDirectory } from "../team/resource-lock.ts";
@@ -14,13 +13,6 @@ import { automaticCallTarget } from "./call-context.ts";
 type JsonObject = Record<string, unknown>;
 const object = (value: unknown): JsonObject | undefined =>
   value !== null && typeof value === "object" && !Array.isArray(value) ? value as JsonObject : undefined;
-const validHostId = (value: unknown): value is string => typeof value === "string" && /^[A-Za-z0-9_/-]{1,128}$/.test(value);
-
-function nativeCallId(host: "claude" | "codex", session: unknown, agent: unknown, prompt: unknown): string | null {
-  if (!validHostId(session) || !validHostId(agent) || (prompt !== undefined && !validHostId(prompt))) return null;
-  // A resumed child can retain its agent ID in a later turn.
-  return createHash("sha256").update(`pace-native-agent-call/v1\0${host}\0${session}\0${agent}\0${prompt ?? ""}`).digest("hex");
-}
 const textValue = (value: unknown, source: "host" | "requested"): CallValue<string> =>
   callIdentifier(value) ? { value, source } : unknownCallValue;
 const hostAmount = (value: unknown): CallValue<number> =>
diff --git a/src/project/agent-calls.ts b/src/project/agent-calls.ts
index 00884e2..a92cad3 100644
--- a/src/project/agent-calls.ts
+++ b/src/project/agent-calls.ts
@@ -1,3 +1,4 @@
+import { createHash } from "node:crypto";
 import { closeSync, fstatSync, lstatSync, mkdirSync, openSync, unlinkSync, writeFileSync } from "node:fs";
 import { dirname, join, resolve } from "node:path";
 import { writeFileAtomic } from "../core/fsutil.ts";
@@ -59,6 +60,13 @@ function oneOf<T extends string>(value: unknown, choices: readonly T[]): value i
 }
 const natural = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
 export const callIdentifier = (value: unknown): value is string => typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9_.:/-]{0,127}$/.test(value) && !hasSecret(value);
+const validHostId = (value: unknown): value is string => typeof value === "string" && /^[A-Za-z0-9_/-]{1,128}$/.test(value);
+/** Native child call ID from host session, child agent and parent prompt IDs (hook, call-id and transcript fill share it). */
+export function nativeCallId(host: "claude" | "codex", session: unknown, agent: unknown, prompt: unknown): string | null {
+  if (!validHostId(session) || !validHostId(agent) || (prompt !== undefined && !validHostId(prompt))) return null;
+  // A resumed child can retain its agent ID in a later turn.
+  return createHash("sha256").update(`pace-native-agent-call/v1\0${host}\0${session}\0${agent}\0${prompt ?? ""}`).digest("hex");
+}
 const requestedSources = ["requested", "pm"] as const;
 const actualSources = ["pm", "tool", "host"] as const;
 
@@ -103,9 +111,11 @@ function equalOrMissing<T>(before: T | null, after: T | null): T | null {
   if (before !== null && after !== null && before !== after) throw new AgentCallError("같은 호출 ID에 상충하는 값 또는 참조");
   return before ?? after;
 }
-function mergeValue<T>(before: CallValue<T>, after: CallValue<T>): CallValue<T> {
+function mergeValue<T>(before: CallValue<T>, after: CallValue<T>, hostWins = false): CallValue<T> {
   if (before.value === null) return after;
   if (after.value === null) return before;
+  // A native row's time/usage filled from the host transcript is replaced by what the host hook itself reports later.
+  if (hostWins && before.source === "tool" && after.source === "host") return after;
   equalOrMissing(before.value, after.value);
   return sources.indexOf(before.source) >= sources.indexOf(after.source) ? before : after;
 }
@@ -116,6 +126,7 @@ function enrich(before: AgentCall, after: AgentCall): AgentCall {
   if (before.agent !== after.agent || before.route !== after.route || before.task !== after.task || before.at !== after.at) {
     throw new AgentCallError("같은 호출 ID의 구성원·경로·태스크·시작 시각이 다르다");
   }
+  const native = before.route === "native";
   const status = equalOrMissing(before.status === "unknown" ? null : before.status, after.status === "unknown" ? null : after.status) ?? "unknown";
   const claim = equalOrMissing(before.review_claim ?? null, after.review_claim ?? null);
   const definition = equalOrMissing(before.definition ?? null, after.definition ?? null);
@@ -123,8 +134,8 @@ function enrich(before: AgentCall, after: AgentCall): AgentCall {
     ...before, engine: equalOrMissing(before.engine, after.engine), status,
     reason: equalOrMissing(before.reason, after.reason), replacement_reason: equalOrMissing(before.replacement_reason, after.replacement_reason),
     model: mergeConfig(before.model, after.model), effort: mergeConfig(before.effort, after.effort),
-    duration_ms: mergeValue(before.duration_ms, after.duration_ms), ref: equalOrMissing(before.ref, after.ref),
-    tokens: { input: mergeValue(before.tokens.input, after.tokens.input), output: mergeValue(before.tokens.output, after.tokens.output), total: mergeValue(before.tokens.total, after.tokens.total) },
+    duration_ms: mergeValue(before.duration_ms, after.duration_ms, native), ref: equalOrMissing(before.ref, after.ref),
+    tokens: { input: mergeValue(before.tokens.input, after.tokens.input, native), output: mergeValue(before.tokens.output, after.tokens.output, native), total: mergeValue(before.tokens.total, after.tokens.total, native) },
     ...(claim ? { review_claim: claim } : {}),
     ...(definition ? { definition } : {}),
   });
diff --git a/src/project/harness.ts b/src/project/harness.ts
index 9d751e3..fc78a18 100644
--- a/src/project/harness.ts
+++ b/src/project/harness.ts
@@ -25,6 +25,7 @@ import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "nod
 import { fillTemplate, folderName, today, writeFileAtomic } from "../core/fsutil.ts";
 import { assertSafeGitPath, templatesDir } from "../core/paths.ts";
 import { projectMemoryDir, rebuildMemoryIndex } from "../memory/memory.ts";
+import { recordDoneCalls } from "./team-calls.ts";
 import { brainDir, brainUpdateCandidates, lintBrain, rebuildBrainIndex, searchBrain } from "./brain.ts";
 
 /**
@@ -2434,7 +2435,12 @@ export function checkTask(repo: Repo, id: string, taskId: string): Report {
 }
 export function doneTask(repo: Repo, id: string, taskId: string): Report {
   const result = observed(repo, id, "done", taskId, () => doneTaskRaw(repo, id, taskId));
-  if (result.ok) refreshDashboard(repo.root);
+  if (result.ok) {
+    // After the done event exists, so the lead row and `stats` share the same first-done time.
+    try { recordDoneCalls(repo, findProject(repo, id), taskId.toUpperCase()); }
+    catch { process.stderr.write("pace: 경고: 호출 행 기록 실패 (done은 계속)\n"); }
+    refreshDashboard(repo.root);
+  }
   return result;
 }
 export function finishProject(repo: Repo, id: string): Report {
diff --git a/src/project/team-calls.ts b/src/project/team-calls.ts
new file mode 100644
index 0000000..e521ec5
--- /dev/null
+++ b/src/project/team-calls.ts
@@ -0,0 +1,88 @@
+import { createHash } from "node:crypto";
+import { homedir } from "node:os";
+import { agentNames, type AgentName } from "../agent/contract.ts";
+import { callIdentifier, readAgentCalls, recordAgentCall, unknownCallValue, type AgentCall, type CallValue } from "./agent-calls.ts";
+import { readEvents } from "./event-log.ts";
+import type { ProjectRef, Repo } from "./harness.ts";
+import { metricDir } from "./metrics.ts";
+import { claudeSubagentSegments, collectProjectStats, homeRoots, type SubagentSegment, type TokenTool } from "./tokens.ts";
+
+export interface HostOptions { home?: string; env?: NodeJS.ProcessEnv; }
+const engineTool: Record<AgentName, TokenTool> = { claude: "Claude Code", codex: "Codex" };
+const tool = <T>(value: T | null): CallValue<T> => value === null ? unknownCallValue : { value, source: "tool" };
+
+/**
+ * The worktree PM works as the started session itself, so no hook or `pace agent` call records it.
+ * After a successful done, one row per task and role carries the same task time and worker tokens as `pace project stats`.
+ */
+export function recordLeadCall(repo: Repo, ref: ProjectRef, task: string, options: HostOptions = {}): AgentCall | null {
+  const events = readEvents(metricDir(repo, ref)).filter((event) => event.p === ref.id);
+  const firstDone = events.find((event) => event.type === "gate" && event.t === task && event.ok === true && event.data?.done === 1)?.ts;
+  if (!firstDone) return null;
+  const start = events.filter((event) => event.type === "start" && event.ok === true && event.role?.name && Date.parse(event.ts) <= Date.parse(firstDone)).at(-1);
+  if (!start?.role) return null;
+  const directory = `projects/${ref.dir}`;
+  const id = createHash("sha256").update(`pace-lead-call/v1\0${ref.id}\0${task}\0${start.role.name}`).digest("hex");
+  const target = { root: repo.root, directory, task };
+  // The first write fixes the row; later stats can differ (late transcripts) and must not conflict with it.
+  if (readAgentCalls(target)?.some((row) => row.id === id)) return null;
+  const stats = collectProjectStats(repo, ref, { home: options.home ?? homedir(), env: options.env ?? process.env });
+  const index = stats.tasks.findIndex((entry) => entry.id === task);
+  const times = stats.tasks[index];
+  const engine = /^start: (\S+)/.exec(start.msg)?.[1];
+  const known: AgentName | null = agentNames.includes(engine as AgentName) ? engine as AgentName : null;
+  const tokens = known && index >= 0 ? stats.taskTokens[index]!.tokens.find((entry) => entry.tool === engineTool[known]) : undefined;
+  const recorded = tokens?.status === "recorded" ? tokens.usage : null;
+  const started = times?.source === "events" && times.start ? times.start : null;
+  const requested = (value: unknown): CallValue<string> => callIdentifier(value) ? { value, source: "requested" } : unknownCallValue;
+  return recordAgentCall(target, {
+    version: 1, id, at: started ?? firstDone, task, agent: start.role.name, engine: known,
+    // Not a `pace agent` route and not a host child: the PM did the work in its own session.
+    route: "manual", status: "completed", reason: null, replacement_reason: null, ref: null,
+    model: { requested: requested(start.role.model), actual: unknownCallValue },
+    effort: { requested: requested(start.role.effort), actual: unknownCallValue },
+    duration_ms: tool(started ? Math.max(0, Date.parse(firstDone) - Date.parse(started)) : null),
+    tokens: { input: tool(recorded?.input ?? null), output: tool(recorded?.output ?? null), total: unknownCallValue },
+  });
+}
+
+/**
+ * Background Claude children never report completion to the hook. Fill their unknown time and usage from the host's
+ * closed subagent transcript segment with the same call ID. Status, attribution, start time and known values stay as
+ * recorded; a later host hook still wins over these values (see `enrich`).
+ */
+export function fillNativeCalls(repo: Repo, ref: ProjectRef, options: HostOptions = {}, write = true): { candidates: number; filled: AgentCall[]; failed: number } {
+  const directory = `projects/${ref.dir}`;
+  const open = (readAgentCalls({ root: repo.root, directory }) ?? []).filter((row) => row.route === "native" && row.engine === "claude" &&
+    (row.duration_ms.value === null || row.tokens.input.value === null || row.tokens.output.value === null));
+  if (!open.length) return { candidates: 0, filled: [], failed: 0 };
+  const segments = claudeSubagentSegments(homeRoots(options.home ?? homedir(), options.env ?? process.env, "claude", "CLAUDE_CONFIG_DIR"), [...new Set([repo.root, ref.worktree])]);
+  const filled: AgentCall[] = [];
+  let failed = 0;
+  for (const row of open) {
+    const segment: SubagentSegment | undefined = segments.get(row.id);
+    if (!segment?.closed) continue;
+    const keep = (before: CallValue<number>, value: number | null) => before.value === null ? tool(value) : before;
+    const next: AgentCall = {
+      ...row,
+      duration_ms: keep(row.duration_ms, segment.durationMs),
+      tokens: { ...row.tokens, input: keep(row.tokens.input, segment.input), output: keep(row.tokens.output, segment.output) },
+    };
+    if (JSON.stringify(next) === JSON.stringify(row)) continue;
+    if (!write) { filled.push(next); continue; }
+    // One row the ledger rejects must not keep the other rows unfilled on this or any later done.
+    try { filled.push(recordAgentCall({ root: repo.root, directory, task: row.task }, next, { nativeObservation: true })); }
+    catch { failed++; }
+  }
+  return { candidates: open.length, filled, failed };
+}
+
+/** Both writers run after done succeeded; a failure is a warning and never changes done's result. */
+export function recordDoneCalls(repo: Repo, ref: ProjectRef, task: string, options: HostOptions = {}): void {
+  try { recordLeadCall(repo, ref, task, options); }
+  catch { process.stderr.write("pace: 경고: 팀장 호출 행 기록 실패 (done은 계속, 다시 done하면 같은 ID로 쓴다)\n"); }
+  try {
+    const { failed } = fillNativeCalls(repo, ref, options);
+    if (failed) process.stderr.write(`pace: 경고: native 호출 행 ${failed}개 보강 실패 (done은 계속)\n`);
+  } catch { process.stderr.write("pace: 경고: native 호출 행 보강 실패 (done은 계속)\n"); }
+}
diff --git a/src/project/tokens.ts b/src/project/tokens.ts
index e45d83b..7183260 100644
--- a/src/project/tokens.ts
+++ b/src/project/tokens.ts
@@ -1,10 +1,11 @@
 import { StringDecoder } from "node:string_decoder";
 import type { InputTrace } from "../core/input-snapshot.ts";
-import { closeSync, existsSync, lstatSync, openSync, readFileSync, readSync, readdirSync, realpathSync } from "node:fs";
-import { join, resolve } from "node:path";
+import { closeSync, constants, existsSync, fstatSync, lstatSync, openSync, readFileSync, readSync, readdirSync, realpathSync } from "node:fs";
+import { join, resolve, sep } from "node:path";
 import { homedir } from "node:os";
 import type { ProjectRef, Repo } from "./harness.ts";
 import { collectStats, formatStats } from "./metrics.ts";
+import { nativeCallId } from "./agent-calls.ts";
 import type { ProjectStats, TimeStats } from "./metrics.ts";
 
 export interface TokenUsage {
@@ -36,11 +37,27 @@ function* files(dir: string, suffix: string, depth = 8): Generator<string> {
     } catch { /* Inaccessible or concurrently removed history. */ }
   }
 }
+/**
+ * Opens a host history file only when the opened handle is the same single-link regular file the path names:
+ * a link swapped in after the directory walk, or a hard link to another file, is not read.
+ */
+function openPlain(file: string): number | undefined {
+  let fd: number | undefined;
+  try {
+    const before = lstatSync(file);
+    fd = openSync(file, constants.O_RDONLY | constants.O_NONBLOCK | (constants.O_NOFOLLOW ?? 0));
+    const opened = fstatSync(fd);
+    if (before.isFile() && opened.isFile() && opened.nlink === 1 && opened.dev === before.dev && opened.ino === before.ino) return fd;
+  } catch { /* Missing or unreadable history. */ }
+  if (fd !== undefined) closeSync(fd);
+  return undefined;
+}
 /** Bounded line buffering; a malformed/oversized line cannot discard other sessions. */
 function* jsonLines(file: string): Generator<Record<string, any>> {
   let fd: number | undefined;
   try {
-    fd = openSync(file, "r");
+    fd = openPlain(file);
+    if (fd === undefined) return;
     const buffer = Buffer.alloc(64 * 1024); const decoder = new StringDecoder("utf8"); let pending = ""; let oversized = false;
     for (;;) {
       const size = readSync(fd, buffer); if (!size) break;
@@ -59,7 +76,7 @@ function* jsonLines(file: string): Generator<Record<string, any>> {
   } catch { /* Missing/unreadable history is not a harness failure. */ }
   finally { if (fd !== undefined) closeSync(fd); }
 }
-function homeRoots(home: string, env: NodeJS.ProcessEnv, prefix: string, setting: string): string[] {
+export function homeRoots(home: string, env: NodeJS.ProcessEnv, prefix: string, setting: string): string[] {
   const roots = children(home).filter((path) => new RegExp(`[/\\\\]\\.${prefix}(?:$|[_-])`).test(path));
   if (env[setting]) roots.push(env[setting]!);
   return [...new Set(roots.filter(plain).map(normalPath))];
@@ -89,6 +106,92 @@ function claudeSamples(roots: string[], cwd: string): Sample[] {
   }
   return [...messages.values()];
 }
+export interface SubagentSegment { durationMs: number | null; input: number | null; output: number | null; finished: boolean; closed: boolean; }
+/** Whole-file read through the same identity check as the line reader. */
+function plainText(file: string): string | null {
+  const fd = openPlain(file);
+  if (fd === undefined) return null;
+  try { return readFileSync(fd, "utf8"); } catch { return null; } finally { closeSync(fd); }
+}
+function finishedMeta(file: string): boolean {
+  const fd = openPlain(file);
+  if (fd === undefined) return false;
+  try {
+    if (fstatSync(fd).size > 64 * 1024) return false;
+    return object(JSON.parse(readFileSync(fd, "utf8"))).finished === true;
+  } catch { return false; }
+  finally { closeSync(fd); }
+}
+/** Token fields stay unknown unless the host wrote a valid count; a missing field is not zero. */
+const known = (n: unknown): number | null => typeof n === "number" && Number.isSafeInteger(n) && n >= 0 ? n : null;
+// Streaming repeats one message; it is known when any repeat carried the field.
+const larger = (a: number | null, b: number | null | undefined): number | null => b === undefined || b === null ? a : a === null ? b : Math.max(a, b);
+const total = (values: (number | null)[]): number | null => {
+  if (values.some((v) => v === null)) return null;
+  const sum = (values as number[]).reduce((a, v) => a + v, 0);
+  return Number.isSafeInteger(sum) ? sum : null;
+};
+/**
+ * Claude subagent transcripts (`projects/<cwd>/<session>/subagents/agent-<id>.jsonl`) split into the parent-prompt
+ * segments the host hook keys native call IDs by. Only timing and usage numbers leave this function; links are skipped.
+ */
+export function claudeSubagentSegments(roots: string[], cwds: string[]): Map<string, SubagentSegment> {
+  const names = new Set(cwds.map((cwd) => cwd.replace(/[^a-zA-Z0-9]/g, "-")));
+  // The folder name is lossy ('app.wt' and 'app-wt' share one); each line's own cwd decides which worktree it belongs to.
+  const places = cwds.map(normalPath);
+  const inside = (cwd: unknown) => typeof cwd === "string" && places.some((place) => { const path = normalPath(cwd); return path === place || path.startsWith(place + sep); });
+  const segments = new Map<string, SubagentSegment & { file: string; broken: boolean; usage: Map<string, { input: number | null; output: number | null }> }>();
+  for (const root of roots) for (const project of children(join(root, "projects"))) {
+    if (!names.has(project.split(/[\/\\]/).at(-1)!)) continue;
+    for (const session of children(project)) {
+      try { if (!lstatSync(session).isDirectory()) continue; } catch { continue; }
+      for (const file of children(join(session, "subagents"))) {
+        if (!/[\/\\]agent-[A-Za-z0-9_-]{1,128}\.jsonl$/.test(file)) continue;
+        try { if (!lstatSync(file).isFile()) continue; } catch { continue; }
+        const finished = finishedMeta(file.replace(/\.jsonl$/, ".meta.json"));
+        let prompt: string | undefined; let row = 0;
+        let run: { id: string; first: number; last: number } | undefined;
+        const flush = () => {
+          const segment = run && segments.get(run.id);
+          if (!segment || segment.file !== file || !Number.isFinite(run!.first)) return;
+          // Out-of-order timestamps give no trustworthy length; the row keeps its unknown time.
+          if (run!.last < run!.first) segment.broken = true;
+          else segment.durationMs = (segment.durationMs ?? 0) + run!.last - run!.first;
+        };
+        for (const entry of jsonLines(file)) {
+          row++;
+          if (entry.cwd !== undefined && !inside(entry.cwd)) continue;
+          if (typeof entry.promptId === "string") prompt = entry.promptId;
+          const id = nativeCallId("claude", entry.sessionId, entry.agentId, prompt);
+          if (!id) continue;
+          const ts = Date.parse(entry.timestamp);
+          if (run?.id !== id) {
+            flush();
+            run = { id, first: NaN, last: NaN };
+            if (!segments.has(id)) segments.set(id, { durationMs: null, input: null, output: null, finished, closed: true, file, broken: false, usage: new Map() });
+          }
+          // A copy of the same transcript under another config root is counted once.
+          if (segments.get(id)!.file !== file) continue;
+          if (Number.isFinite(ts)) { if (!Number.isFinite(run.first)) run.first = ts; run.last = ts; }
+          const message = object(entry.message); const usage = object(message.usage);
+          if (entry.type !== "assistant" || !Object.keys(usage).length) continue;
+          // Streaming repeats one message ID with growing usage; keep the largest value once.
+          const key = typeof message.id === "string" ? message.id : `${file}:${row}`;
+          const usages = segments.get(id)!.usage; const previous = usages.get(key);
+          usages.set(key, { input: larger(known(usage.input_tokens), previous?.input), output: larger(known(usage.output_tokens), previous?.output) });
+        }
+        flush();
+        // The last segment of a running child can still grow; earlier segments ended when the next prompt arrived.
+        if (run && !finished && segments.get(run.id)!.file === file) segments.get(run.id)!.closed = false;
+      }
+    }
+  }
+  return new Map([...segments].map(([id, { usage, file: _file, broken, ...segment }]) => {
+    const values = [...usage.values()];
+    const durationMs = broken || (segment.durationMs !== null && !Number.isSafeInteger(segment.durationMs)) ? null : segment.durationMs;
+    return [id, values.length ? { ...segment, durationMs, input: total(values.map((v) => v.input)), output: total(values.map((v) => v.output)) } : { ...segment, durationMs }];
+  }));
+}
 function codexSessions(roots: string[], cwd: string): CodexSession[] {
   const sessions = new Map<string, Map<number, TokenUsage>>();
   for (const root of roots) for (const file of files(join(root, "sessions"), ".jsonl")) {
@@ -121,10 +224,12 @@ function geminiSamples(roots: string[], cwd: string): Sample[] {
     try {
       if (!plain(project) || !lstatSync(project).isDirectory()) continue;
       const rootFile = join(project, ".project_root");
-      if (!plain(rootFile) || !lstatSync(rootFile).isFile() || !matches(readFileSync(rootFile, "utf8").trim(), cwd)) continue;
+      if (!matches(plainText(rootFile)?.trim(), cwd)) continue;
       for (const file of files(join(project, "chats"), ".json")) {
         try {
-          const data = object(JSON.parse(readFileSync(file, "utf8")));
+          const text = plainText(file);
+          if (text === null) continue;
+          const data = object(JSON.parse(text));
           const session = typeof data.sessionId === "string" ? data.sessionId : file;
           for (const [i, value] of (Array.isArray(data.messages) ? data.messages : []).entries()) {
             const message = object(value); const usage = object(message.tokens); const ts = Date.parse(message.timestamp);
diff --git a/test/project-harness.test.ts b/test/project-harness.test.ts
index 0f23eb5..c5550f6 100644
--- a/test/project-harness.test.ts
+++ b/test/project-harness.test.ts
@@ -3,7 +3,7 @@ import { renderDashboardEntry } from '../src/project/dashboard-layout.ts';
 import { test } from "node:test";
 import assert from "node:assert/strict";
 import { spawnSync } from "node:child_process";
-import { chmodSync, cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
+import { chmodSync, cpSync, existsSync, linkSync, lstatSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
 import { basename, delimiter, dirname, join, resolve, sep } from "node:path";
 import { pathToFileURL } from "node:url";
 import { packageRoot, templatesDir } from "../src/core/paths.ts";
@@ -3147,3 +3147,180 @@ test('P017 T01 S-3: check와 done은 구현 후 reviewer 줄 형식 문제를 
   const done = runCli(home, wt, 'done', 'P001', 'T01');
   assert.equal(done.status, 0, done.stdout + done.stderr);
 });
+
+// T03 (P019): the worktree PM's own row at done and native rows filled from host subagent transcripts.
+async function teamCallFixture(role = true, engine = "claude") {
+  const { recordMetric } = await import("../src/project/metrics.ts");
+  const home = tempDir(); const root = tempDir(); const dir = join(root, "projects", "P001_261024_test");
+  mkdirSync(dir, { recursive: true });
+  writeFileSync(join(dir, "PROJECT.md"), "# P001\n- 상태: 진행\n| T01 | one | — | 완료 | |\n");
+  const at = (n: number) => new Date(Date.UTC(2026, 0, 1, 0, 0, n)).toISOString();
+  const repo = { root, mainRoot: root, base: "main", branch: "project/P001", inWorktree: true };
+  const ref = { id: "P001", dir: "P001_261024_test", name: "test", branch: repo.branch, worktree: root };
+  const roleRecord = { name: "pace-project-lead", source: "project" as const, definition: ".pace/team/agents/pace-project-lead.md", hash: "a".repeat(64), method: "prompt" as const, model: "claude-opus-5-5", effort: "high", settingsStatus: "arguments" as const, toolsPermissionApplied: false as const, runtimeObserved: false as const };
+  recordMetric(dir, { ts: at(0), project: "P001", cmd: "start", ok: true, msg: `start: ${engine} · launch launched`, ...(role ? { role: roleRecord } : {}) });
+  recordMetric(dir, { ts: at(10), project: "P001", cmd: "task", task: "T01", ok: true });
+  const done = (n: number) => recordMetric(dir, { ts: at(n), project: "P001", cmd: "done", task: "T01", ok: true });
+  const claude = join(home, ".claude_work", "projects", root.replace(/[^a-zA-Z0-9]/g, "-"));
+  return { home, root, dir, repo, ref, at, done, claude, calls: join(dir, "calls", "log.jsonl") };
+}
+const jsonLines = (rows: unknown[]) => rows.map((row) => JSON.stringify(row)).join("\n") + "\n";
+
+test("done 호출 행: 역할로 시작한 프로젝트는 팀장 행 하나를 stats와 같은 시간·토큰으로 남기고 재실행해도 그대로다", async () => {
+  const { recordLeadCall } = await import("../src/project/team-calls.ts");
+  const { collectProjectStats } = await import("../src/project/tokens.ts");
+  const f = await teamCallFixture();
+  const usage = (id: string, n: number, input: number, output: number) => ({ cwd: f.root, timestamp: f.at(n), message: { id, usage: { input_tokens: input, output_tokens: output } } });
+  mkdirSync(f.claude, { recursive: true });
+  writeFileSync(join(f.claude, "main.jsonl"), jsonLines([usage("m1", 15, 3, 40), usage("m2", 25, 5, 60), usage("late", 35, 100, 100)]));
+  f.done(30);
+  const row = recordLeadCall(f.repo, f.ref, "T01", { home: f.home, env: {} })!;
+  const stats = collectProjectStats(f.repo, f.ref, { home: f.home, env: {} });
+  const claude = stats.taskTokens[0]!.tokens.find((t) => t.tool === "Claude Code")!;
+  assert.equal(claude.status, "recorded");
+  assert.deepEqual([row.agent, row.task, row.engine, row.route, row.status, row.at], ["pace-project-lead", "T01", "claude", "manual", "completed", f.at(10)]);
+  assert.deepEqual(row.duration_ms, { value: 20_000, source: "tool" });
+  assert.deepEqual([row.tokens.input.value, row.tokens.output.value, row.tokens.total.value], [claude.usage.input, claude.usage.output, null]);
+  assert.deepEqual([row.tokens.input.value, row.tokens.output.value], [8, 100]);
+  assert.equal(row.model.requested.value, "claude-opus-5-5");
+  assert.equal(row.definition, undefined, "정의 지문은 정의를 적재한 명령(start)만 적는다 — 팀장 참여는 역할 start 기록으로 센다");
+  const first = readFileSync(f.calls, "utf8");
+  f.done(40);
+  assert.equal(recordLeadCall(f.repo, f.ref, "T01", { home: f.home, env: {} }), null);
+  assert.equal(readFileSync(f.calls, "utf8"), first, "재실행은 같은 한 행을 그대로 둔다");
+  assert.equal(first.trim().split("\n").length, 1);
+});
+
+test("done 호출 행: 토큰 샘플이 없으면 미확인, 역할 시작이 없으면 행을 쓰지 않고, 실패는 경고뿐이다", async () => {
+  const { recordLeadCall, recordDoneCalls } = await import("../src/project/team-calls.ts");
+  const bare = await teamCallFixture();
+  bare.done(30);
+  const row = recordLeadCall(bare.repo, bare.ref, "T01", { home: bare.home, env: {} })!;
+  assert.deepEqual([row.duration_ms.value, row.tokens.input, row.tokens.output], [20_000, { value: null, source: "unknown" }, { value: null, source: "unknown" }]);
+  const codex = await teamCallFixture(true, "resume");
+  codex.done(30);
+  assert.equal(recordLeadCall(codex.repo, codex.ref, "T01", { home: codex.home, env: {} })!.engine, null);
+  const none = await teamCallFixture(false);
+  none.done(30);
+  assert.equal(recordLeadCall(none.repo, none.ref, "T01", { home: none.home, env: {} }), null);
+  assert.equal(existsSync(none.calls), false);
+  const broken = await teamCallFixture();
+  broken.done(30);
+  mkdirSync(dirname(broken.calls), { recursive: true });
+  writeFileSync(broken.calls, "{broken\n");
+  const write = process.stderr.write;
+  const warnings: string[] = [];
+  process.stderr.write = ((chunk: string) => { warnings.push(String(chunk)); return true; }) as typeof process.stderr.write;
+  try { recordDoneCalls(broken.repo, broken.ref, "T01", { home: broken.home, env: {} }); }
+  finally { process.stderr.write = write; }
+  assert.match(warnings.join(""), /경고: 팀장 호출 행 기록 실패/);
+  assert.equal(readFileSync(broken.calls, "utf8"), "{broken\n");
+});
+
+test("done 호출 행: native 행의 빈 시간·토큰을 같은 ID의 끝난 하위 에이전트 구간으로 채우고 나머지는 그대로 둔다", async () => {
+  const { fillNativeCalls } = await import("../src/project/team-calls.ts");
+  const { nativeCallId } = await import("../src/project/agent-calls.ts");
+  const f = await teamCallFixture(false);
+  const unknown = { value: null, source: "unknown" };
+  const native = (agent: string, prompt: string, n: number, extra: Record<string, unknown> = {}) => ({
+    version: 1, id: nativeCallId("claude", "s1", agent, prompt), at: f.at(n), task: null, agent: "pace-implementer", engine: "claude", route: "native",
+    status: "unknown", reason: null, replacement_reason: null, ref: null, model: { requested: unknown, actual: unknown }, effort: { requested: unknown, actual: unknown },
+    duration_ms: unknown, tokens: { input: unknown, output: unknown, total: unknown }, ...extra });
+  const rows = [native("a1", "p1", 10), native("a1", "p2", 20), native("a9", "p1", 10), native("a2", "p1", 10),
+    native("a3", "p1", 10, { duration_ms: { value: 7, source: "host" } })];
+  mkdirSync(dirname(f.calls), { recursive: true });
+  writeFileSync(f.calls, jsonLines(rows));
+  const sub = join(f.claude, "s1", "subagents");
+  mkdirSync(sub, { recursive: true });
+  const line = (agent: string, n: number, extra: Record<string, unknown>) => ({ sessionId: "s1", agentId: agent, cwd: f.root, timestamp: f.at(n), ...extra });
+  const said = (agent: string, n: number, id: string, input: number, output: number) => line(agent, n, { type: "assistant", message: { id, content: "SECRET_TRANSCRIPT_TEXT", usage: { input_tokens: input, output_tokens: output } } });
+  writeFileSync(join(sub, "agent-a1.jsonl"), jsonLines([
+    line("a1", 10, { type: "user", promptId: "p1", message: { content: "SECRET_TRANSCRIPT_TEXT" } }),
+    said("a1", 12, "m1", 2, 10), said("a1", 12, "m1", 2, 30), said("a1", 15, "m2", 1, 5),
+    line("a1", 20, { type: "user", promptId: "p2" }), said("a1", 26, "m3", 4, 9)]));
+  writeFileSync(join(sub, "agent-a1.meta.json"), JSON.stringify({ agentType: "pace-implementer", finished: true }));
+  // A running child: its only (last) segment can still grow, so it is not filled.
+  writeFileSync(join(sub, "agent-a2.jsonl"), jsonLines([line("a2", 10, { type: "user", promptId: "p1" }), said("a2", 14, "n1", 1, 1)]));
+  writeFileSync(join(sub, "agent-a2.meta.json"), JSON.stringify({ finished: false }));
+  writeFileSync(join(sub, "agent-a3.jsonl"), jsonLines([line("a3", 10, { type: "user", promptId: "p1" }), said("a3", 13, "k1", 1, 2)]));
+  writeFileSync(join(sub, "agent-a3.meta.json"), JSON.stringify({ finished: true }));
+  // Links are never followed out of the config root, even when the target holds a matching transcript.
+  const outside = join(tempDir(), "agent-a9.jsonl");
+  writeFileSync(outside, jsonLines([line("a9", 10, { type: "user", promptId: "p1" }), said("a9", 19, "x1", 1, 1)]));
+  symlinkSync(outside, join(sub, "agent-a9.jsonl"));
+  const linkedSession = tempDir();
+  mkdirSync(join(linkedSession, "subagents"));
+  writeFileSync(join(linkedSession, "subagents", "agent-a9.jsonl"), readFileSync(outside));
+  writeFileSync(join(linkedSession, "subagents", "agent-a9.meta.json"), JSON.stringify({ finished: true }));
+  symlinkSync(linkedSession, join(f.claude, "s9"));
+  const result = fillNativeCalls(f.repo, f.ref, { home: f.home, env: {} });
+  assert.deepEqual([result.candidates, result.filled.length], [5, 3]);
+  const after = readFileSync(f.calls, "utf8").trim().split("\n").map((l) => JSON.parse(l));
+  const byId = new Map(after.map((row) => [row.id, row]));
+  const p1 = byId.get(rows[0]!.id)!;
+  assert.deepEqual([p1.status, p1.duration_ms, p1.tokens.input, p1.tokens.output, p1.tokens.total, p1.at, p1.task],
+    ["unknown", { value: 5000, source: "tool" }, { value: 3, source: "tool" }, { value: 35, source: "tool" }, unknown, f.at(10), null], "상태는 훅만 정한다");
+  const p2 = byId.get(rows[1]!.id)!;
+  assert.deepEqual([p2.duration_ms.value, p2.tokens.input.value, p2.tokens.output.value], [6000, 4, 9]);
+  assert.deepEqual(byId.get(rows[2]!.id), rows[2], "기록을 찾지 못한 행은 그대로");
+  assert.deepEqual(byId.get(rows[3]!.id), rows[3], "끝나지 않은 마지막 구간은 채우지 않는다");
+  const p3 = byId.get(rows[4]!.id)!;
+  assert.deepEqual([p3.duration_ms, p3.tokens.output.value, p3.status], [{ value: 7, source: "host" }, 2, "unknown"], "이미 아는 값은 보존한다");
+  assert.doesNotMatch(readFileSync(f.calls, "utf8"), /SECRET_TRANSCRIPT_TEXT|"(?:s1|a1|p1)"/);
+  const again = readFileSync(f.calls, "utf8");
+  assert.deepEqual(fillNativeCalls(f.repo, f.ref, { home: f.home, env: {} }).filled.length, 0);
+  assert.equal(readFileSync(f.calls, "utf8"), again);
+});
+
+test("done 호출 행: 다른 worktree 줄·하드 링크·빠진 토큰·역전된 시각은 값을 만들지 않고, 뒤늦은 훅 값이 보강 값을 이긴다", async () => {
+  const { fillNativeCalls } = await import("../src/project/team-calls.ts");
+  const { nativeCallId, recordAgentCall } = await import("../src/project/agent-calls.ts");
+  const f = await teamCallFixture(false);
+  const unknown = { value: null, source: "unknown" };
+  const native = (agent: string) => ({
+    version: 1, id: nativeCallId("claude", "s1", agent, "p1"), at: f.at(10), task: null, agent: "pace-implementer", engine: "claude", route: "native",
+    status: "unknown", reason: null, replacement_reason: null, ref: null, model: { requested: unknown, actual: unknown }, effort: { requested: unknown, actual: unknown },
+    duration_ms: unknown, tokens: { input: unknown, output: unknown, total: unknown } });
+  const rows = ["b1", "b2", "b3", "b4", "b5"].map(native);
+  mkdirSync(dirname(f.calls), { recursive: true });
+  writeFileSync(f.calls, jsonLines(rows));
+  const sub = join(f.claude, "s1", "subagents");
+  mkdirSync(sub, { recursive: true });
+  const child = (agent: string, lines: Record<string, unknown>[], cwd = f.root) => {
+    writeFileSync(join(sub, `agent-${agent}.jsonl`), jsonLines([{ type: "user", promptId: "p1", timestamp: f.at(10) }, ...lines]
+      .map((line) => ({ sessionId: "s1", agentId: agent, cwd, ...line }))));
+    writeFileSync(join(sub, `agent-${agent}.meta.json`), JSON.stringify({ finished: true }));
+  };
+  const said = (n: number, id: string, usage: Record<string, unknown>) => ({ type: "assistant", timestamp: f.at(n), message: { id, usage } });
+  // Another worktree whose path encodes to the same folder name ('app.wt' vs 'app-wt').
+  child("b1", [said(15, "m1", { input_tokens: 99, output_tokens: 31 })], f.root + "-wt");
+  // A hard link to a file elsewhere is not read.
+  const elsewhere = join(tempDir(), "agent.jsonl");
+  writeFileSync(elsewhere, jsonLines([{ sessionId: "s1", agentId: "b2", cwd: f.root, type: "user", promptId: "p1", timestamp: f.at(10) },
+    { sessionId: "s1", agentId: "b2", cwd: f.root, ...said(14, "h1", { input_tokens: 5, output_tokens: 5 }) }]));
+  linkSync(elsewhere, join(sub, "agent-b2.jsonl"));
+  writeFileSync(join(sub, "agent-b2.meta.json"), JSON.stringify({ finished: true }));
+  // A message without output_tokens leaves output unknown instead of zero; a partial streaming repeat keeps the known value.
+  child("b3", [said(12, "m3", { input_tokens: 2 }), said(13, "m4", { output_tokens: 4 }), said(14, "m4", { input_tokens: 1, output_tokens: 6 })]);
+  // Timestamps going backwards give no time; usage is still filled.
+  child("b4", [said(9, "m5", { input_tokens: 1, output_tokens: 2 })]);
+  child("b5", [said(16, "m6", { input_tokens: 3, output_tokens: 4 })]);
+  const result = fillNativeCalls(f.repo, f.ref, { home: f.home, env: {} });
+  assert.deepEqual([result.candidates, result.failed], [5, 0]);
+  const byId = () => new Map(readFileSync(f.calls, "utf8").trim().split("\n").map((l) => JSON.parse(l)).map((row) => [row.id, row]));
+  const after = byId();
+  assert.deepEqual(after.get(rows[0]!.id), rows[0], "다른 worktree의 줄은 이 원장에 귀속하지 않는다");
+  assert.deepEqual(after.get(rows[1]!.id), rows[1], "하드 링크 전사는 읽지 않는다");
+  const b3 = after.get(rows[2]!.id)!;
+  assert.deepEqual([b3.duration_ms.value, b3.tokens.input.value, b3.tokens.output], [4000, 3, unknown]);
+  const b4 = after.get(rows[3]!.id)!;
+  assert.deepEqual([b4.duration_ms, b4.tokens.input.value, b4.tokens.output.value], [unknown, 1, 2]);
+  assert.deepEqual([after.get(rows[4]!.id)!.duration_ms.value, after.get(rows[4]!.id)!.tokens.output.value], [6000, 4]);
+  // The host hook arriving after done reports its own numbers and status; they replace the transcript values.
+  const hook = { ...rows[4]!, at: f.at(30), status: "interrupted", reason: "cancelled", model: { requested: unknown, actual: { value: "claude-opus-5-5", source: "host" } },
+    duration_ms: { value: 6100, source: "host" }, tokens: { input: { value: 1, source: "host" }, output: { value: 3, source: "host" }, total: { value: 4, source: "host" } } };
+  recordAgentCall({ root: f.root, directory: "projects/P001_261024_test", task: null }, hook, { nativeObservation: true });
+  const merged = byId().get(rows[4]!.id)!;
+  assert.deepEqual([merged.status, merged.at, merged.duration_ms, merged.tokens.output, merged.tokens.total.value, merged.model.actual.value],
+    ["interrupted", f.at(10), { value: 6100, source: "host" }, { value: 3, source: "host" }, 4, "claude-opus-5-5"]);
+});
diff --git a/test/project-role.test.ts b/test/project-role.test.ts
index b0a9ddc..3306343 100644
--- a/test/project-role.test.ts
+++ b/test/project-role.test.ts
@@ -803,3 +803,17 @@ test("P018 T01 S-1: role discovery finishes before the project number is taken,
   assert.match(f.created.stdout, /projects\/P002_/);
   assert.match(readFileSync(join(f.root, readdirSync(join(f.root, "projects")).filter((n) => n.startsWith("P002_")).map((n) => `projects/${n}/PROJECT.md`)[0]!), "utf8"), /^- 작업자 역할: pm /m);
 });
+test("project role: done writes the worker role's own call row once, from the CLI", () => {
+  const f = fixture();
+  assert.equal(f.run("project", "start", "P001", "--role", "builder", "--agent", "codex", "--no-launch").status, 0);
+  const run = (...args: string[]) => runPace(args, { cwd: f.worktree, home: f.home, env: f.env, timeout: 30000 });
+  const task = run("project", "task", "P001", "work"); assert.equal(task.status, 0, task.stderr);
+  const calls = join(projectPath(f.worktree), "../calls/log.jsonl");
+  const first = run("project", "done", "P001", "T01"); assert.equal(first.status, 0, first.stdout + first.stderr);
+  const rows = readFileSync(calls, "utf8").trim().split("\n").map((line) => JSON.parse(line));
+  assert.deepEqual(rows.map((row) => [row.agent, row.task, row.engine, row.route, row.status]), [["builder", "T01", "codex", "manual", "completed"]]);
+  assert.equal(typeof rows[0].duration_ms.value, "number");
+  const before = readFileSync(calls, "utf8");
+  assert.equal(run("project", "done", "P001", "T01").status, 0);
+  assert.equal(readFileSync(calls, "utf8"), before);
+});
