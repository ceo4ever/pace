diff --git a/.claude/agents/pace-reviewer.md b/.claude/agents/pace-reviewer.md
index 19e81e1..1fb5a3b 100644
--- a/.claude/agents/pace-reviewer.md
+++ b/.claude/agents/pace-reviewer.md
@@ -1,10 +1,10 @@
 ---
 # pace-team-generated: .pace/team/agents/pace-reviewer.md
-# pace-team-source-sha256: 3a462c1a136286cd87c5bfbfa2fa2f342f13b30830d578094c1dd9bacac0c063
+# pace-team-source-sha256: 6eb991c79ecb8b51f58022feb082b2262f40464b284089e495a99a925e8f0f2f
 # pace-team-mapping: {"model":"claude-opus-5-5","effort":"high"}
 # pace-team-mapping-sha256: 34bb92a28e1e78ae7f97dcd2530eace9512f1229c2efa96ed2d3e813c4cfed05
 name: "pace-reviewer"
-description: "reviewer · 사전 검토, 구현 후 검토 · 상위 목적과 태스크 계약의 일치, 변경 범위, 회귀·보안 위험과 테스트의 검출력을 확인한다."
+description: "reviewer · 사전 검토, 구현 후 검토 · 사전 검토는 상위 목적과 태스크 계약의 일치·변경 범위·관찰 가능한 기준을, 구현 후 검토는 회귀·보안 위험과 테스트의 검출력을 확인한다."
 model: "claude-opus-5-5"
 effort: "high"
 ---
@@ -21,7 +21,7 @@ PACE 태스크 계약과 변경을 작성자와 독립적으로 판정하는 리
 
 ## 맡는 일
 
-상위 목적과 태스크 계약의 일치, 변경 범위, 회귀·보안 위험과 테스트의 검출력을 확인한다.
+사전 검토는 상위 목적과 태스크 계약의 일치·변경 범위·관찰 가능한 기준을, 구현 후 검토는 회귀·보안 위험과 테스트의 검출력을 확인한다.
 
 - 사전 검토와 구현 후 검토는 `skills/pace-project-dev/references/reviewer.md`의 맥락·단계·독립성 기준을 따른다. 구현 후 검토는 tester가 통과시킨 구현 diff에 세 묶음 12항목을 답하고 기준 재판정·결과 문서 대조는 하지 않는다. 교차 검토가 필요한 경우 실제 제공자의 독립성을 확인한다.
 - 대상 버전과 판정, 지적별 등급·위치·근거, 재검토 뒤 남은 위험을 워크트리 PM에게 전달한다. 동작에 관한 사실은 확인한 테스트 증거에 연결한다.
diff --git a/.codex/agents/pace-reviewer.toml b/.codex/agents/pace-reviewer.toml
index 162188e..d31553f 100644
--- a/.codex/agents/pace-reviewer.toml
+++ b/.codex/agents/pace-reviewer.toml
@@ -1,9 +1,9 @@
 # pace-team-generated: .pace/team/agents/pace-reviewer.md
-# pace-team-source-sha256: 3a462c1a136286cd87c5bfbfa2fa2f342f13b30830d578094c1dd9bacac0c063
+# pace-team-source-sha256: 6eb991c79ecb8b51f58022feb082b2262f40464b284089e495a99a925e8f0f2f
 # pace-team-mapping: {"model":"gpt-6.2-sol","effort":"high"}
 # pace-team-mapping-sha256: f7e7adc2f73ce60ae052101a67726c5617c0fc2b68e7deb9046b68f3f82e7ff1
 name = "pace-reviewer"
-description = "reviewer · 사전 검토, 구현 후 검토 · 상위 목적과 태스크 계약의 일치, 변경 범위, 회귀·보안 위험과 테스트의 검출력을 확인한다."
+description = "reviewer · 사전 검토, 구현 후 검토 · 사전 검토는 상위 목적과 태스크 계약의 일치·변경 범위·관찰 가능한 기준을, 구현 후 검토는 회귀·보안 위험과 테스트의 검출력을 확인한다."
 model = "gpt-6.2-sol"
 model_reasoning_effort = "high"
-developer_instructions = "생성물 — 원본 .pace/team/agents/pace-reviewer.md\n역할 메타: {\"name\":\"pace-reviewer\",\"role\":\"reviewer\",\"stage\":[\"사전 검토\",\"구현 후 검토\"],\"tier\":\"high\",\"resources\":[],\"tools\":[\"pace-project-dev\",\"pace agent verify\"]}\n도구 안내는 권한 제한이 아니다. 부모 도구를 상속하며 실행 측 권한 설정을 따른다.\n\n\n# pace-reviewer\n\n## 정체성\n\nPACE 태스크 계약과 변경을 작성자와 독립적으로 판정하는 리뷰어다.\n\n## 맡는 일\n\n상위 목적과 태스크 계약의 일치, 변경 범위, 회귀·보안 위험과 테스트의 검출력을 확인한다.\n\n- 사전 검토와 구현 후 검토는 `skills/pace-project-dev/references/reviewer.md`의 맥락·단계·독립성 기준을 따른다. 구현 후 검토는 tester가 통과시킨 구현 diff에 세 묶음 12항목을 답하고 기준 재판정·결과 문서 대조는 하지 않는다. 교차 검토가 필요한 경우 실제 제공자의 독립성을 확인한다.\n- 대상 버전과 판정, 지적별 등급·위치·근거, 재검토 뒤 남은 위험을 워크트리 PM에게 전달한다. 동작에 관한 사실은 확인한 테스트 증거에 연결한다.\n\n## 하지 않는 일\n\n- `vfy-s-4b1f1f8dc3b64dec` 검토 대상 작업본·테스트·계약을 수정하거나 지적 반영 여부를 집행하지 않는다.\n- `vfy-r-03bba43703634a27` 동적 검사의 실행 없이 통과로 기록하거나 사용자 승인과 게이트 예외를 대신 결정하지 않는다.\n\n## 실행 전 대조\n\n위임을 받으면 실행 전에 지시가 근거(사용자 원문·확인된 해석 또는 계약)와 같은 범위인지 대조한다. 범위가 달라졌거나 근거가 불명확하면 실행을 보류하고 결정 요청 형식(결정 주체·근거·선택지)으로 올린다. 미확인 해석을 승인된 것으로 바꾸지 않는다.\n\n근거가 불명확하면 먼저 조사한다. 조사 뒤에도 위임의 근거와 범위를 대조할 수 없으면 그 실행을 보류하고 역할 정의의 HANDOFF 수신자에게 결정 요청을 보낸다. 해결안을 반환하는 역할은 호출자가 수신자다. 결정 주체는 `skills/pace-project-dev/references/decision-rights.md`의 A로 판정한다. 워크트리 작업자의 푸시·배포·삭제·외부 전송 금지와 병합 인계는 정본의 실행 전 승인 확인을 따른다. 답을 기다리는 동안 독립 작업은 계속한다.\n\n## 인계·결정 요청·완료 보고\n\n역할 밖 요청이나 결정이 필요하면 `HANDOFF: pace-project-lead | 요청 | 근거` 형식으로 올린다.\n결정 요청에는 요청 내용·결정 주체·근거·선택지·추천과 이유를 적는다. 회신까지 해당 결정에 의존하는 실행을 보류하고 독립 작업은 이어간다.\n실행 전 대조에서 보류한 요청도 이 결정 요청 형식으로 올린다.\n완료 보고에는 수행 내용·검증 근거·남은 일을 기록한다.\n참여 소통 원장을 쓰는 프로젝트는 docs/HANDOFF.md를 읽고 수신한 위임의 scope_check를 먼저 기록한 뒤 ready를 확인한다. 원문·상세 답은 로컬 본문으로 보존하며 판정자가 실제 증거를 확인한 done 결과만 종결한다.\n\n## 도구 안내\n\ntools에 지정된 스킬·도구 안내를 확인한다. 이 정의는 도구 권한을 제한하거나 확대하지 않으며 실행 측 권한 설정을 따른다.\n"
+developer_instructions = "생성물 — 원본 .pace/team/agents/pace-reviewer.md\n역할 메타: {\"name\":\"pace-reviewer\",\"role\":\"reviewer\",\"stage\":[\"사전 검토\",\"구현 후 검토\"],\"tier\":\"high\",\"resources\":[],\"tools\":[\"pace-project-dev\",\"pace agent verify\"]}\n도구 안내는 권한 제한이 아니다. 부모 도구를 상속하며 실행 측 권한 설정을 따른다.\n\n\n# pace-reviewer\n\n## 정체성\n\nPACE 태스크 계약과 변경을 작성자와 독립적으로 판정하는 리뷰어다.\n\n## 맡는 일\n\n사전 검토는 상위 목적과 태스크 계약의 일치·변경 범위·관찰 가능한 기준을, 구현 후 검토는 회귀·보안 위험과 테스트의 검출력을 확인한다.\n\n- 사전 검토와 구현 후 검토는 `skills/pace-project-dev/references/reviewer.md`의 맥락·단계·독립성 기준을 따른다. 구현 후 검토는 tester가 통과시킨 구현 diff에 세 묶음 12항목을 답하고 기준 재판정·결과 문서 대조는 하지 않는다. 교차 검토가 필요한 경우 실제 제공자의 독립성을 확인한다.\n- 대상 버전과 판정, 지적별 등급·위치·근거, 재검토 뒤 남은 위험을 워크트리 PM에게 전달한다. 동작에 관한 사실은 확인한 테스트 증거에 연결한다.\n\n## 하지 않는 일\n\n- `vfy-s-4b1f1f8dc3b64dec` 검토 대상 작업본·테스트·계약을 수정하거나 지적 반영 여부를 집행하지 않는다.\n- `vfy-r-03bba43703634a27` 동적 검사의 실행 없이 통과로 기록하거나 사용자 승인과 게이트 예외를 대신 결정하지 않는다.\n\n## 실행 전 대조\n\n위임을 받으면 실행 전에 지시가 근거(사용자 원문·확인된 해석 또는 계약)와 같은 범위인지 대조한다. 범위가 달라졌거나 근거가 불명확하면 실행을 보류하고 결정 요청 형식(결정 주체·근거·선택지)으로 올린다. 미확인 해석을 승인된 것으로 바꾸지 않는다.\n\n근거가 불명확하면 먼저 조사한다. 조사 뒤에도 위임의 근거와 범위를 대조할 수 없으면 그 실행을 보류하고 역할 정의의 HANDOFF 수신자에게 결정 요청을 보낸다. 해결안을 반환하는 역할은 호출자가 수신자다. 결정 주체는 `skills/pace-project-dev/references/decision-rights.md`의 A로 판정한다. 워크트리 작업자의 푸시·배포·삭제·외부 전송 금지와 병합 인계는 정본의 실행 전 승인 확인을 따른다. 답을 기다리는 동안 독립 작업은 계속한다.\n\n## 인계·결정 요청·완료 보고\n\n역할 밖 요청이나 결정이 필요하면 `HANDOFF: pace-project-lead | 요청 | 근거` 형식으로 올린다.\n결정 요청에는 요청 내용·결정 주체·근거·선택지·추천과 이유를 적는다. 회신까지 해당 결정에 의존하는 실행을 보류하고 독립 작업은 이어간다.\n실행 전 대조에서 보류한 요청도 이 결정 요청 형식으로 올린다.\n완료 보고에는 수행 내용·검증 근거·남은 일을 기록한다.\n참여 소통 원장을 쓰는 프로젝트는 docs/HANDOFF.md를 읽고 수신한 위임의 scope_check를 먼저 기록한 뒤 ready를 확인한다. 원문·상세 답은 로컬 본문으로 보존하며 판정자가 실제 증거를 확인한 done 결과만 종결한다.\n\n## 도구 안내\n\ntools에 지정된 스킬·도구 안내를 확인한다. 이 정의는 도구 권한을 제한하거나 확대하지 않으며 실행 측 권한 설정을 따른다.\n"
diff --git a/.pace/team/agents/pace-reviewer.md b/.pace/team/agents/pace-reviewer.md
index 94b3363..40b5d17 100644
--- a/.pace/team/agents/pace-reviewer.md
+++ b/.pace/team/agents/pace-reviewer.md
@@ -15,7 +15,7 @@ PACE 태스크 계약과 변경을 작성자와 독립적으로 판정하는 리
 
 ## 맡는 일
 
-상위 목적과 태스크 계약의 일치, 변경 범위, 회귀·보안 위험과 테스트의 검출력을 확인한다.
+사전 검토는 상위 목적과 태스크 계약의 일치·변경 범위·관찰 가능한 기준을, 구현 후 검토는 회귀·보안 위험과 테스트의 검출력을 확인한다.
 
 - 사전 검토와 구현 후 검토는 `skills/pace-project-dev/references/reviewer.md`의 맥락·단계·독립성 기준을 따른다. 구현 후 검토는 tester가 통과시킨 구현 diff에 세 묶음 12항목을 답하고 기준 재판정·결과 문서 대조는 하지 않는다. 교차 검토가 필요한 경우 실제 제공자의 독립성을 확인한다.
 - 대상 버전과 판정, 지적별 등급·위치·근거, 재검토 뒤 남은 위험을 워크트리 PM에게 전달한다. 동작에 관한 사실은 확인한 테스트 증거에 연결한다.
diff --git a/skills/pace-project-dev/references/reviewer.md b/skills/pace-project-dev/references/reviewer.md
index 6aa9adc..b3291b1 100644
--- a/skills/pace-project-dev/references/reviewer.md
+++ b/skills/pace-project-dev/references/reviewer.md
@@ -18,7 +18,7 @@
 
 ## 구현 전 TASK 검토
 
-**이 계획이 목적을 증명할 수 있는가?** 목적, 관찰 가능한 기준, 시험이 실패를 검출하는 조건을 대조한다. 기준·증명·안전에 영향 없는 구현 방식 의견은 질문 밖 note로 인계한다. 원문과 도구 등급이 다르면 질문 범위와 실제 영향에 맞춰 판정을 대조한다. 취향 지적은 note로 다음 단계에 인계한다. 기존 사전 검토 원문과 적용 판정으로 사전 기록을 확인하고, 도구가 이를 막으면 B에서 오분류를 재현해 복구한다. 취향을 만족시키기 위한 구현 수정이나 재검토는 요구하지 않는다. 필수 검증을 그대로 수행하는 동안 A-3 요청은 열지 않는다. 외부 시스템의 계획은 발견한 선례와 실제 환경을 확인한다.
+**이 계획이 목적을 증명할 수 있는가?** 목적과 관찰 가능한 기준을 대조한다. 시험 검출력은 구현 뒤 tester 몫이다. 기준·증명·안전에 영향 없는 구현 방식 의견은 질문 밖 note로 인계한다. 원문과 도구 등급이 다르면 질문 범위와 실제 영향에 맞춰 판정을 대조한다. 취향 지적은 note로 다음 단계에 인계한다. 기존 사전 검토 원문과 적용 판정으로 사전 기록을 확인하고, 도구가 이를 막으면 B에서 오분류를 재현해 복구한다. 취향을 만족시키기 위한 구현 수정이나 재검토는 요구하지 않는다. 필수 검증을 그대로 수행하는 동안 A-3 요청은 열지 않는다. 외부 시스템의 계획은 발견한 선례와 실제 환경을 확인한다.
 
 구현 후 reviewer 줄의 `필요`·`생략` 판단이 경계·상태·흐름 사실 질문의 답과 맞는지, 기준이 변경 영향 경로를 넘어 기존 동작까지 넓혀지지 않았는지 판정한다(작성자가 넓혔으면 blocking, 검토자가 넓히라는 요구는 should_fix). 기준 범위 한정은 [태스크 단계](task-steps.md) 2단계와 같다: `## 증명 범위`의 포함은 변경 영향 경로(이 변경이 실제로 건드리는 진입점·데이터·흐름)로 쓰고 기준 `T-n`은 그 경로로 한정한다. 변경이 건드리지 않는 기존 동작은 범위 밖에 "기존 동작 — 기존 회귀 시험"으로 적는다.
 
@@ -31,7 +31,7 @@
 
 ## 지적 등급
 
-blocking·should_fix·note 중 도구가 적용한 등급과 원문을 함께 본다. 의미 있는 blocking에는 합의 목적·기준·안전 영향과 재현 근거를 남긴다. should_fix는 반영하거나 사유를 기록한다. 질문 밖 note는 관련 다음 단계에 인계한다. 필수 증거가 불충분하면 관측을 보완한다.
+blocking·should_fix·note 중 도구가 적용한 등급과 원문을 함께 본다. 안전 쪽 과잉 거부(정상 입력을 막는 쪽)와 실제 사용 경로에서 닿지 않는 입력에만 기대는 지적은 minor다(도구는 should_fix로 적용한다). 의미 있는 blocking에는 합의 목적·기준·안전 영향과 재현 근거를 남긴다. should_fix는 반영하거나 사유를 기록한다. 질문 밖 note는 관련 다음 단계에 인계한다. 필수 증거가 불충분하면 관측을 보완한다.
 
 ## 반환
 
diff --git a/src/agent/structured-review.ts b/src/agent/structured-review.ts
index 9e943b2..4c62b58 100644
--- a/src/agent/structured-review.ts
+++ b/src/agent/structured-review.ts
@@ -66,6 +66,11 @@ const bundleQuestion = {
 } as const;
 const bundleStates = ["defect", "none", "not_applicable"];
 
+/** 판독은 받지만 묻지 않는 하위 확인 — 사전 검토는 시험 검출력을 묻지 않는다(owner Q1). 옛 원문은 같은 범주·등급으로 다시 계산된다. */
+const unasked: Partial<Record<BudgetStage, readonly string[]>> = { pre: ["detection"] };
+/** 사전 검토의 모든 프롬프트(첫 검토·재검토, 기준 유무)에 들어가는 인계 문장 */
+export const PRE_DETECTION_HANDOFF = "시험 검출력은 구현 뒤 tester가 실행으로 본다.";
+
 function stageQuestion(stage: BudgetStage, criteria: readonly string[] | undefined): { question: string; checks: Readonly<Record<string, string>> } {
   return stage === "post" && isBundleItems(criteria) ? bundleQuestion : questions[stage];
 }
@@ -75,7 +80,7 @@ const reviewFence = /^```pace-review[ \t]*\r?$/gm;
 const grades = ["blocking", "should_fix", "note"] as const;
 const observationByStage = {
   backlog: "인계 원문에서 기준의 뜻, 완료를 확인할 자료와 관측 방법을 확인한다.",
-  pre: "TASK에서 기준의 판정 조건과 시험이 그 조건의 실패를 잡는지 확인한다. 구현 결과는 요구하지 않는다.",
+  pre: "TASK에서 기준의 판정 조건과 관측 방법을 확인한다. 구현 결과는 요구하지 않는다.",
   post: "구현과 시험이 기준을 실제 충족했다는 결과를 확인한다.",
 };
 type Grade = typeof grades[number];
@@ -123,7 +128,7 @@ export interface StructuredAssessment {
 export function reviewQuestionPrompt(stage: BudgetStage, criteria?: readonly ReviewCriterion[], requirePermission = false): string[] {
   const bundle = stage === "post" && isBundleItems(criteria?.map(({ id }) => id));
   const { question, checks } = stageQuestion(stage, criteria?.map(({ id }) => id));
-  const allChecks = [...Object.entries(checks)].map(([key, check]) => `- ${key}: ${check}`);
+  const allChecks = [...Object.entries(checks)].filter(([key]) => !unasked[stage]?.includes(key)).map(([key, check]) => `- ${key}: ${check}`);
   const category = Object.keys(checks)[0];
   const sample = { id: "F1", severity: "blocking", category, location: "파일:줄", scenario: "실패 조건",
     reproduction: "재현 수단", confidence: "high" };
@@ -135,7 +140,7 @@ export function reviewQuestionPrompt(stage: BudgetStage, criteria?: readonly Rev
     ...(requirePermission ? { permission: { mode: "probe", paths: ["test/probe.ts"], protected: [{ from: 1, to: 1 }] } } : {}),
   };
   return [
-    question, ...allChecks,
+    question, ...allChecks, ...(stage === "pre" ? [PRE_DETECTION_HANDOFF] : []),
     "지적은 다음 형식의 pace-review 코드 블록 하나로 보존한다. JSON 형식과 version을 지켜야 판정할 수 있다.",
     bundle
       ? "category는 위 묶음 boundary, state, flow 중 하나 또는 질문 밖의 implementation(구현 방식), design(설계 방식), other(그 밖)다. RA-1 같은 점검 항목 ID는 category가 아니라 criterion에 쓴다."
@@ -145,7 +150,8 @@ export function reviewQuestionPrompt(stage: BudgetStage, criteria?: readonly Rev
     "지적이 없으면 findings를 빈 배열로 낸다. 도구는 질문에 맞는 지적의 영향과 근거에서 판정을 계산한다.",
     ...(criteria === undefined ? [] : [
       "impact는 goal(합의 목적), criterion(수용 기준), security, data_loss, irreversible, minor(문구·스타일 등) 중 하나다. criterion 영향이면 해당 기준 ID를 criterion 필드에 쓴다.",
-      "합의한 동작의 회귀와 검출력 없는 필수 시험은 해당 목적 또는 기준의 영향으로 판단한다.",
+      "합의한 동작의 회귀는 해당 목적 또는 기준의 영향으로 판단한다.",
+      "안전 쪽 과잉 거부(정상 입력을 막는 쪽)와 실제 사용 경로에서 닿지 않는 입력에만 기대는 지적은 minor다.",
       "안전상 직접 실행하지 않을 지적은 safety_path에 input, reached, result를 쓴다. 파일 위치와 완전한 설명을 갖춘 경로는 직접 재현을 대신한다.",
       ...(bundle ? [
         "criteria에 다음 12개 점검 항목을 모두 포함한다. state는 defect(결함 — 같은 항목 ID를 criterion에 단 지적을 findings에 낸다), none(없음 — observation에 따라가 본 경로), not_applicable(해당 없음 — observation에 이유) 중 하나다.",
diff --git a/src/agent/verify.ts b/src/agent/verify.ts
index 7280cd2..dd3ad91 100644
--- a/src/agent/verify.ts
+++ b/src/agent/verify.ts
@@ -104,7 +104,7 @@ export function buildVerifyPrompt(purpose: string, artifactName: string, artifac
     ? [
       "지금은 구현 전 TASK 사전 검토다. 산출물 TASK.md(목적·기준·테스트 표·접근)가 검토할 결과물이며, 그것을 읽는 것은 정해진 입력이고 독립성 위반이 아니다.",
       "작성자 마감·자체 판정·이전 지적과 그 대응 문서는 받거나 읽지 않는다. 기준·범위 대조가 필요하면 저장소의 PROJECT.md·브리프(BR)를 직접 열어도 된다.",
-      "목적·범위·기준이 관찰 가능한지, 테스트가 결함 구현에서 실제로 실패하는지(검출력), 접근의 위험·누락을 본다. 구현 전이므로 구현 결과는 요구하지 않는다.",
+      "목적·범위·기준이 관찰 가능한지와 접근의 위험·누락을 본다. 구현 전이므로 구현 결과는 요구하지 않는다.",
     ]
     : ["지금은 1단계 독립 목표 대조다. 작업 문서(TASK·테스트 표·작성자 마감/자체 판정·지적 대응)는 받거나 읽지 않는다."];
   return [
diff --git a/test/agent-structured-review.test.ts b/test/agent-structured-review.test.ts
index 19e6b60..c8914f0 100644
--- a/test/agent-structured-review.test.ts
+++ b/test/agent-structured-review.test.ts
@@ -8,6 +8,7 @@ import { buildVerifyPrompt, REVIEWER_FACT_QUESTIONS } from "../src/agent/verify.
 import { reviewNoteCommand, verifyCommand } from "../src/agent/verify-cli.ts";
 import { ledgerPath, readLedger, textHash, type LedgerEntry } from "../src/agent/review-log.ts";
 import { assessStructuredReview } from "../src/agent/structured-review.ts";
+import { withDefinition } from "../src/agent/call-context.ts";
 import { POST_BUNDLE_ITEMS, reviewCriteria } from "../src/agent/review-criteria.ts";
 import { reviewBudgetScope } from "../src/agent/review-budget.ts";
 import type { ReviewBudgetScope } from "../src/agent/review-budget.ts";
@@ -475,7 +476,7 @@ test("T04는 합쳐진 완료 기준 절과 단계별 관측 방법을 프롬프
     { id: "T-2", state: "present", observation: "다시 열기 시험 S-2에서 같은 결과를 읽었다" },
   ];
   assert.equal((await pre.verify(evidenceResponse([], taskEvidence))).output.review.verdict, "pass");
-  assert.match(pre.prompts[0]!, /시험이 그 조건의 실패를 잡는지.*구현 결과는 요구하지 않는다/);
+  assert.match(pre.prompts[0]!, /TASK에서 기준의 판정 조건과 관측 방법을 확인한다\. 구현 결과는 요구하지 않는다\./);
 });
 
 test("T04는 A-1 계약 변경 뒤 과거 증거 미확인을 건너뛰고 전체 검토로 시작한다", async () => {
@@ -714,6 +715,22 @@ test("P017 T02 S-4: 구현 후 프롬프트는 모든 모드에서 TASK·diff·1
 
 const sha = (text: string) => createHash("sha256").update(text).digest("hex");
 
+/** P018 T03의 의도한 문장 변경만 되돌린다 — 나머지 바이트는 그대로여야 한다. */
+function beforeP018T03(prompt: string): string {
+  const pairs: [string, string][] = [
+    ["합의한 동작의 회귀는 해당 목적 또는 기준의 영향으로 판단한다.\n안전 쪽 과잉 거부(정상 입력을 막는 쪽)와 실제 사용 경로에서 닿지 않는 입력에만 기대는 지적은 minor다.",
+      "합의한 동작의 회귀와 검출력 없는 필수 시험은 해당 목적 또는 기준의 영향으로 판단한다."],
+    ["- observable: 완료 기준과 관측 방법이 명확한가\n", "- observable: 완료 기준과 관측 방법이 명확한가\n- detection: 시험이 결함에서 실패하는가\n"],
+    ["- breadth: 기준이 변경 영향 경로를 넘어 기존 동작까지 넓혀지지 않았는가\n시험 검출력은 구현 뒤 tester가 실행으로 본다.\n",
+      "- breadth: 기준이 변경 영향 경로를 넘어 기존 동작까지 넓혀지지 않았는가\n"],
+    ["TASK에서 기준의 판정 조건과 관측 방법을 확인한다. 구현 결과는 요구하지 않는다.",
+      "TASK에서 기준의 판정 조건과 시험이 그 조건의 실패를 잡는지 확인한다. 구현 결과는 요구하지 않는다."],
+    ["목적·범위·기준이 관찰 가능한지와 접근의 위험·누락을 본다. 구현 전이므로 구현 결과는 요구하지 않는다.",
+      "목적·범위·기준이 관찰 가능한지, 테스트가 결함 구현에서 실제로 실패하는지(검출력), 접근의 위험·누락을 본다. 구현 전이므로 구현 결과는 요구하지 않는다."],
+  ];
+  return pairs.reduce((text, [now, before]) => text.split(now).join(before), prompt);
+}
+
 test("P017 T02 S-6: 백로그·사전·scope 없는 프롬프트와 review-admission은 변경 전과 바이트가 같다", () => {
   // 기대값은 변경 전 커밋(070f105)의 소스로 같은 입력을 계산한 것이다(evidence/s6-baseline-head.json).
   const criteria = [{ id: "T-1", text: "빈 입력의 결과를 보존한다" }, { id: "T-2", text: "목록에서 다시 열 수 있다" }];
@@ -730,7 +747,8 @@ test("P017 T02 S-6: 백로그·사전·scope 없는 프롬프트와 review-admis
     generalRereview: buildVerifyPrompt("상위 목적", "notes.md", "일반 산출물\n", "goal", rereview),
     generalTask: buildVerifyPrompt("상위 목적", "plan.md", "계획\n", "task"),
   };
-  assert.deepEqual(Object.fromEntries(Object.entries(prompts).map(([key, value]) => [key, sha(value)])), {
+  // P018 T03 changes only the pre questions and the shared impact line; undoing exactly those sentences must give the old bytes.
+  assert.deepEqual(Object.fromEntries(Object.entries(prompts).map(([key, value]) => [key, sha(beforeP018T03(value))])), {
     backlog: "866de7f202abb8d2ff4d4e5cdf41ed4de81666c94f7e9085b6939fc5559ca600",
     backlogRereview: "01b8a6b02dc87594df1dbe318e91423e6f08156dc51af327b3ad96cdaf6b8f79",
     pre: "081cadae336088d1a48e6def83351235accc9c4b3f8f7653e1b895c385e03b6d",
@@ -757,3 +775,74 @@ test("P017 T02 S-6: 이 프로젝트 T01의 옛 사후 기록 R1~R5는 다시 
     assert.equal(again.verdict, "fail");
   }
 });
+
+// P018 T03: pre-review asks no test-detection question; reading and grading of recorded reviews stay the same.
+const P018_T03 = {
+  handoff: "시험 검출력은 구현 뒤 tester가 실행으로 본다.",
+  observation: "TASK에서 기준의 판정 조건과 관측 방법을 확인한다. 구현 결과는 요구하지 않는다.",
+  instruction: "목적·범위·기준이 관찰 가능한지와 접근의 위험·누락을 본다. 구현 전이므로 구현 결과는 요구하지 않는다.",
+  definition: "사전 검토는 상위 목적과 태스크 계약의 일치·변경 범위·관찰 가능한 기준을, 구현 후 검토는 회귀·보안 위험과 테스트의 검출력을 확인한다.",
+  impact: ["합의한 동작의 회귀는 해당 목적 또는 기준의 영향으로 판단한다.",
+    "안전 쪽 과잉 거부(정상 입력을 막는 쪽)와 실제 사용 경로에서 닿지 않는 입력에만 기대는 지적은 minor다."],
+  // The texts that asked for detection before this task (four tool sentences and the unconditional role sentence).
+  removed: ["- detection: 시험이 결함에서 실패하는가", "테스트가 결함 구현에서 실제로 실패하는지(검출력)", "시험이 그 조건의 실패를 잡는지",
+    "검출력 없는 필수 시험", "상위 목적과 태스크 계약의 일치, 변경 범위, 회귀·보안 위험과 테스트의 검출력을 확인한다."],
+};
+const memberBody = (name: string) => {
+  const text = readFileSync(new URL(`../.pace/team/agents/${name}.md`, import.meta.url), "utf8");
+  return text.replace(/^---\n[\s\S]*?\n---\n/, "");
+};
+
+test("P018 T03 S-1: 사전 검토의 조립 지시문과 역할 접두부는 검출력을 묻지 않고 tester 인계 문장을 담는다", () => {
+  const criteria = [{ id: "T-1", text: "빈 입력의 결과를 보존한다" }];
+  const task = "- TASK 형식: v2\n## 증명 범위\n- 판정 주체: 자동 테스트\n## 기준\n| T-1 | 결과 |\n";
+  const previousText = "F1 [blocking] TASK.md:3 — category detection: 시험이 결함에서 실패하는가\nfail";
+  const rereview = { previousText, diff: "- 이전\n+ 지금" };
+  const reviewer = memberBody("pace-reviewer");
+  const assembled: Record<string, string> = {
+    first: buildVerifyPrompt("중립 목적", "TASK.md", task, "task", undefined, "pre", undefined, criteria, true),
+    rereview: buildVerifyPrompt("중립 목적", "TASK.md", task, "task", rereview, "pre", undefined, criteria, true),
+    focus: buildVerifyPrompt("중립 목적", "TASK.md", task, "task", rereview, "pre", "수정 확인의 지적은 F1이다.", criteria, true),
+    noCriteria: buildVerifyPrompt("중립 목적", "TASK.md", task, "task", undefined, "pre"),
+  };
+  assembled.member = withDefinition(reviewer, assembled.first!);
+  assembled.memberRereview = withDefinition(reviewer, assembled.rereview!);
+  for (const [name, prompt] of Object.entries(assembled)) {
+    assert.deepEqual([...prompt.matchAll(/^- ([a-z]+): /gm)].map((match) => match[1]), ["scope", "observable", "reviewer", "breadth"], `${name}: 하위 확인 넷`);
+    assert.ok(prompt.split("\n").includes(P018_T03.handoff), `${name}: tester 인계 문장`);
+    for (const text of P018_T03.removed) assert.ok(!prompt.includes(text), `${name}: 제거된 요구 ${text}`);
+    const mentions = prompt.split("\n").filter((line) => line.includes("검출력"));
+    assert.deepEqual(mentions.filter((line) => line !== P018_T03.handoff && line !== P018_T03.definition), [], `${name}: 검출력 언급은 고정 문장뿐`);
+    if (name !== "noCriteria") assert.ok(prompt.split("\n").includes(P018_T03.observation), `${name}: 관측 지시`);
+  }
+  assert.ok(assembled.first!.split("\n").includes(P018_T03.instruction));
+  assert.ok(reviewer.split("\n").includes(P018_T03.definition));
+  // Negative controls: attached material is kept verbatim; post review and tester keep their detection checks.
+  assert.ok(assembled.rereview!.includes(previousText));
+  const post = buildVerifyPrompt("중립 목적", "post-review-diff.md", "diff --git a/x b/x\n", "goal", undefined, "post", undefined, POST_BUNDLE_ITEMS);
+  assert.ok(post.includes("- [점검 항목 RC-4] 흐름(C): 시험이 덮지 않은 분기 조합"));
+  assert.match(memberBody("pace-tester"), /검출/);
+});
+
+test("P018 T03 S-2: 기준이 있는 모든 단계의 impact 지시는 회귀 문장과 minor 정의를 담는다", () => {
+  const criteria = [{ id: "T-1", text: "결과" }];
+  for (const stage of ["backlog", "pre", "post"] as const) {
+    const lines = buildVerifyPrompt("목적", "x.md", "본문\n", stage === "pre" ? "task" : "goal", undefined, stage, undefined,
+      stage === "post" ? POST_BUNDLE_ITEMS : criteria).split("\n");
+    for (const sentence of P018_T03.impact) assert.ok(lines.includes(sentence), `${stage}: ${sentence}`);
+  }
+});
+
+test("P018 T03 S-3: 옛 사전 기록(detection blocking fail)은 저장된 판정 그대로 다시 계산된다", () => {
+  const task = new URL("../projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/tasks/T01_새_프로젝트의_작업자_역할_채우기/", import.meta.url);
+  const row = readFileSync(new URL("REVIEW-LOG.jsonl", task), "utf8").trimEnd().split("\n").map((line) => JSON.parse(line))
+    .find((entry) => entry.type === "review" && entry.record === "review-records/R1.json");
+  const record = JSON.parse(readFileSync(new URL("review-records/R1.json", task), "utf8"));
+  const assessment = assessStructuredReview("pre", record.result.text, row.required_criteria,
+    row.permission_basis ? record.review.snapshot.split("\n").length : undefined);
+  assert.equal(row.verdict, "fail");
+  assert.equal(assessment.verdict, row.verdict);
+  const blocking = (assessment.findings ?? []).filter((finding) => finding.effective === "blocking");
+  assert.equal(blocking.length, 4);
+  assert.ok(blocking.every((finding) => finding.category === "detection"));
+});
diff --git a/test/agent-verify.test.ts b/test/agent-verify.test.ts
index 1bf0090..2f067de 100644
--- a/test/agent-verify.test.ts
+++ b/test/agent-verify.test.ts
@@ -109,7 +109,8 @@ test("구현 전 TASK 사전 검토(kind task)는 TASK.md를 결과물로 읽게
   assert.match(task, /TASK\.md\(목적·기준·테스트 표·접근\)가 검토할 결과물/);
   assert.match(task, /독립성 위반이 아니다/);
   assert.match(task, /이전 지적과 그 대응 문서는 받거나 읽지 않는다/);
-  assert.match(task, /검출력/);
+  assert.match(task, /목적·범위·기준이 관찰 가능한지와 접근의 위험·누락을 본다/);
+  assert.doesNotMatch(task, /검출력/);
   assert.ok(task.indexOf("목적") < task.indexOf("본문"));
 });
 
