diff --git a/docs/AGENT-CALL.md b/docs/AGENT-CALL.md
index 650d580..a8c70c3 100644
--- a/docs/AGENT-CALL.md
+++ b/docs/AGENT-CALL.md
@@ -38,7 +38,7 @@
 
 ### 호출 기록의 귀속
 
-`pace agent run`은 PACE 프로젝트 worktree나 프로젝트·백로그 하위 실행 위치에서 시도를 기록한다. main에서 부르는 프로젝트 실행에는 `--call-scope P### [--call-task T##]`, 백로그 실행에는 `--call-scope BL번호`로 범위를 지정한다. `--call-agent pace-…`는 실제 호출한 팀 구성원 이름을 집계 키로 붙인다. 생략하면 실행기 이름을 쓴다. 일반 저장소 밖 실행에는 기록 범위를 추정하지 않으며, 팀 이름과 함께 쓸 때는 범위가 확인되지 않으면 실행 전에 거부한다.
+`pace agent run`은 PACE 프로젝트 worktree나 프로젝트·백로그 하위 실행 위치에서 시도를 기록한다. 프로젝트·태스크 범위의 호출은 항상 그 소유 worktree를 실행 위치로 부른다(`run`·`verify` 모두, 그 위치에서 호출하거나 `--cwd <소유 worktree>`). 범위는 프로젝트 `--call-scope P### [--call-task T##]`, 백로그 `--call-scope BL번호`로 지정한다. `--call-agent pace-…`는 그 팀 구성원을 적용한다. 호출 범위 저장소의 팀 원본에서 구성원을 엄격히 읽어 정의 본문(frontmatter 다음)을 싣고 — 시스템 프롬프트를 받는 실행기(Claude p)는 시스템 프롬프트로, 그 밖에는 요청 앞에 — 그 등급의 model·effort를 요청한다. 명시한 `--model`·`--effort`는 필드별로 등급 값을 이긴다. `pace agent verify --call-agent`도 시도마다 정의 본문을 도구 프롬프트 앞에 붙이고 등급 model·effort를 싣는다(`--model`은 기존대로 우선). 원장 행의 집계 키는 구성원 이름이고, 적재한 정의의 지문(`definition`, start 시작 지문과 같은 계산)이 남는다. 팀 원본에 없는 이름·손상된 원본·손상된 등급 설정, `--system-prompt-file`·`--chain`과의 조합, effort를 실을 수 없는 실행기는 실행 전에 거부하며 호출로 남지 않는다. 생략하면 실행기 이름을 쓴다. 일반 저장소 밖 실행에는 기록 범위를 추정하지 않으며, 팀 이름과 함께 쓸 때는 범위가 확인되지 않으면 실행 전에 거부한다.
 
 `pace agent verify`는 대상 파일이 속한 프로젝트 또는 백로그에 기록한다. 검토 결과 JSON의 `agent_call_id`로 판정에 연결된 시도를 찾을 수 있다. 검토 원장과 시도 행에 같은 값을 남긴다. Codex p의 `tokens used`는 기존 검토 원장의 출력 호환 슬롯과 호출 행의 총 토큰에 각각 같은 값을 둔다. 실패·중단은 판정 없이도 기록할 수 있다. 순수 예약·검증과 실행 전 거부는 호출로 세지 않는다. Codex p는 실행 머리글의 `reasoning effort`를 실제값으로 읽는다. 그 밖에 요청 effort만 확인한 경우 실제 effort는 미확인이다. ACP의 요청 모델은 설정 명령 수락만으로는 실제 모델 관측으로 쓰지 않는다. 시간 제한·회수한 취소는 중단으로 기록한다. 기록 I/O 실패는 경고로 알리고 기존 검토 판정·예산·실행 결과를 유지한다. 실행이 끝난 뒤 요청한 원본 출력의 로컬 보관이 실패해도 그 실행의 메타데이터는 남긴다. 체인은 단계별 변경 관측이 끝나면 다음 시도 전에 기록한다. PM 수동 입력과 저장 형식은 [작업 프로세스](WORK-PROCESS.md#에이전트-호출-원장)를 따른다.
 
diff --git a/docs/TEAM-METRICS.md b/docs/TEAM-METRICS.md
index ea07e38..6927d76 100644
--- a/docs/TEAM-METRICS.md
+++ b/docs/TEAM-METRICS.md
@@ -61,7 +61,7 @@ Team finish는 기존 src 필드의 `finish:<24자리 hex>`로 시도를 구별
 
 증거는 프로젝트 폴더 안의 기존 v1 `team-evidence` 영수증을 사용한다. `purposes`는 `role-observation`을 포함하고 `period.start/end/unit`은 조회 구간과 일치해야 한다. 출처의 `sourceRef`는 `role-observation:<role>:condition-not-triggered:<locator>` 또는 `role-observation:<role>:none:<locator>`다. 영수증은 같은 구간의 프로젝트 `note`에서 `src: "team-role-nonparticipation"`과 프로젝트 기준 상대 `ref`로 연결한다. 파일 경로는 슬래시로 구분한다. JSON의 각 분류 행은 `{role,status,refs}`로 관측에 쓴 영수증을 남긴다. 신고는 실제 사용 여부의 인증 수단이 아니며 관측 범위가 바뀌면 다시 대조한다.
 
-호출 로그(`calls/log.jsonl`)는 프로젝트 사건 로그의 `role`, `to`, `requestId` 및 소통 원장을 채우지 않는 별도 자료로 수집한다. 이 필드는 역할 시작·질문·답과 실제 인계가 있을 때 그 사건에 사용한다. 팀 채택은 기존 `hasTeamContract`로 판정한다. `pace project stats`는 팀 채택 여부와 관계없이 호출을 이름·실행기별 별도 절(`--json`의 `agentCalls`)로 보여 준다. 이 절은 기록된 시도 수, 시간과 토큰의 알려진 합 및 미확인 건수를 보고한다. 입력·출력·호스트 총 토큰을 서로 더하지 않는다. Codex p의 `tokens used`는 호출 원장의 총량이다. 검토 원장에는 동일 값이 기존 `usage.output_tokens` 호환 슬롯에 남으며 호출 집계의 출력 토큰은 미확인으로 둔다. 호출 수치와 검토 원장 및 기존 구간 토큰은 합산하지 않는다. 호출 기록만 있을 때는 팀 `METRICS.md` 절과 팀 회고·마감 요구를 만들지 않는다. 실제 역할·질문·요청 사건이나 소통 원장이 있는 미채택 프로젝트의 기존 팀 요약은 계속 제공한다. 호출 형식과 수집기는 BL261125_01 BR03에서 이 경계를 적용한다.
+호출 로그(`calls/log.jsonl`)는 프로젝트 사건 로그의 `role`, `to`, `requestId` 및 소통 원장을 채우지 않는 별도 자료로 수집한다. 이 필드는 역할 시작·질문·답과 실제 인계가 있을 때 그 사건에 사용한다. 팀 채택은 기존 `hasTeamContract`로 판정한다. `pace project stats`는 팀 채택 여부와 관계없이 호출을 이름·실행기별 별도 절(`--json`의 `agentCalls`)로 보여 준다. 이 절은 기록된 시도 수, 시간과 토큰의 알려진 합 및 미확인 건수를 보고한다. 입력·출력·호스트 총 토큰을 서로 더하지 않는다. Codex p의 `tokens used`는 호출 원장의 총량이다. 검토 원장에는 동일 값이 기존 `usage.output_tokens` 호환 슬롯에 남으며 호출 집계의 출력 토큰은 미확인으로 둔다. 호출 수치와 검토 원장 및 기존 구간 토큰은 합산하지 않는다. 호출 기록만 있을 때는 팀 `METRICS.md` 절과 팀 회고·마감 요구를 만들지 않는다. 팀 지표가 만들어지는 프로젝트에서는 구간 안의 `completed`이고 `definition`(적재한 정의 지문)이 있는 호출 행의 구성원을 참여로 센다. 지문 없는 옛 라벨 행·실패·중단 행은 참여 근거가 아니다. 조회(`pace project stats`)는 호출 절과 같은 원장 범위 — 소유 worktree와 main 원장을 같은 ID 한 번으로 합친 것 — 를 읽는다. 마감과 `stats --write`의 지표는 결산 체크아웃의 원장만 읽으므로, main에서 부른 호출이 그 원장에 없으면 마감 지표의 참여로 잡히지 않는다. 원장을 읽을 수 없으면 경고를 남기고 원장에서 얻는 참여만 세지 않는다. 허브가 main에서 부른 native 서브에이전트 호출은 호출 원장 밖이라 사용·미사용 근거로 쓰지 않는다. 실제 역할·질문·요청 사건이나 소통 원장이 있는 미채택 프로젝트의 기존 팀 요약은 계속 제공한다. 호출 형식과 수집기는 BL261125_01 BR03에서 이 경계를 적용한다.
 
 ## 측정 입력
 
diff --git a/docs/TEAM.md b/docs/TEAM.md
index c5196e0..99a6c4e 100644
--- a/docs/TEAM.md
+++ b/docs/TEAM.md
@@ -152,7 +152,7 @@ native model/effort를 생략해 부모 설정을 상속하는 방법은 환경
 
 ## 프로젝트 작업자 역할
 
-`pace project start P123 --role builder --agent codex`는 팀 구성원 이름 `builder`를 선택한다. `team new --role maker`의 역할 종류와 다르다. 선택 순서는 start의 `--role` > PROJECT 머리의 `- 작업자 역할:` > 없음이다. 자동 lead는 없으며, 팀 원본과 native 생성물이 있어도 역할 미지정 경로는 기존과 같다. 역할 실행은 Claude·Codex를 지원한다. 다른 도구는 역할을 빼거나 `--agent claude|codex`를 선택한다.
+`pace project start P123 --role builder --agent codex`는 팀 구성원 이름 `builder`를 선택한다. `team new --role maker`의 역할 종류와 다르다. 선택 순서는 start의 `--role` > PROJECT 머리의 `- 작업자 역할:` > 없음이다. `pace project new`는 저장소 HEAD의 커밋된 팀 원본에 role `lead` 구성원이 정확히 하나면 새 PROJECT의 그 칸에 이름을 쓴다(없음·복수·손상·미커밋은 빈칸). `git --no-lazy-fetch`를 모르는 구형 Git에서는 객체를 읽지 않고 빈칸으로 둔다. start가 숨겨 고르는 자동 lead는 없으며, 팀 원본과 native 생성물이 있어도 역할 미지정 경로는 기존과 같다. 역할 실행은 Claude·Codex를 지원한다. 다른 도구는 역할을 빼거나 `--agent claude|codex`를 선택한다.
 
 새 worktree는 기본으로 실행하며 `--no-launch`는 준비와 역할 포함 직접 실행 안내까지만 한다. 기존 worktree에 작업자를 다시 띄울 때는 `--launch`를 쓴다. 기존 worktree에 `--role`만 주면 적용했다고 오인하지 않도록 거부한다. 역할 옵션 없이 기존 경로를 안내하는 단순 재개는 작업자를 띄우지 않으며, 폴더가 이동한 경우에도 기존 안내를 유지한다.
 
@@ -177,16 +177,14 @@ start 사건의 선택 `role` 객체에는 name/source(option 또는 project), d
 | worktree | Claude | Codex / `gpt-6.2-astra` / `medium` | PACE 직접 p |
 | worktree | Codex | Claude / `claude-fable-5-2` / `high` | PACE 직접 p |
 
+허브도 이 직접 p를 쓴다. 프로젝트·태스크 범위의 호출 실행 위치는 아래 호출 설명대로 항상 그 소유 worktree다. 상위 검토 근거의 `call_ref`는 이 호출이 남긴 원장 행이다. main의 native 서브에이전트 호출은 원장에 남지 않는다.
+
 소진 상위 검토에서는 원래 작성자·작업자와 해당 판정을 대조하여 교차 제공자를 우선한다. 실행 불가로 같은 제공자의 새 맥락을 쓰면 실제 제공자와 `cross: false`, `cross_unavailable` 근거를 남긴다. 호출한 PM이 새 맥락의 안전한 식별, 역할, 제공자, 응답의 분석, 호출 기록을 연결한다. 두 번째 근본 검토는 현재 계약과 백로그 근거도 제공한다.
 
-호출 직전 저장소의 `.pace/team/agents/pace-troubleshooter.md`를 읽고 frontmatter 다음 본문과 해당 업무의 목표·실패 원문을 준비한다. 같은 역할 본문을 Claude는 `--system-prompt-file "$role_body"`로, Codex는 업무 요청 앞에 붙인 프롬프트 파일로 넘긴다. 새 맥락과 기본 읽기 전용을 사용한다. `--call-scope`에 프로젝트 또는 백로그를, 태스크가 있으면 `--call-task`를 추가한다.
+해당 업무의 목표·실패 원문을 요청 파일로 준비하고, 위 표의 대상 도구로 한 줄 호출한다. `--call-agent`가 저장소 원본의 정의 본문(Claude는 시스템 프롬프트, Codex는 요청 앞)과 그 등급(`xhigh`)의 model·effort를 싣는다. 새 맥락과 기본 읽기 전용을 사용한다. `--call-scope`에 프로젝트 또는 백로그를, 태스크가 있으면 `--call-task`를 추가한다. 프로젝트·태스크 범위의 호출은 항상 그 소유 worktree를 실행 위치로 부른다(그 위치에서 호출하거나 `--cwd <소유 worktree>`) — 문제 해결자가 따라가는 실패 원문의 상대 경로와 재현 명령이 그 체크아웃을 가리킨다.
 
 ```sh
-pace agent run --agent claude --mode p --model claude-fable-5-2 --effort high \
-  --system-prompt-file "$role_body" --prompt-file "$request_file" \
-  --call-agent pace-troubleshooter --call-scope "$scope"
-pace agent run --agent codex --mode p --model gpt-6.2-astra --effort medium \
-  --prompt-file "$role_and_request_file" --call-agent pace-troubleshooter --call-scope "$scope"
+pace agent run --agent codex --mode p --cwd "$owner_worktree" --prompt-file "$request_file" --call-agent pace-troubleshooter --call-scope "$scope"
 ```
 
 실행 요청과 실제 적용을 별개로 확인한다. Claude 직접 호출은 결과의 보고 모델과 같은 세션 `Stop`의 `effort.level`, Codex 직접 호출은 실행 머리글 `model`과 `reasoning effort`가 근거다. Claude native의 생성물과 자식 결과는 대체 실측에 쓸 수 있다. Codex native는 named spawn만 관측했고 자식 모델·effort는 미확인이다. 실제값이 없거나 어긋나면 같은 요구 모델을 적용할 기존 수단을 최대 두 번 시험한 뒤 합의 변경이 필요한 경우 정본 A-1로 요청한다. 모델 거부를 호스트 응답으로 확인하면 당시 요청값, 관측된 실제값 또는 미확인, 거부 이유와 근거를 PM에게 반환해 호출을 보류한다. 차하위 호출은 시작하지 않는다. [수단 비교와 실측](../projects/P014_261126_문제_해결_전문가_에이전트/tasks/T06_문제_해결_구성원_정의·지침·실제_적용_관문·eval/evidence/route-probes.md)
diff --git a/docs/WORK-PROCESS.md b/docs/WORK-PROCESS.md
index 4a6630e..d446e47 100644
--- a/docs/WORK-PROCESS.md
+++ b/docs/WORK-PROCESS.md
@@ -16,7 +16,7 @@
 
 ## 지표와 사건 기록
 
-프로젝트 작업자 역할은 `start --role <팀 구성원 이름>` > PROJECT 머리의 `작업자 역할` > 없음으로 고른다. 기존 worktree에 명시 역할을 적용하려면 `--launch`가 필요하다. 원본 적재와 tier 인자·시작 기록의 요청/관측 구별·재개/복구 경계는 [TEAM의 프로젝트 작업자 역할](TEAM.md#프로젝트-작업자-역할)을 따른다. 역할 미지정은 기존 경로이고 자동 lead는 없다.
+프로젝트 작업자 역할은 `start --role <팀 구성원 이름>` > PROJECT 머리의 `작업자 역할` > 없음으로 고른다. 기존 worktree에 명시 역할을 적용하려면 `--launch`가 필요하다. 원본 적재와 tier 인자·시작 기록의 요청/관측 구별·재개/복구 경계는 [TEAM의 프로젝트 작업자 역할](TEAM.md#프로젝트-작업자-역할)을 따른다. `pace project new`는 커밋된 팀 원본에 role `lead`가 정확히 하나면 새 PROJECT의 `작업자 역할` 칸을 그 이름으로 채운다(그 밖과 `--no-lazy-fetch`를 모르는 구형 Git은 빈칸). 역할 미지정은 기존 경로이고 start가 숨겨 고르는 자동 lead는 없다.
 
 - 지표: `pace project stats P### [--json]` — 프로젝트·태스크 시간, 도구별 토큰, 게이트 실패, 리뷰 지적 수·개선 후보. main에서도 소유 worktree를 조회한다. `projects/P###_…/log.jsonl`은 커밋하는 사건 기록(`{ts,p,t?,type,by,msg,ok?,src?,ref?,data?,to?,requestId?}` — 시간대 포함 ISO·작성자 cli/agent/coordinator/user·짧은 메시지·수치 data)이며 기록 오류는 명령을 막지 않는다. finish·merge는 프로젝트의 `METRICS.md`(프로젝트 기준·태스크 기준·태스크 밖 집계)와 `projects/METRICS.md`(비교표)를 자동 생성한다. PROJECT-CLOSE `## 지표`는 METRICS.md 링크와 에이전트 해석 1~3줄이며 누락 시 finish 실패. 개선 후보를 메모리·브레인으로 올릴지는 사람이 고른다
 - 새 TASK의 `TASK 형식: v2`는 증명 범위와 비어 있지 않은 판정 주체, 증명 범위 안의 `구현 후 reviewer: 필요|생략 — 이유` 한 줄을 요구한다(줄 형식은 check·done·사전 verify·review-hand가 예약 전에 확인하고, 판단 내용은 사전 reviewer가 판정한다. 구현 후 배정은 [태스크 단계](../skills/pace-project-dev/references/task-steps.md) 4단계)(기준·테스트 앞 배치는 템플릿 관례이며 게이트의 순서 검사는 아니다). 게이트·verify·수동 reviewer는 같은 표지로 나누며 표지 없는 옛 TASK에는 새 규칙을 강제하지 않는다. 구조 검사와 의미 판정의 경계는 reviewer.md의 TASK 증명 범위 절을 따른다. 표지 제거·허위 기록의 우회와 의미·진정성은 기계가 보증하지 않는다.
@@ -63,7 +63,7 @@
 }
 ```
 
-실제 시도별로 서로 다른 32~64자리 소문자 16진 ID를 쓰고 같은 시도 재기록·보강에는 동일한 ID와 처음의 시작 시각을 쓴다. `route`는 p, acp, chain, verify, native, manual 중 하나다. `status`는 unknown, completed, failed, interrupted 중 하나이고 `reason`과 `replacement_reason`에는 정해진 오류 코드만 받을 수 있다. 측정 출처는 unknown(미확인), requested(요청), pm(PM 기록), tool(도구 측정), host(호스트 보고)다. 출처가 달라도 알려진 값이 상충하거나 귀속·상태·참조가 다르면 거부한다. 외부 검토 명령만 호출 행에 예약 관계 `review_claim`을 만들 수 있다. Claude 자동 관측과 PM 수동 입력은 [호스트 호출 식별과 외부 검토 연결](AGENT-CALL.md#호스트의-팀-구성원-호출)에 따라 같은 시도 ID와 기록된 시각을 사용한다. 같은 값에 대해서는 실제 요청·호스트 보고·도구 측정을 PM 기록보다 우선한다. `ref`는 범위 안에 있는 기존 일반 파일의 상대 경로다. 비밀·세션 식별자·프롬프트·응답 원문은 입력에서 빼고 필요한 결과만 `ref`로 연결한다. 쓰기 잠금은 수행 프로세스의 종료가 확인된 경우에만 회수한다. 확인할 수 없는 잠금은 남기고 `calls/.write.local.json`의 진단과 재시도 안내를 표시한다.
+실제 시도별로 서로 다른 32~64자리 소문자 16진 ID를 쓰고 같은 시도 재기록·보강에는 동일한 ID와 처음의 시작 시각을 쓴다. `route`는 p, acp, chain, verify, native, manual 중 하나다. `status`는 unknown, completed, failed, interrupted 중 하나이고 `reason`과 `replacement_reason`에는 정해진 오류 코드만 받을 수 있다. 측정 출처는 unknown(미확인), requested(요청), pm(PM 기록), tool(도구 측정), host(호스트 보고)다. 출처가 달라도 알려진 값이 상충하거나 귀속·상태·참조가 다르면 거부한다. 외부 검토 명령만 호출 행에 예약 관계 `review_claim`을 만들 수 있다. 선택 필드 `definition`(64자리 소문자 16진)은 `--call-agent`로 구성원 정의를 실제로 적재한 `agent run`·`verify`만 쓴다. PM 입력은 같은 ID에 기록된 값을 그대로 반복할 수는 있지만 새로 넣거나 바꾸지 못한다. Claude 자동 관측과 PM 수동 입력은 [호스트 호출 식별과 외부 검토 연결](AGENT-CALL.md#호스트의-팀-구성원-호출)에 따라 같은 시도 ID와 기록된 시각을 사용한다. 같은 값에 대해서는 실제 요청·호스트 보고·도구 측정을 PM 기록보다 우선한다. `ref`는 범위 안에 있는 기존 일반 파일의 상대 경로다. 비밀·세션 식별자·프롬프트·응답 원문은 입력에서 빼고 필요한 결과만 `ref`로 연결한다. 쓰기 잠금은 수행 프로세스의 종료가 확인된 경우에만 회수한다. 확인할 수 없는 잠금은 남기고 `calls/.write.local.json`의 진단과 재시도 안내를 표시한다.
 
 ## 선언 명령과 커밋 게이트
 
diff --git a/skills/pace-project-dev/references/coordinator.md b/skills/pace-project-dev/references/coordinator.md
index 081aa44..b3ee3b7 100644
--- a/skills/pace-project-dev/references/coordinator.md
+++ b/skills/pace-project-dev/references/coordinator.md
@@ -31,7 +31,7 @@ Orca 명령의 세부(버전에 맞는 안내)는 `orca skills get orchestration
 
 [B](decision-rights.md#b-허브의-장애-대응)의 재현·원인 판별, 백로그 검토의 조기·소진, 워크트리에서 인계받은 공동 시도에 실제 `pace-troubleshooter`를 배정한다. 목표·실패 원문·실험 조건·변경을 준다. 허브가 반환과 [A](decision-rights.md#a-결정-주체)의 영향을 대조해 결정하고, 구현자 또는 백로그 기획자가 적용하고 독립 검토자가 재검증한다. 단계별 일반 예산(전체 1회와 범위 재검토 1회) 및 뒤 공동 시도 2회의 허용은 원장을 따르고, 각 공동 시도에서 원인을 대조하는 전문 호출은 한 번이다. 필요한 구조 수정·확인은 끝까지 수행하고 근거와 회차를 사후 보고한다. 한도만으로 별도 승인 요청을 만들지 않는다.
 
-워크트리에서 받은 `upper_review`는 남은 공동 시도·수정 확인 횟수와 관계없이 먼저 처리한다. 실패 원문·진단 기록·바뀐 줄, 상위 목적과 owner 원문, 현재 TASK·브리프·설계, 백로그 해석과 출처를 대조한다. 작성자·작업자와 분리된 새 맥락에서 [지정 모델과 노력값의 문제 해결자](../../../docs/TEAM.md#문제-해결자-호출과-실제-적용)를 한 번 부른다. 대조한 상위 목적·owner 원문·계약·설계·백로그 해석과 출처·검토 원장·진단·바뀐 줄을 호출 입력으로 제공한다. 계약이나 설계가 상위 목적과 맞는지, owner 근거 없이 상태와 장치가 누적됐는지 평가하는 범위를 준다. 두 번째 `upper_review`는 계약·백로그 자체를 다시 대조한다.
+워크트리에서 받은 `upper_review`는 남은 공동 시도·수정 확인 횟수와 관계없이 먼저 처리한다. 실패 원문·진단 기록·바뀐 줄, 상위 목적과 owner 원문, 현재 TASK·브리프·설계, 백로그 해석과 출처를 대조한다. 작성자·작업자와 분리된 새 맥락에서 [지정 모델과 노력값의 문제 해결자](../../../docs/TEAM.md#문제-해결자-호출과-실제-적용)를 한 번 부른다 — 저장소 팀에 그 구성원이 있으면 `pace agent run --agent <다른 제공자> --mode p --prompt-file <요청> --call-agent pace-troubleshooter --call-scope …` 한 줄이고, 그 원장 행이 아래 `call_ref`다. 프로젝트·태스크 범위의 호출은 항상 그 소유 worktree를 실행 위치로 부른다(그 위치에서 호출하거나 `--cwd <소유 worktree>`). 대조한 상위 목적·owner 원문·계약·설계·백로그 해석과 출처·검토 원장·진단·바뀐 줄을 호출 입력으로 제공한다. 계약이나 설계가 상위 목적과 맞는지, owner 근거 없이 상태와 장치가 누적됐는지 평가하는 범위를 준다. 두 번째 `upper_review`는 계약·백로그 자체를 다시 대조한다.
 
 `pace agent review-note --upper-review --target … --summary … --file <근거 JSON>`으로 같은 실패 지문 및 전문가 원문을 잇는다. 근거에 현재 `trigger`, `slot`, `target`, `hash`, 호출자·작성자와 다른 `reviewer`, `author`, `worker`, 실제 `provider`, 별개의 `context`, `cross`, `analysis`를 둔다. `cross: false`이면 `cross_unavailable`의 실제 사유를 쓰고 슬롯 2에는 `contract`·`backlog` 대조도 둔다. `call_ref`가 `ledger`(`calls/log.jsonl`), 동일 행 `id`, `receipt` 경로를 가리키게 한다. receipt는 호출 `ref`의 caller·기회·반환 근거다. 실제 모델·effort는 이 호출 원장에서 확인한다. 세션 원문 ID와 비밀은 남기지 않는다.
 
diff --git a/skills/pace-project-dev/references/reviewer.md b/skills/pace-project-dev/references/reviewer.md
index 2cc6438..6aa9adc 100644
--- a/skills/pace-project-dev/references/reviewer.md
+++ b/skills/pace-project-dev/references/reviewer.md
@@ -14,7 +14,7 @@
 
 ## 사전 검토 이력 보존
 
-넘기는 시점의 TASK와 원문을 연결한다. `verify`나 [외부 검토의 고정 및 사전 검토 기록](../../../docs/AGENT-CALL.md#외부-검토의-고정-및-사전-검토-기록)을 사용한다. 새 판정은 새 시도로 남기고 실패·미실행 증거도 보존한다.
+넘기는 시점의 TASK와 원문을 연결한다. 저장소 팀에 reviewer 구성원이 있으면 항상 `verify`에 `--call-agent <reviewer>`를 넘겨 그 정의 본문과 등급 model·effort를 싣는다. 프로젝트·태스크 범위의 호출은 항상 그 소유 worktree를 실행 위치로 부른다. `verify`나 [외부 검토의 고정 및 사전 검토 기록](../../../docs/AGENT-CALL.md#외부-검토의-고정-및-사전-검토-기록)을 사용한다. 새 판정은 새 시도로 남기고 실패·미실행 증거도 보존한다.
 
 ## 구현 전 TASK 검토
 
@@ -24,7 +24,7 @@
 
 ## 관점
 
-- 구현 후에는 **이 변경을 내보내도 되는가?** 배정은 [태스크 단계](task-steps.md) 4단계를 따른다. diff 전체에 세 묶음 12항목을 답한다 — 경계(`boundary`) RA-1~4, 상태(`state`) RB-1~4, 흐름(`flow`) RC-1~4(항목 문구는 `verify`가 요청한다). 항목마다 `defect`(그 항목 ID를 `criterion`으로 단 위치 있는 질문 안 지적), `none`(따라가 본 경로), `not_applicable`(이유) 중 하나로 답한다. 관측이 비었거나 상태 이름만 있거나 defect에 위치 있는 지적이 없으면 미확인(unknown)이다. 실행 증거가 없다는 이유로는 미확인이 되지 않는다 — 실행 증거·결과 문서 대조는 tester 몫이다.
+- 구현 후에는 **이 변경을 내보내도 되는가?** 배정은 [태스크 단계](task-steps.md) 4단계를 따른다. 저장소 팀에 reviewer 구성원이 있으면 항상 `--call-agent <reviewer>`로 `verify`를 부른다(대상은 태스크의 `evidence/post-review-diff.md`, 실행 위치는 항상 그 소유 worktree). diff 전체에 세 묶음 12항목을 답한다 — 경계(`boundary`) RA-1~4, 상태(`state`) RB-1~4, 흐름(`flow`) RC-1~4(항목 문구는 `verify`가 요청한다). 항목마다 `defect`(그 항목 ID를 `criterion`으로 단 위치 있는 질문 안 지적), `none`(따라가 본 경로), `not_applicable`(이유) 중 하나로 답한다. 관측이 비었거나 상태 이름만 있거나 defect에 위치 있는 지적이 없으면 미확인(unknown)이다. 실행 증거가 없다는 이유로는 미확인이 되지 않는다 — 실행 증거·결과 문서 대조는 tester 몫이다.
 - 구현 후 reviewer는 기준 재판정·계획 타당성을 보지 않는다(질문 밖 note). 그 부류는 사전 검토가 맡으므로 사전 검토가 놓친 기준 결함은 구현 후에 잡히지 않을 수 있다.
 - 백로그는 **이 백로그로 프로젝트에 착수하면 owner에게 다시 묻지 않고 합의한 목표까지 갈 수 있는가?** 준비된 목표·순서·근거와 남은 결정을 확인한다.
 - 의도나 검토자 권한으로 증명하지 않는다. 실행 결과, 재현 위치, 확인한 관측과 근거의 한계를 기록한다.
diff --git a/skills/pace-project-dev/references/task-steps.md b/skills/pace-project-dev/references/task-steps.md
index 620ece7..8dead90 100644
--- a/skills/pace-project-dev/references/task-steps.md
+++ b/skills/pace-project-dev/references/task-steps.md
@@ -10,8 +10,8 @@
 3. **구현** — 사전 검토 통과 뒤 계약을 구현한다. 변경이 허가 경계를 넘으면 검토를 다시 받는다.
 
 4. **테스트** — 선언 검사와 E2E를 수행한다. 구현 후 배정의 정의는 이 절 하나다.
-   - **tester**는 모든 태스크에서 새 맥락으로 돈다([tester.md](tester.md)).
-   - **reviewer**는 TASK의 `구현 후 reviewer`가 `필요`이거나, `생략`이어도 PM이 구현 diff를 보고 필요하다고 판단하면 부른다. 부른 이유 또는 `reviewer 생략 — 이유`를 TASK-CLOSE에 적는다. 도구는 TASK 값으로 막거나 열지 않는다. reviewer는 tester가 통과시킨 diff에만 부르고 구현 diff만 넘긴다 — 결과 문서·증거 대조는 tester 몫이다. 매 호출 세 묶음 12항목 전체를 묻는다([reviewer.md](reviewer.md#관점)).
+   - **tester**는 모든 태스크에서 새 맥락으로 돈다([tester.md](tester.md)). 프로젝트·태스크 범위의 호출은 항상 그 소유 worktree를 실행 위치로 부른다. 저장소 팀에 그 구성원이 있으면 tester는 `pace agent run --agent <다른 제공자> --mode p --write --call-agent <tester> --call-scope …`로 부르고, 1단계 요청 → 판단 회수 → 2단계 요청을 각각 같은 `--call-agent`로 부른다([tester.md](tester.md)).
+   - **reviewer**는 TASK의 `구현 후 reviewer`가 `필요`이거나, `생략`이어도 PM이 구현 diff를 보고 필요하다고 판단하면 부른다. 부른 이유 또는 `reviewer 생략 — 이유`를 TASK-CLOSE에 적는다. 도구는 TASK 값으로 막거나 열지 않는다. 저장소 팀에 reviewer 구성원이 있으면 항상 `--call-agent <reviewer>`로 `verify`를 부른다([reviewer.md](reviewer.md#관점)). reviewer는 tester가 통과시킨 diff에만 부르고 구현 diff만 넘긴다 — 결과 문서·증거 대조는 tester 몫이다. 매 호출 세 묶음 12항목 전체를 묻는다([reviewer.md](reviewer.md#관점)).
    - **재호출**: 직전 reviewer 판정이 pass가 아니거나 tester 통과 뒤 수정 diff가 생겼으면 reviewer를 다시 부른다. 수정 diff는 tester를 통과한 뒤에 넘긴다. 예외: 직전 reviewer가 pass이고 수정 diff가 화면 문구·제품 문서만 고쳤으며 그 diff에 경계·상태·흐름(A·B·C) 사실 질문을 적용한 답이 모두 "아니오"면 tester만 다시 본다(판단과 답을 TASK-CLOSE에 적는다). 스킬·참조 문서(`skills/**`, `docs/**`의 절차·권한·게이트 문서)는 에이전트의 흐름 규칙이라 이 예외에 들지 않는다. 예산 소진이나 헝크 없는 diff(모드·이름만)로 도구가 재호출을 거부하면 [반복 실패](reviewer.md#태스크와-백로그의-수정-확인과-상위-검토) 절차대로 허브에 인계한다.
    - **시각 기록(필수)**: TASK-CLOSE `## 리뷰`에 tester와(불렀으면) reviewer의 회차마다 `요청 시각`(PM 검증 요청)과 `회수 시각`(판정 결과 수신 — 배정 시작 회신이 아니다)을 반드시 적는다. 시각은 `date` 출력이나 같은 사건의 `log.jsonl` 행 `ts`에서 옮기고, 검토 원장 `call`·`review` 행이나 커밋 시각으로 대신하지 않는다.
    실패를 고친 뒤 위 순서로 다시 확인하고 [반복 실패](reviewer.md#반복-실패-진단과-사용자-결정)의 도구 상태를 따른다. should_fix는 반영하거나 이유를 기록한다. 질문 밖 note의 인계는 남긴 것에 적는다. TASK-CLOSE의 리뷰 절에는 시도별 판정과 교본 대조를 남긴다.
diff --git a/skills/pace-project-dev/references/tester.md b/skills/pace-project-dev/references/tester.md
index e7acc28..32088dc 100644
--- a/skills/pace-project-dev/references/tester.md
+++ b/skills/pace-project-dev/references/tester.md
@@ -2,7 +2,7 @@
 
 구현한 세션과 **다른 새 맥락**에서 한 번 판정한다. 작업본을 고치지 않는다 — 검출력을 보려고 구현을 바꿔 볼 때는 임시 사본에서. 불확실하면 실패다.
 
-tester는 TASK 기준 `T-n` 충족의 판정 주체이고 모든 태스크에서 돈다(배정·재호출은 [태스크 단계](task-steps.md) 4단계). 바이너리처럼 읽을 수 없는 자료는 실행하거나 텍스트로 변환한 자료로 대조한다.
+tester는 TASK 기준 `T-n` 충족의 판정 주체이고 모든 태스크에서 돈다(배정·재호출은 [태스크 단계](task-steps.md) 4단계). 프로젝트·태스크 범위의 호출은 항상 그 소유 worktree를 실행 위치로 부른다 — tester도 항상 검사 대상 태스크의 소유 worktree에서 부른다. 저장소 팀에 tester 구성원이 있으면 `pace agent run --agent <다른 제공자> --mode p --write --prompt-file <요청> --call-agent <tester> --call-scope <P###> --call-task <T##>`로 부른다 — 정의 본문과 등급 model·effort가 실리고 원장에 지문이 남는다. 호출은 항상 [goal-review.md](goal-review.md) 순서다: 1단계 요청 → 판단 회수 → 2단계 요청(1단계 원문·출처 포함)을 각각 같은 `--call-agent`로 부른다. `--write`는 시험이 임시 폴더를 만들기 때문이다. 바이너리처럼 읽을 수 없는 자료는 실행하거나 텍스트로 변환한 자료로 대조한다.
 
 ## 넘길 것
 
diff --git a/skills/pace-project-dev/references/tools.md b/skills/pace-project-dev/references/tools.md
index c89196c..cde3574 100644
--- a/skills/pace-project-dev/references/tools.md
+++ b/skills/pace-project-dev/references/tools.md
@@ -32,8 +32,9 @@
 ## reviewer 호출 옵션과 한계
 
 - 호스트의 새 세션·Orca 호출은 해당 호스트가 노출한 모델·effort 옵션과 기본값을 따른다. `pace worker` 설정이나 `project start`의 작업자 설정이 reviewer에 자동 적용된다고 가정하지 않는다. 실제 사용한 도구·설정·보고된 제공자를 확인한다.
-- `pace agent run --mode p`는 Claude와 Codex에 `--model`, `--effort`를 전달한다. 생략하면 PACE은 값을 지정하지 않고 실행 도구의 기본값을 쓴다. Codex p는 사용자 설정을 무시한다. Claude p의 `--resume`은 지원하지만 Codex p의 resume는 지원하지 않아 오류다. 호스트 세션 재개 가능 여부는 별도로 확인한다.
-- `pace agent verify`는 `--model`을 받지만 `--effort`는 받지 않는다 (`src/cli.ts`, `src/agent/verify.ts`). 생략 시 모델은 실행 도구 기본값이다. 원장의 직전 fail 원문·바뀐 줄로 자동 재검토한다. escalation 신호·종료 16의 단계와 기록은 [반복 실패](reviewer.md#반복-실패-진단과-사용자-결정), 결정 주체와 미실행 안내는 [결정 권한 정본](decision-rights.md)을 따른다. 교차 제공자는 결과의 실제 제공자 또는 보고된 모델로 확인한다. B1의 `--allow-same-provider` 대체 결과는 `cross: false`다. 양쪽 모두 미실행이면 관문을 보류하고 허브와 검토를 복구한다. 생략·완화나 증거 공백을 안고 진행하는 조치는 A-3으로 owner에게 묻는다.
+- `pace agent run --mode p`는 Claude와 Codex에 `--model`, `--effort`를 전달한다. `--call-agent <구성원>`을 주면 그 구성원의 정의 본문과 등급 model·effort를 싣고 명시값이 필드별로 이긴다. 둘 다 없으면 PACE은 값을 지정하지 않고 실행 도구의 기본값을 쓴다. Codex p는 사용자 설정을 무시한다. Claude p의 `--resume`은 지원하지만 Codex p의 resume는 지원하지 않아 오류다. 호스트 세션 재개 가능 여부는 별도로 확인한다.
+- 프로젝트·태스크 범위의 호출은 항상 그 소유 worktree를 실행 위치로 부른다(그 위치에서 호출하거나 `--cwd <소유 worktree>`) — 실행기는 실행 위치의 파일을 본다.
+- `pace agent verify`는 `--model`을 받지만 `--effort`는 받지 않는다 (`src/cli.ts`, `src/agent/verify.ts`). `--call-agent <reviewer>`를 주면 그 구성원의 등급 model·effort와 정의 본문을 싣는다(`--model`이 model만 이긴다). 둘 다 없으면 실행 도구 기본값이다. 원장의 직전 fail 원문·바뀐 줄로 자동 재검토한다. escalation 신호·종료 16의 단계와 기록은 [반복 실패](reviewer.md#반복-실패-진단과-사용자-결정), 결정 주체와 미실행 안내는 [결정 권한 정본](decision-rights.md)을 따른다. 교차 제공자는 결과의 실제 제공자 또는 보고된 모델로 확인한다. B1의 `--allow-same-provider` 대체 결과는 `cross: false`다. 양쪽 모두 미실행이면 관문을 보류하고 허브와 검토를 복구한다. 생략·완화나 증거 공백을 안고 진행하는 조치는 A-3으로 owner에게 묻는다.
 
 ## SKILL.md에서 옮긴 문장
 
diff --git a/src/agent/call-context.ts b/src/agent/call-context.ts
index 2c60bb5..366e042 100644
--- a/src/agent/call-context.ts
+++ b/src/agent/call-context.ts
@@ -1,11 +1,12 @@
 import { randomBytes } from "node:crypto";
 import { lstatSync, readdirSync, readFileSync, realpathSync } from "node:fs";
 import { dirname, join, relative, sep } from "node:path";
-import { AgentError, type AgentAttempt } from "./contract.ts";
+import { AgentError, validateRequest, type AgentAttempt, type AgentName, type AgentRequest, type Executor } from "./contract.ts";
 import { AgentCallError, callIdentifier, recordAgentCall, unknownCallValue, type AgentCall, type CallRoute, type CallTarget, type CallValue } from "../project/agent-calls.ts";
 import { findProject, openRepo, statsRepo, type Repo } from "../project/harness.ts";
 import { validTeamName } from "../team/model.ts";
-import { safeTeamPath } from "../team/store.ts";
+import { loadTeamMember, safeTeamPath } from "../team/store.ts";
+import { resolveTeamSettings, type TeamExecutionSettings } from "../core/worker-tiers.ts";
 
 const projectId = /^P\d{3}$/;
 const backlogId = /^BL\d{6}_\d{2}$/;
@@ -68,10 +69,61 @@ export function automaticCallTarget(cwd: string, scope?: string, task?: string,
   }
 }
 
-export function requireCallAgent(value: string | undefined, target: CallTarget | undefined): void {
-  if (value !== undefined && (!validTeamName(value) || !target)) {
-    throw new AgentError("invalid_request", "--call-agent에는 호출 범위와 유효한 팀 구성원 이름이 필요하다", { started: false });
+/** A team member resolved for one call: the definition actually loaded and the tier settings per engine. */
+export interface CallAgent {
+  name: string;
+  /** SHA256 of the LF-normalised definition — the same value as the start fingerprint. */
+  hash: string;
+  /** Definition body after the frontmatter. */
+  body: string;
+  settings: Record<AgentName, TeamExecutionSettings>;
+}
+
+function rejectCall(message: string): never {
+  throw new AgentError("invalid_request", message, { started: false });
+}
+
+/**
+ * `--call-agent` applies a member, not a label: the scope's working-tree team source is read strictly once
+ * (body and fingerprint from the same parse) and the tier settings are resolved before anything runs.
+ */
+export function resolveCallAgent(value: string | undefined, target: CallTarget | undefined): CallAgent | undefined {
+  if (value === undefined) return undefined;
+  if (!validTeamName(value) || !target) rejectCall("--call-agent에는 호출 범위와 유효한 팀 구성원 이름이 필요하다");
+  try {
+    const member = loadTeamMember(target.root, value);
+    return { name: member.name, hash: member.hash, body: member.body,
+      settings: { claude: resolveTeamSettings("claude", member.tier), codex: resolveTeamSettings("codex", member.tier) } };
+  } catch (error) {
+    const detail = error instanceof Error ? error.message : String(error);
+    return rejectCall(`--call-agent ${value}: 저장소 팀 원본에서 구성원 정의나 등급 설정을 읽지 못했다(${detail}). 팀 구성원 이름을 확인하거나 --call-agent 없이 실행한다`);
+  }
+}
+
+/** Body first, then the request; a body without a final newline still gets one blank line. */
+export function withDefinition(body: string, prompt: string): string {
+  return `${body}${body.endsWith("\n") ? "\n" : "\n\n"}${prompt}`;
+}
+
+/** The member's tier for this engine; an engine that cannot carry effort would leave an unapplied definition on record. */
+export function memberSettings(agent: CallAgent, executor: Executor): TeamExecutionSettings {
+  if (!executor.capabilities.effort || !executor.capabilities.models) {
+    rejectCall(`--call-agent는 model·effort를 실을 수 있는 실행기에서만 쓴다(${executor.agent}/${executor.mode}는 지원하지 않는다). 대안: --agent claude|codex --mode p --call-agent ${agent.name}`);
   }
+  return agent.settings[executor.agent];
+}
+
+/** `agent run`: explicit --model/--effort win per field; the body is the system prompt where supported, else prefixed. */
+export function memberRequest(request: AgentRequest, executor: Executor, agent: CallAgent): AgentRequest {
+  const tier = memberSettings(agent, executor);
+  const system = executor.capabilities.systemPrompt;
+  return validateRequest({
+    ...request,
+    prompt: system ? request.prompt : withDefinition(agent.body, request.prompt),
+    systemPrompt: system ? agent.body : undefined,
+    model: request.model ?? tier.model,
+    effort: request.effort ?? tier.effort,
+  });
 }
 
 function identifier(value: string | null | undefined, source: "requested" | "host"): CallValue<string> {
@@ -82,7 +134,7 @@ function amount(value: number | null | undefined): CallValue<number> {
   return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? { value, source: "tool" } : unknownCallValue;
 }
 
-export function observedAgentCall(target: CallTarget, attempt: AgentAttempt, route: CallRoute, callAgent?: string, replacement: string | null = null): AgentCall {
+export function observedAgentCall(target: CallTarget, attempt: AgentAttempt, route: CallRoute, callAgent?: string, replacement: string | null = null, definition?: string): AgentCall {
   const { agent, error, at, usage } = attempt;
   return {
     version: 1, id: randomBytes(16).toString("hex"), at, task: target.task, agent: callAgent ?? agent,
@@ -94,11 +146,12 @@ export function observedAgentCall(target: CallTarget, attempt: AgentAttempt, rou
     duration_ms: amount(attempt.durationMs),
     tokens: { input: amount(usage?.input_tokens), output: attempt.totalTokens === null ? amount(usage?.output_tokens) : unknownCallValue, total: amount(attempt.totalTokens) },
     ref: null,
+    ...(definition ? { definition } : {}),
   };
 }
 
 export function tryRecordCall(target: CallTarget, call: AgentCall): boolean {
-  try { recordAgentCall(target, call); return true; }
+  try { recordAgentCall(target, call, { applyDefinition: true }); return true; }
   catch (error) {
     const detail = error instanceof AgentCallError ? ` (${error.message})` : "";
     process.stderr.write(`pace: 경고: 에이전트 호출 기록에 실패했다${detail}. 호출·검토 결과는 계속 반환한다.\n`);
diff --git a/src/agent/verify-cli.ts b/src/agent/verify-cli.ts
index 1cee214..ae3523b 100644
--- a/src/agent/verify-cli.ts
+++ b/src/agent/verify-cli.ts
@@ -4,7 +4,7 @@ import { basename, dirname, join, relative, resolve, sep } from "node:path";
 import { parseArgs } from "node:util";
 import { approvedTaskEdit, proofScopeIssues, reviewerLineIssues, reviewHash } from "../project/pre-review.ts";
 import { AgentError, errorCodes, errorPayload, type Executor } from "./contract.ts";
-import { automaticCallTarget, callCancellation, observedAgentCall, requireCallAgent, tryRecordCall } from "./call-context.ts";
+import { automaticCallTarget, callCancellation, observedAgentCall, resolveCallAgent, tryRecordCall } from "./call-context.ts";
 import type { AgentCall } from "../project/agent-calls.ts";
 import {
   acquireLock, appendLedger, escalationNext, fixedReviewPath, LAYERS, LedgerError, ledgerPath, lockPath, nextRecordName, orphanRecords, parseVerdict, readLedger, RECORDS_DIR, RECOVERY_LOCK_FILE, reviewStage,
@@ -291,7 +291,7 @@ export async function verifyCommand(args: string[], deps: VerifyCliDeps): Promis
     if (author !== "claude" && author !== "codex") throw new AgentError("invalid_request", "--author-agent는 claude|codex");
     const target = realTarget(req(values.target, VERIFY_USAGE));
     const callTarget = automaticCallTarget(values.cwd ?? process.cwd(), undefined, undefined, target);
-    requireCallAgent(values["call-agent"], callTarget);
+    const member = resolveCallAgent(values["call-agent"], callTarget);
     const purpose = values["purpose-file"] ? readFileSync(values["purpose-file"], "utf8") : req(values.purpose, VERIFY_USAGE);
     const requestedKind = values.kind ?? "goal";
     if (requestedKind !== "goal" && requestedKind !== "task") throw new AgentError("invalid_request", "--kind는 goal|task");
@@ -405,10 +405,10 @@ export async function verifyCommand(args: string[], deps: VerifyCliDeps): Promis
         authorAgent: author, authorProvider: values["author-provider"] as "anthropic" | "openai" | undefined,
         purpose, artifact, artifactName: target,
         cwd: values.cwd ?? process.cwd(), timeoutMs: timeout === undefined ? undefined : Number(timeout),
-        allowSameProvider: values["allow-same-provider"], model: values.model, executors: deps.executors(),
+        allowSameProvider: values["allow-same-provider"], model: values.model, executors: deps.executors(), member,
         signal: cancellation?.signal,
         observeAttempt: callTarget && ((attempt, replacement) => {
-          const observation = observedAgentCall(callTarget, attempt, "verify", values["call-agent"], replacement);
+          const observation = observedAgentCall(callTarget, attempt, "verify", values["call-agent"], replacement, member?.hash);
           observations.push(observation);
           tryRecordCall(callTarget, observation);
         }),
diff --git a/src/agent/verify.ts b/src/agent/verify.ts
index 3e0816a..7280cd2 100644
--- a/src/agent/verify.ts
+++ b/src/agent/verify.ts
@@ -3,6 +3,7 @@ import { taskFormat } from "../project/pre-review.ts";
 import type { BudgetStage } from "./review-budget.ts";
 import { reviewQuestionPrompt } from "./structured-review.ts";
 import type { ReviewCriterion } from "./review-criteria.ts";
+import { memberSettings, withDefinition, type CallAgent } from "./call-context.ts";
 
 // 교차 검증: 작성자와 다른 제공자의 에이전트가 산출물을 읽기 전용 -p로 독립 검토한다.
 // 다른 제공자 미실행 시 B1에 따라 같은 제공자 새 세션으로 대체하고 사유와 cross: false를 기록한다.
@@ -35,6 +36,8 @@ export interface VerifyOptions {
   /** 재검토(P007): 원장이 고른 기준점 검토의 원문과 그때→지금 대상의 바뀐 줄 */
   rereview?: Rereview;
   executors: Executor[];
+  /** `--call-agent`: the member definition goes before the tool prompt and its tier model·effort go to every attempt. */
+  member?: CallAgent;
   signal?: AbortSignal;
   observeAttempt?: (attempt: AgentAttempt, replacement: string | null) => void;
 }
@@ -156,7 +159,9 @@ export async function crossVerify(options: VerifyOptions): Promise<VerifyOutcome
     let observed: AgentAttempt | undefined;
     let replacement: string | null = null;
     try {
-      const result = await runAgent(executor, { agent: executor.agent, mode: "p", prompt, cwd: options.cwd, access: "read-only", timeoutMs: options.timeoutMs, model: options.model },
+      const tier = options.member && memberSettings(options.member, executor);
+      const result = await runAgent(executor, { agent: executor.agent, mode: "p", prompt: options.member ? withDefinition(options.member.body, prompt) : prompt,
+        cwd: options.cwd, access: "read-only", timeoutMs: options.timeoutMs, model: options.model ?? tier?.model, effort: tier?.effort },
         options.signal && { signal: options.signal }, options.observeAttempt && ((observation) => { observed = observation; }));
       // 제공자는 결과의 확인 출처로 판별한다 — 보고된 모델이 작성자 제공자면 교차로 인정하지 않는다
       if (cross) {
diff --git a/src/cli.ts b/src/cli.ts
index f1ac1f2..3e6f0b7 100644
--- a/src/cli.ts
+++ b/src/cli.ts
@@ -25,7 +25,7 @@ import { checkHandoffFile } from "./intent/handoff.ts";
 import { renderDocs, verifyDocs, writeExamples, type Check } from "./intent/plan.ts";
 import { createPreview, verifyPreview } from "./intent/preview.ts";
 import { AgentError, errorPayload, runAgent, validateRequest } from "./agent/contract.ts";
-import { automaticCallTarget, callCancellation, namedCallTarget, observedAgentCall, requireCallAgent, tryRecordCall } from "./agent/call-context.ts";
+import { automaticCallTarget, callCancellation, memberRequest, namedCallTarget, observedAgentCall, resolveCallAgent, tryRecordCall } from "./agent/call-context.ts";
 import { agentCallHookCommand, rememberNativeCallScope } from "./agent/call-hook.ts";
 import { allExecutors, findExecutor } from "./agent/registry.ts";
 import { ChainConfigError, checkChain, defaultChainFile, fileCooldownStore, loadChainConfig, outcomeExitCode, resolveChain, runChain } from "./agent/chain.ts";
@@ -1009,24 +1009,28 @@ async function agentCommand(args: string[]): Promise<number> {
   if (values["chain-file"] !== undefined && values.chain === undefined) throw new UsageError("--chain-file은 --chain과 함께 쓴다");
   if (values.chain !== undefined) return agentChainRun(values);
   try {
+    if (values["system-prompt-file"] !== undefined && values["call-agent"] !== undefined) {
+      throw new AgentError("invalid_request", "--system-prompt-file은 --call-agent와 함께 쓸 수 없다 — --call-agent가 구성원 정의 본문을 싣는다. 대안: --system-prompt-file 없이 --call-agent <구성원>, 또는 --call-agent 없이 --system-prompt-file", { started: false });
+    }
     const promptFile = str(values["prompt-file"]);
     const sysFile = str(values["system-prompt-file"]);
     const prompt = promptFile ? readFileSync(promptFile, "utf8") : await readStdin(0);
     const timeout = str(values["timeout-ms"]);
-    const request = validateRequest({
+    const input = validateRequest({
       agent: str(values.agent), mode: str(values.mode), prompt, cwd: str(values.cwd) ?? process.cwd(),
       systemPrompt: sysFile ? readFileSync(sysFile, "utf8") : undefined,
       model: str(values.model), effort: str(values.effort), access: values.write ? "write" : "read-only",
       timeoutMs: timeout === undefined ? undefined : Number(timeout), resume: str(values.resume), rawDir: str(values["raw-dir"]),
     });
-    const executor = findExecutor(request.agent, request.mode);
-    if (!executor) throw new AgentError("executor_unavailable", `${request.agent}/${request.mode} 실행기가 아직 없다`);
-    const target = automaticCallTarget(request.cwd, values["call-scope"], values["call-task"]);
-    requireCallAgent(values["call-agent"], target);
+    const executor = findExecutor(input.agent, input.mode);
+    if (!executor) throw new AgentError("executor_unavailable", `${input.agent}/${input.mode} 실행기가 아직 없다`);
+    const target = automaticCallTarget(input.cwd, values["call-scope"], values["call-task"]);
+    const member = resolveCallAgent(values["call-agent"], target);
+    const request = member ? memberRequest(input, executor, member) : input;
     const cancellation = target && callCancellation();
     try {
       const result = await runAgent(executor, request, cancellation && { signal: cancellation.signal }, target && ((attempt) => {
-        tryRecordCall(target, observedAgentCall(target, attempt, request.mode, values["call-agent"]));
+        tryRecordCall(target, observedAgentCall(target, attempt, request.mode, values["call-agent"], null, member?.hash));
       }));
       process.stdout.write(JSON.stringify(result, null, 2) + "\n");
     } finally { cancellation?.release(); }
@@ -1099,6 +1103,9 @@ async function agentSetup(args: string[]): Promise<number> {
 async function agentChainRun(values: { chain?: string; "chain-file"?: string; "prompt-file"?: string; cwd?: string; write?: boolean; "timeout-ms"?: string; "raw-dir"?: string;
   "call-scope"?: string; "call-task"?: string; "call-agent"?: string }): Promise<number> {
   try {
+    if (values["call-agent"] !== undefined) {
+      throw new AgentError("invalid_request", "--chain은 --call-agent와 함께 쓸 수 없다 — 체인 단계마다 도구·effort를 따로 정해 구성원 등급을 적용할 수 없다. 대안: pace agent run --agent claude|codex --mode p --call-agent <구성원>", { started: false });
+    }
     const home = paceHome();
     let file = str(values["chain-file"]);
     if (!file) {
@@ -1114,7 +1121,6 @@ async function agentChainRun(values: { chain?: string; "chain-file"?: string; "p
     const timeout = str(values["timeout-ms"]);
     const cwd = str(values.cwd) ?? process.cwd();
     const target = automaticCallTarget(cwd, values["call-scope"], values["call-task"]);
-    requireCallAgent(values["call-agent"], target);
     const cancellation = target && callCancellation();
     let outcome: Awaited<ReturnType<typeof runChain>>;
     try {
@@ -1124,7 +1130,7 @@ async function agentChainRun(values: { chain?: string; "chain-file"?: string; "p
       }, { find: findExecutor, cooldowns: fileCooldownStore(join(home, "agent-cooldowns.json")), limitPatterns: config.limitPatterns,
         signal: cancellation?.signal, observeAttempt: target && ((attempt, step) => {
           const reason = step.outcome === "fallback" ? step.reason : null;
-          tryRecordCall(target, observedAgentCall(target, attempt, "chain", values["call-agent"], reason));
+          tryRecordCall(target, observedAgentCall(target, attempt, "chain", undefined, reason));
         }) });
     } finally {
       cancellation?.release();
diff --git a/src/project/agent-calls.ts b/src/project/agent-calls.ts
index 1c14a30..00884e2 100644
--- a/src/project/agent-calls.ts
+++ b/src/project/agent-calls.ts
@@ -1,5 +1,5 @@
 import { closeSync, fstatSync, lstatSync, mkdirSync, openSync, unlinkSync, writeFileSync } from "node:fs";
-import { dirname, join } from "node:path";
+import { dirname, join, resolve } from "node:path";
 import { writeFileAtomic } from "../core/fsutil.ts";
 import { inputHash, InputSnapshotError, type InputTrace } from "../core/input-snapshot.ts";
 import { validTeamName } from "../team/model.ts";
@@ -42,6 +42,8 @@ export interface AgentCall {
   tokens: { input: CallValue<number>; output: CallValue<number>; total: CallValue<number> };
   ref: string | null;
   review_claim?: string;
+  /** SHA256 of the member definition the tool actually loaded for this call (`--call-agent`). */
+  definition?: string;
 }
 
 export class AgentCallError extends Error {}
@@ -78,8 +80,9 @@ function checkedRef(value: unknown): value is string | null {
 export function parseAgentCall(input: unknown): AgentCall {
   const keys = ["version", "id", "at", "task", "agent", "engine", "route", "status", "reason", "replacement_reason", "model", "effort", "duration_ms", "tokens", "ref"];
   if (input && typeof input === "object" && Object.hasOwn(input, "review_claim")) keys.push("review_claim");
+  if (input && typeof input === "object" && Object.hasOwn(input, "definition")) keys.push("definition");
   const raw = exact(input, keys);
-  const { version, id, at, task, agent, engine, route, status, reason, replacement_reason, ref, review_claim } = raw;
+  const { version, id, at, task, agent, engine, route, status, reason, replacement_reason, ref, review_claim, definition } = raw;
   if (version !== 1 || typeof id !== "string" || !/^[a-f0-9]{32,64}$/.test(id) ||
       typeof at !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?(?:Z|[+-]\d\d:\d\d)$/.test(at) || !Number.isFinite(Date.parse(at)) ||
       (task !== null && (typeof task !== "string" || !/^T\d{2}$/.test(task))) ||
@@ -88,11 +91,12 @@ export function parseAgentCall(input: unknown): AgentCall {
       (reason !== null && !oneOf(reason, reasons)) || (replacement_reason !== null && !oneOf(replacement_reason, reasons)) || !checkedRef(ref)) return invalid();
   if (status === "completed" && reason !== null) return invalid();
   if (review_claim !== undefined && (typeof review_claim !== "string" || !/^[a-f0-9]{64}$/.test(review_claim))) return invalid();
+  if (definition !== undefined && (typeof definition !== "string" || !/^[a-f0-9]{64}$/.test(definition))) return invalid();
   const tokens = exact(raw.tokens, ["input", "output", "total"]);
   return { version, id, at: new Date(at).toISOString(), task, agent, engine, route, status, reason, replacement_reason, ref,
     model: configuration(raw.model), effort: configuration(raw.effort), duration_ms: measurement(raw.duration_ms, natural, actualSources),
     tokens: { input: measurement(tokens.input, natural, actualSources), output: measurement(tokens.output, natural, actualSources), total: measurement(tokens.total, natural, actualSources) },
-    ...(review_claim ? { review_claim } : {}) };
+    ...(review_claim ? { review_claim } : {}), ...(definition ? { definition } : {}) };
 }
 
 function equalOrMissing<T>(before: T | null, after: T | null): T | null {
@@ -114,6 +118,7 @@ function enrich(before: AgentCall, after: AgentCall): AgentCall {
   }
   const status = equalOrMissing(before.status === "unknown" ? null : before.status, after.status === "unknown" ? null : after.status) ?? "unknown";
   const claim = equalOrMissing(before.review_claim ?? null, after.review_claim ?? null);
+  const definition = equalOrMissing(before.definition ?? null, after.definition ?? null);
   return parseAgentCall({
     ...before, engine: equalOrMissing(before.engine, after.engine), status,
     reason: equalOrMissing(before.reason, after.reason), replacement_reason: equalOrMissing(before.replacement_reason, after.replacement_reason),
@@ -121,6 +126,7 @@ function enrich(before: AgentCall, after: AgentCall): AgentCall {
     duration_ms: mergeValue(before.duration_ms, after.duration_ms), ref: equalOrMissing(before.ref, after.ref),
     tokens: { input: mergeValue(before.tokens.input, after.tokens.input), output: mergeValue(before.tokens.output, after.tokens.output), total: mergeValue(before.tokens.total, after.tokens.total) },
     ...(claim ? { review_claim: claim } : {}),
+    ...(definition ? { definition } : {}),
   });
 }
 
@@ -198,7 +204,7 @@ function underCallLock<T>(path: string, operation: () => T): T {
   } finally { releaseCallLock(path, fd, owned); }
 }
 
-export function recordAgentCall(target: CallTarget, value: unknown, options?: { nativeObservation?: boolean; claimReview?: boolean }): AgentCall {
+export function recordAgentCall(target: CallTarget, value: unknown, options?: { nativeObservation?: boolean; claimReview?: boolean; applyDefinition?: boolean }): AgentCall {
   const call = parseAgentCall(value);
   if (target.task !== call.task) throw new AgentCallError("호출 행과 기록 대상의 태스크가 다르다");
   if (options?.nativeObservation && call.route !== "native") throw new AgentCallError("호스트 훅에는 native 호출이 필요하다");
@@ -222,6 +228,10 @@ export function recordAgentCall(target: CallTarget, value: unknown, options?: {
     if (!options?.claimReview && call.review_claim !== undefined && call.review_claim !== previous?.review_claim) {
       throw new AgentCallError("외부 검토 예약은 검토 명령이 만든 값만 보존한다");
     }
+    // Only the command that loaded the definition may state it; other writers can repeat the recorded value, never add or change it.
+    if (!options?.applyDefinition && call.definition !== undefined && call.definition !== previous?.definition) {
+      throw new AgentCallError("정의 지문은 팀 구성원을 적용한 호출 명령만 기록한다");
+    }
     const observation = previous && options?.nativeObservation ? { ...call, at: previous.at, task: previous.task } : call;
     const row = previous ? enrich(previous, observation) : call;
     if (previous && JSON.stringify(previous) === JSON.stringify(row)) return row;
@@ -250,25 +260,36 @@ function addAmount(total: CallAmount, add: number | null): void {
   else total.known = (total.known ?? 0) + add;
 }
 
-export function collectAgentCallMetrics(targets: readonly Omit<CallTarget, "task">[], trace?: InputTrace): AgentCallMetrics | undefined {
+/** Ledger checkouts a view reads: the owning checkout, plus main for live stats (never for closing metrics). */
+export function agentCallRoots(repo: { root: string; mainRoot: string }, includeMainCalls = false): string[] {
+  return includeMainCalls && resolve(repo.root) !== resolve(repo.mainRoot) ? [repo.root, repo.mainRoot] : [repo.root];
+}
+
+/** One merged view of the call ledgers: null when none exists; the same ID is enriched once; damage throws. */
+export function readMergedAgentCalls(targets: readonly Omit<CallTarget, "task">[], trace?: InputTrace): AgentCall[] | null {
   const calls = new Map<string, AgentCall>();
   let present = false;
-  try {
-    for (const target of targets) {
-      const rows = readAgentCalls(target, trace);
-      if (rows === null) continue;
-      present = true;
-      for (const row of rows) {
-        const previous = calls.get(row.id);
-        calls.set(row.id, previous ? enrich(previous, row) : row);
-      }
+  for (const target of targets) {
+    const rows = readAgentCalls(target, trace);
+    if (rows === null) continue;
+    present = true;
+    for (const row of rows) {
+      const previous = calls.get(row.id);
+      calls.set(row.id, previous ? enrich(previous, row) : row);
     }
   }
+  return present ? [...calls.values()] : null;
+}
+
+export function collectAgentCallMetrics(targets: readonly Omit<CallTarget, "task">[], trace?: InputTrace): AgentCallMetrics | undefined {
+  let merged: AgentCall[] | null;
+  try { merged = readMergedAgentCalls(targets, trace); }
   catch (error) {
     if (error instanceof InputSnapshotError) throw error;
     return { state: "unreadable" };
   }
-  if (!present) return undefined;
+  if (merged === null) return undefined;
+  const calls = new Map(merged.map((call) => [call.id, call]));
   const groups = new Map<string, CallGroup>();
   const empty = (): CallAmount => ({ known: null, unknown: 0 });
   for (const call of calls.values()) {
diff --git a/src/project/metrics-report.ts b/src/project/metrics-report.ts
index 8471b1e..e722212 100644
--- a/src/project/metrics-report.ts
+++ b/src/project/metrics-report.ts
@@ -6,13 +6,13 @@ import { collectTeamMetrics, type TeamMetrics } from "./team-metrics.ts";
 import { formatTeamMetrics } from "./team-metrics-document.ts";
 import { collectHandoffs, type HandoffReport } from "./handoff-report.ts";
 import { constants, openSync, closeSync, fstatSync, existsSync, lstatSync, readFileSync, readdirSync } from "node:fs";
-import { join, resolve } from "node:path";
+import { join } from "node:path";
 import { writeFileAtomic } from "../core/fsutil.ts";
 import type { ProjectRef, Repo } from "./harness.ts";
 import { gateFailureReasons, metricDir, readMetrics } from "./metrics.ts";
 import { collectProjectStats, formatProjectStats } from "./tokens.ts";
 import { collectReviewLedgerMetrics, formatReviewLedgerMetrics, type ReviewLedgerMetrics } from "./review-metrics.ts";
-import { collectAgentCallMetrics, formatAgentCallMetrics, type AgentCallMetrics } from "./agent-calls.ts";
+import { agentCallRoots, collectAgentCallMetrics, formatAgentCallMetrics, type AgentCallMetrics } from "./agent-calls.ts";
 import type { FullStats, TokenOptions } from "./tokens.ts";
 
 export interface ReviewCounts { task: string; blocking: number; shouldFix: number; testerFailures: number;
@@ -85,8 +85,7 @@ export function collectDashboard(repo: Repo, ref: ProjectRef, options: TokenOpti
   const insights = collectInsights(repo, ref, trace, collection?.adopted);
   const reviewLedger = collectReviewLedgerMetrics(repo.root, ref.dir, trace);
   const directory = `projects/${ref.dir}`;
-  const roots = options.includeMainCalls && resolve(repo.root) !== resolve(repo.mainRoot) ? [repo.root, repo.mainRoot] : [repo.root];
-  const agentCalls = collectAgentCallMetrics(roots.map((root) => ({ root, directory })), trace);
+  const agentCalls = collectAgentCallMetrics(agentCallRoots(repo, options.includeMainCalls).map((root) => ({ root, directory })), trace);
   if (trace instanceof InputSnapshot) void trace.files;
   return { ...base, ...insights, reviewLedger, ...(handoffs ? { handoffs } : {}), ...(team ? { team } : {}), ...(agentCalls ? { agentCalls } : {}) };
 }
diff --git a/src/project/team-metrics.ts b/src/project/team-metrics.ts
index 1d1c079..93d3134 100644
--- a/src/project/team-metrics.ts
+++ b/src/project/team-metrics.ts
@@ -13,6 +13,7 @@ import { observeHandoffLedger } from "./handoff-store.ts";
 import { fields, HandoffError } from "./handoff-files.ts";
 import { validTeamName } from "../team/model.ts";
 import { loadTeam, safeTeamPath } from "../team/store.ts";
+import { agentCallRoots, readMergedAgentCalls } from "./agent-calls.ts";
 import { readCompletionProof, readRequestCoverageProof, readRequestSupportingReceipts, portableRequestInputHash, representativeProofBinding, representativeScopeUnconfirmed, metadataJson, observationCovered, receiptPurpose, canonicalTeamLogRef, TeamReceiptReads, MANUAL_KEYS, readTeamInput, readTeamEvents, requestCovered, scopeConfirmed, scopeObserved, scopedRequestCovered, type ComparisonContext, type Coverage, type ManualKey, type PortableRequestCoverageProof, type TeamInput, type TeamPeriod } from "./team-input.ts";
 
 export interface Measure { observed: number | null; total: number | null; coverage: "uncollected" | "reported-partial" | "reported-complete"; refs: string[] }
@@ -136,7 +137,7 @@ function measure(receipts: TeamReceiptReads, input: TeamInput | null, key: Manua
   return { observed, total, coverage: total !== null ? "reported-complete" : observed !== null ? "reported-partial" : "uncollected", refs: proof?.refs ?? [] };
 }
 export interface TeamCollection { metrics: TeamMetrics; adopted: boolean; handoffs?: HandoffReport }
-export function collectTeamMetrics(repo: Repo, ref: ProjectRef, stats: FullStats, options: TokenOptions = {}, inputs?: InputTrace): TeamCollection | undefined {
+export function collectTeamMetrics(repo: Repo, ref: ProjectRef, stats: FullStats, options: TokenOptions & { includeMainCalls?: boolean } = {}, inputs?: InputTrace): TeamCollection | undefined {
   const projectDir = `projects/${ref.dir}`, dir = join(repo.root, projectDir), legacyEvents = readEvents(dir, inputs).filter((e) => e.p === ref.id);
   const projectBytes = readFileSync(join(dir, "PROJECT.md")), project = projectBytes.toString("utf8");
   const receipts = new TeamReceiptReads();
@@ -350,6 +351,18 @@ export function collectTeamMetrics(repo: Repo, ref: ProjectRef, stats: FullStats
   });
   const declared = new Set([...scopedEvents.flatMap((e) => e.role ? [e.role.name] : []), ...periodRows.flatMap((r) => [r.from, r.to].filter((a) => a.startsWith("agent:")).map((a) => a.slice(6)))]);
   for (const role of roles) if (role.source === "reported-role-binding") declared.add(role.name);
+  // A call counts as participation only when the tool recorded the definition it loaded; label-only rows never do.
+  // Same ledger view as the stats call section (merged by ID), so a live view and its participation agree.
+  try {
+    const targets = agentCallRoots(repo, options.includeMainCalls).map((root) => ({ root, directory: projectDir }));
+    for (const call of readMergedAgentCalls(targets, inputs) ?? []) {
+      if (call.definition && call.status === "completed" && inside(call.at)) declared.add(call.agent);
+    }
+  } catch (error) {
+    // Same policy as the call section of stats: an unreadable ledger is reported, never fatal.
+    if (error instanceof InputSnapshotError) throw error;
+    warnings.push("호출 원장 판독 실패: 정의를 적재한 호출을 참여로 세지 않는다");
+  }
   const policies = adopted ? requiredRolePolicies(repo.root, inputs) : new Map<string, boolean>();
   const withoutParticipation = members.map((member) => member.name).filter((name) => !declared.has(name));
   const requiredRoleNonParticipation = classifyRequiredRoleNonParticipation(
diff --git a/test/agent-calls.test.ts b/test/agent-calls.test.ts
index c817e29..da09cfd 100644
--- a/test/agent-calls.test.ts
+++ b/test/agent-calls.test.ts
@@ -6,6 +6,7 @@ import { delimiter, dirname, join } from "node:path";
 import { once } from "node:events";
 import { setTimeout } from "node:timers/promises";
 import { parseAgentCall, type AgentCall } from "../src/project/agent-calls.ts";
+import { createTeamMember } from "../src/team/store.ts";
 import { runPace, sessionFreeEnv, spawnTestChild, PACE_BIN, tempDir } from "./helpers.ts";
 
 const unknown = { value: null, source: "unknown" } as const;
@@ -29,6 +30,9 @@ function fixture() {
   writeFileSync(join(backlog, "BACKLOG.md"), "# BL260101_01 fixture\n\n- 상태: 대기\n");
   const artifact = join(project, "fixture.md");
   writeFileSync(artifact, "synthetic artifact\n");
+  // `--call-agent` applies a committed member (P018 T02), so the fixture carries the members its calls name.
+  createTeamMember(cwd, "pace-reviewer", "reviewer");
+  createTeamMember(cwd, "pace-backlog-planner", "maker");
   git("add", "--all"); git("commit", "-qm", "fixture");
   const file = join(project, "calls", "log.jsonl");
   const env = { PATH: [bin, dirname(process.execPath), sessionFreeEnv().PATH].join(delimiter) };
@@ -224,6 +228,13 @@ test("T03 S-4·S-5: verify 대체 2행, 참조·측정 일치, 기존 집계와
   assert.deepEqual(without.eventCounts, withCalls.eventCounts);
   assert.deepEqual(without.reviewLedger, withCalls.reviewLedger);
   without.team.snapshot.observed_at = withCalls.team.snapshot.observed_at;
+  // P018 T02: a completed call that loaded the member definition is participation; everything else stays independent.
+  const candidates = (team: { unusedRoleCandidates: { role: string }[] }) => team.unusedRoleCandidates.map(({ role }) => role);
+  assert.deepEqual(candidates(withCalls.team), ["pace-backlog-planner"]);
+  assert.deepEqual(candidates(without.team), ["pace-backlog-planner", "pace-reviewer"]);
+  // The remaining candidate keeps its full entry (coverage, reason), not just its name.
+  assert.deepEqual(withCalls.team.unusedRoleCandidates, without.team.unusedRoleCandidates.filter(({ role }: { role: string }) => role !== "pace-reviewer"));
+  without.team.unusedRoleCandidates = withCalls.team.unusedRoleCandidates;
   assert.deepEqual(without.team, withCalls.team);
   renameSync(f.file + ".saved", f.file);
 });
diff --git a/test/agent-team-call.test.ts b/test/agent-team-call.test.ts
new file mode 100644
index 0000000..6102864
--- /dev/null
+++ b/test/agent-team-call.test.ts
@@ -0,0 +1,433 @@
+import test from "node:test";
+import assert from "node:assert/strict";
+import { spawnSync } from "node:child_process";
+import { createHash } from "node:crypto";
+import { chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, writeFileSync } from "node:fs";
+import { delimiter, dirname, join } from "node:path";
+import { reviewBudgetScope } from "../src/agent/review-budget.ts";
+import { reviewCriteria } from "../src/agent/review-criteria.ts";
+import { buildVerifyPrompt } from "../src/agent/verify.ts";
+import { parseAgentCall, type AgentCall } from "../src/project/agent-calls.ts";
+import { parseTeamSource } from "../src/team/model.ts";
+import { createTeamMember } from "../src/team/store.ts";
+import { runPace, sessionFreeEnv, tempDir } from "./helpers.ts";
+
+// P018 T02: `--call-agent` applies the member — definition body and tier model·effort — and the ledger records the fingerprint.
+const POSIX = { skip: process.platform === "win32" ? "POSIX 가짜 실행기 fixture" : false };
+// Providers get different tier efforts so a value taken from the wrong engine is visible.
+const TIERS = {
+  codex: { high: { model: "codex-high-fixture" }, medium: { model: "codex-medium-fixture" } },
+  claude: { high: { model: "claude-high-fixture", effort: "claude-high-effort" } },
+};
+const INPUT = "USER-LINE-1\nUSER-LINE-2\n";
+const PURPOSE = "synthetic fixture";
+const UNUSED = "참여/선언 기록 없음은 역할 미사용의 증명이 아니다";
+const MEMBERS = [["pace-tester", "reviewer"], ["pace-reviewer", "reviewer"], ["pace-implementer", "maker"], ["pace-late", "maker"], ["pace-slow", "maker"], ["pace-early", "maker"]] as const;
+
+interface Seen { cmd: string; argv: string[]; stdin: string; system: string | null }
+
+/** The contract: definition body, one blank line, then the request (a body ending in a newline gets one more). */
+const withBody = (body: string, request: string) => body + (body.endsWith("\n") ? "\n" : "\n\n") + request;
+/** Every value that follows an option, so a dropped, duplicated or conflicting option is visible. */
+const values = (argv: string[], name: string) => argv.flatMap((arg, index) => arg === name ? [argv[index + 1]!] : []);
+
+function codexArgs(seen: Seen, expected: { model?: string; effort?: string; sandbox?: string }): void {
+  assert.equal(seen.cmd, "codex");
+  assert.deepEqual(values(seen.argv, "-m"), expected.model === undefined ? [] : [expected.model]);
+  const configs = values(seen.argv, "-c");
+  assert.deepEqual(configs.filter((v) => v.startsWith("model_reasoning_effort=")), expected.effort === undefined ? [] : [`model_reasoning_effort="${expected.effort}"`]);
+  assert.deepEqual(configs.filter((v) => !v.startsWith("model_reasoning_effort=")), ['approval_policy="never"']);
+  assert.deepEqual(values(seen.argv, "--sandbox"), [expected.sandbox ?? "read-only"]);
+  assert.equal(seen.argv.filter((arg) => arg === "--ignore-user-config").length, 1);
+}
+function claudeArgs(seen: Seen, expected: { model?: string; effort?: string }): void {
+  assert.equal(seen.cmd, "claude");
+  assert.deepEqual(values(seen.argv, "--model"), expected.model === undefined ? [] : [expected.model]);
+  assert.deepEqual(values(seen.argv, "--effort"), expected.effort === undefined ? [] : [expected.effort]);
+}
+
+function fixture(options: { linked?: boolean } = {}) {
+  const cwd = tempDir("pace-team-call-repo-"), home = tempDir("pace-team-call-home-"), bin = tempDir("pace-team-call-bin-");
+  const log = join(home, "executor-log.jsonl");
+  const git = (...args: string[]) => {
+    const result = spawnSync("git", ["-c", "user.name=fixture", "-c", "user.email=fixture@example.invalid", ...args], { cwd, encoding: "utf8", env: sessionFreeEnv() });
+    assert.equal(result.status, 0, result.stderr);
+  };
+  git("init", "-q", "-b", "main");
+  const project = join(cwd, "projects", "P001_260101_fixture"), task = join(project, "tasks", "T01_fixture"), backlog = join(cwd, "backlogs", "BL260101_01_fixture");
+  mkdirSync(task, { recursive: true }); mkdirSync(backlog, { recursive: true });
+  writeFileSync(join(project, "PROJECT.md"), "# P001 fixture\n\n- 상태: 진행\n\n## 태스크\n\n| T01 | fixture | 진행 | |\n");
+  writeFileSync(join(task, "TASK.md"), "# T01 fixture\n\n- 상태: 진행\n");
+  writeFileSync(join(backlog, "BACKLOG.md"), "# BL260101_01 fixture\n\n- 상태: 대기\n");
+  const artifact = join(project, "fixture.md");
+  writeFileSync(artifact, "synthetic artifact\n");
+  for (const [name, role] of MEMBERS) createTeamMember(cwd, name, role);
+  git("add", "--all"); git("commit", "-qm", "fixture");
+  writeFileSync(join(home, "worker-tiers.json"), JSON.stringify(TIERS));
+  // A linked owner worktree whose member definitions differ from main's (same names, other body and fingerprint).
+  const tree = join(home, "linked");
+  if (options.linked) {
+    git("worktree", "add", "-qb", "project/P001", tree);
+    for (const name of ["pace-reviewer", "pace-tester"]) {
+      const path = join(tree, ".pace", "team", "agents", `${name}.md`);
+      writeFileSync(path, readFileSync(path, "utf8") + "\nworktree 판본 표지.\n");
+    }
+  }
+  const env = { PATH: [bin, dirname(process.execPath), sessionFreeEnv().PATH].join(delimiter) };
+  const run = (args: string[], input?: string, at = cwd) => runPace(args, { cwd: at, home, env, input, timeout: 30_000 });
+  const file = join(project, "calls", "log.jsonl");
+  const rows = (dir = project): AgentCall[] => {
+    const path = join(dir, "calls", "log.jsonl");
+    return existsSync(path) ? readFileSync(path, "utf8").trimEnd().split("\n").map((s) => parseAgentCall(JSON.parse(s))) : [];
+  };
+  const seen = (): Seen[] => existsSync(log) ? readFileSync(log, "utf8").trimEnd().split("\n").map((s) => JSON.parse(s) as Seen) : [];
+  const member = (name: string, root = cwd) => {
+    const text = readFileSync(join(root, ".pace", "team", "agents", `${name}.md`), "utf8");
+    return { body: parseTeamSource(text, name).body, hash: createHash("sha256").update(text.replace(/\r\n?/g, "\n")).digest("hex") };
+  };
+  // Fake executors record which binary ran, argv, stdin and the appended system file, then answer like the real CLI.
+  const cli = (name: string, output: string) => {
+    const command = join(bin, name);
+    writeFileSync(command, `#!/usr/bin/env node
+const fs = require("fs");
+const stdin = fs.readFileSync(0, "utf8");
+const at = process.argv.indexOf("--append-system-prompt-file");
+const system = at < 0 ? null : fs.readFileSync(process.argv[at + 1], "utf8");
+fs.appendFileSync(${JSON.stringify(log)}, JSON.stringify({ cmd: ${JSON.stringify(name)}, argv: process.argv.slice(2), stdin, system }) + "\\n");
+${output}`);
+    chmodSync(command, 0o755);
+  };
+  const codexPass = () => {
+    const stderr = "OpenAI Codex\n--------\nmodel: codex-high-fixture\nprovider: openai\nsandbox: read-only\nreasoning effort: high\n--------\nuser\nfixture\n\ncodex\npass\ntokens used\n18\n";
+    return `process.stdout.write("pass\\n");process.stderr.write(${JSON.stringify(stderr)});`;
+  };
+  const claudePass = `console.log(JSON.stringify({type:"result", result:"pass", modelUsage:{"claude-high-fixture":{}}, usage:{input_tokens:0,output_tokens:3}, is_error:false}));`;
+  cli("codex", codexPass());
+  cli("claude", claudePass);
+  /** The tool prompt a plain goal verify of `target` sends — fixed input, independent of the CLI wiring under test. */
+  const toolPrompt = (target = artifact) => buildVerifyPrompt(PURPOSE, realpathSync(target), readFileSync(target, "utf8"));
+  return { cwd, home, tree, project, task, backlog, artifact, file, git, run, rows, seen, member, cli, codexPass, toolPrompt };
+}
+
+const scope = ["--call-scope", "P001", "--call-task", "T01"];
+const verifyArgs = (target: string, ...extra: string[]) => ["agent", "verify", "--target", target, "--author-agent", "claude", "--purpose", PURPOSE, ...extra];
+
+test("P018 T02 S-1: run은 구성원 정의 본문과 그 등급 model·effort를 싣고 명시값이 필드별로 이긴다", POSIX, () => {
+  const f = fixture();
+  const tester = f.member("pace-tester"), maker = f.member("pace-implementer");
+  let calls = 0;
+  const call = (agent: string, name: string, ...extra: string[]) => {
+    const r = f.run(["agent", "run", "--agent", agent, "--mode", "p", ...extra, "--call-agent", name, ...scope], INPUT);
+    assert.equal(r.status, 0, r.stderr || r.stdout);
+    assert.equal(f.seen().length, calls += 1, "호출 1회에 실행기 1회");
+    return f.seen().at(-1)!;
+  };
+  let seen = call("codex", "pace-tester");
+  assert.equal(seen.stdin, withBody(tester.body, INPUT), "Codex 입력은 정의 본문 + 빈 줄 + 요청 전체");
+  assert.equal(seen.system, null);
+  codexArgs(seen, { model: "codex-high-fixture", effort: "high" });
+  let row = f.rows().at(-1)!;
+  assert.deepEqual([row.agent, row.engine, row.route, row.status, row.task, row.definition], ["pace-tester", "codex", "p", "completed", "T01", tester.hash]);
+  assert.deepEqual(row.effort.requested, { value: "high", source: "requested" });
+  assert.deepEqual(row.model.requested, { value: "codex-high-fixture", source: "requested" });
+
+  seen = call("claude", "pace-tester");
+  assert.equal(seen.system, tester.body, "Claude는 정의 본문 전체를 시스템 프롬프트 파일로 받는다");
+  assert.equal(seen.stdin, INPUT);
+  claudeArgs(seen, { model: "claude-high-fixture", effort: "claude-high-effort" });
+  row = f.rows().at(-1)!;
+  assert.deepEqual([row.engine, row.definition, row.effort.requested.value], ["claude", tester.hash, "claude-high-effort"]);
+
+  // The member's own tier decides: a maker is `medium`, not the reviewer `high`.
+  seen = call("codex", "pace-implementer");
+  assert.equal(seen.stdin, withBody(maker.body, INPUT));
+  codexArgs(seen, { model: "codex-medium-fixture", effort: "medium" });
+  assert.deepEqual([f.rows().at(-1)?.definition, f.rows().at(-1)?.effort.requested.value], [maker.hash, "medium"]);
+
+  seen = call("codex", "pace-tester", "--effort", "low");
+  assert.equal(seen.stdin, withBody(tester.body, INPUT));
+  codexArgs(seen, { model: "codex-high-fixture", effort: "low" });
+  assert.deepEqual(f.rows().at(-1)?.effort.requested, { value: "low", source: "requested" });
+
+  seen = call("codex", "pace-tester", "--model", "explicit-model");
+  assert.equal(seen.stdin, withBody(tester.body, INPUT));
+  codexArgs(seen, { model: "explicit-model", effort: "high" });
+  assert.deepEqual(f.rows().at(-1)?.model.requested, { value: "explicit-model", source: "requested" });
+
+  seen = call("codex", "pace-tester", "--write");
+  codexArgs(seen, { model: "codex-high-fixture", effort: "high", sandbox: "workspace-write" });
+});
+
+test("P018 T02 S-2: verify는 시도마다 reviewer 정의 본문 + 도구 프롬프트 전체와 실행기별 등급을 싣는다", POSIX, () => {
+  // Plain verify: an independent expectation for the tool prompt and options.
+  let f = fixture();
+  const plain = f.run(verifyArgs(f.artifact));
+  assert.equal(plain.status, 0, plain.stderr || plain.stdout);
+  assert.equal(f.seen().length, 1);
+  assert.equal(f.seen()[0]!.stdin, f.toolPrompt(), "--call-agent 없는 verify는 도구 프롬프트 그대로");
+  codexArgs(f.seen()[0]!, {});
+
+  f = fixture();
+  let reviewer = f.member("pace-reviewer");
+  const first = f.run(verifyArgs(f.artifact, "--call-agent", "pace-reviewer"));
+  assert.equal(first.status, 0, first.stderr || first.stdout);
+  assert.equal(f.seen().length, 1);
+  assert.equal(f.seen()[0]!.stdin, withBody(reviewer.body, f.toolPrompt()), "정의 본문 + 도구 프롬프트 전체");
+  codexArgs(f.seen()[0]!, { model: "codex-high-fixture", effort: "high" });
+  const linked = f.rows().find(({ id }) => id === JSON.parse(first.stdout).agent_call_id)!;
+  assert.deepEqual([linked.agent, linked.engine, linked.route, linked.status, linked.definition], ["pace-reviewer", "codex", "verify", "completed", reviewer.hash]);
+  assert.deepEqual(linked.effort.requested, { value: "high", source: "requested" });
+
+  f = fixture();
+  reviewer = f.member("pace-reviewer");
+  const explicit = f.run(verifyArgs(f.artifact, "--model", "explicit-model", "--call-agent", "pace-reviewer"));
+  assert.equal(explicit.status, 0, explicit.stderr || explicit.stdout);
+  assert.equal(f.seen()[0]!.stdin, withBody(reviewer.body, f.toolPrompt()));
+  codexArgs(f.seen()[0]!, { model: "explicit-model", effort: "high" });
+
+  // Same-provider fallback: the failed cross attempt (Claude) and the replacement (Codex) each carry the member and their own tier.
+  for (const model of [undefined, "explicit-model"]) {
+    f = fixture();
+    reviewer = f.member("pace-reviewer");
+    f.cli("claude", 'console.log("synthetic invalid stream");');
+    const fallback = f.run(["agent", "verify", "--target", f.artifact, "--author-agent", "codex", "--purpose", PURPOSE, "--allow-same-provider",
+      ...(model ? ["--model", model] : []), "--call-agent", "pace-reviewer"]);
+    assert.equal(fallback.status, 0, fallback.stderr || fallback.stdout);
+    const attempts = f.seen();
+    assert.deepEqual(attempts.map(({ cmd }) => cmd), ["claude", "codex"]);
+    for (const attempt of attempts) assert.equal(attempt.stdin, withBody(reviewer.body, f.toolPrompt()), `${attempt.cmd} 시도의 입력 전체`);
+    claudeArgs(attempts[0]!, { model: model ?? "claude-high-fixture", effort: "claude-high-effort" });
+    codexArgs(attempts[1]!, { model: model ?? "codex-high-fixture", effort: "high" });
+    assert.deepEqual(f.rows().map(({ engine, status, definition, effort, model: m }) => [engine, status, definition, effort.requested.value, m.requested.value]), [
+      ["claude", "failed", reviewer.hash, "claude-high-effort", model ?? "claude-high-fixture"],
+      ["codex", "completed", reviewer.hash, "high", model ?? "codex-high-fixture"],
+    ]);
+  }
+
+  // Post-implementation review (tester round 3): the task's post-review-diff.md gets the structured post prompt —
+  // question block, 12 criteria, TASK contract — whole, with and without the member.
+  for (const member of [false, true]) {
+    f = fixture();
+    const target = join(f.task, "evidence", "post-review-diff.md");
+    const diff = "diff --git a/src/example.ts b/src/example.ts\n--- a/src/example.ts\n+++ b/src/example.ts\n@@ -1 +1 @@\n-old\n+new\n";
+    mkdirSync(dirname(target), { recursive: true });
+    writeFileSync(target, diff);
+    const scopeOfTarget = reviewBudgetScope(realpathSync(target))!;
+    assert.equal(scopeOfTarget.stage, "post");
+    const expected = buildVerifyPrompt(PURPOSE, realpathSync(target), diff, "goal", undefined, "post", undefined,
+      reviewCriteria(scopeOfTarget, diff), false, undefined, readFileSync(join(f.task, "TASK.md"), "utf8"));
+    assert.match(expected, /## 묻는 것\n이 변경을 내보내도 되는가\?\n- boundary: /, "기대값이 구현 후 질문 묶음을 담는다");
+    const reply = "```pace-review\n" + JSON.stringify({ version: 2, findings: [], criteria: ["RA", "RB", "RC"].flatMap((group) =>
+      [1, 2, 3, 4].map((n) => ({ id: `${group}-${n}`, state: "none", observation: "fixture.ts:1에서 실행 경로를 확인했다" }))) }) + "\n```\npass\n";
+    const host = "OpenAI Codex\n--------\nmodel: codex-high-fixture\nprovider: openai\nsandbox: read-only\nreasoning effort: high\n--------\nuser\nfixture\n\ncodex\n" + reply + "tokens used\n18\n";
+    f.cli("codex", `process.stdout.write(${JSON.stringify(reply)});process.stderr.write(${JSON.stringify(host)});`);
+    const post = f.run(verifyArgs(target, ...(member ? ["--call-agent", "pace-reviewer"] : [])));
+    assert.equal(post.status, 0, post.stderr || post.stdout);
+    assert.equal(JSON.parse(post.stdout).review.verdict, "pass");
+    assert.equal(f.seen().length, 1);
+    const body = f.member("pace-reviewer").body;
+    assert.equal(f.seen()[0]!.stdin, member ? withBody(body, expected) : expected, `구현 후 검토 도구 프롬프트 전체(--call-agent ${member ? "있음" : "없음"})`);
+    codexArgs(f.seen()[0]!, member ? { model: "codex-high-fixture", effort: "high" } : {});
+  }
+});
+
+test("P018 T02 S-3: 팀에 없는 이름·손상·금지 조합은 실행 전에 거부하고 기존 경로는 그대로다", POSIX, () => {
+  const f = fixture();
+  const rejected = (args: string[], alternative?: RegExp) => {
+    const before = f.seen().length;
+    const r = f.run(args, INPUT);
+    assert.notEqual(r.status, 0, r.stdout);
+    assert.equal(JSON.parse(r.stdout).error.code, "invalid_request", r.stdout);
+    if (alternative) assert.match(r.stderr, alternative);
+    assert.equal(f.seen().length, before, "실행기를 부르지 않는다");
+    assert.equal(existsSync(f.file), false, "원장 행을 남기지 않는다");
+  };
+  const run = ["agent", "run", "--agent", "codex", "--mode", "p", ...scope];
+  rejected([...run, "--call-agent", "claude"]);
+  writeFileSync(join(f.cwd, ".pace", "team", "agents", "pace-broken.md"), "---\nname: pace-broken\n---\n");
+  rejected([...run, "--call-agent", "pace-broken"]);
+  const tiers = join(f.home, "worker-tiers.json");
+  writeFileSync(tiers, "{broken");
+  rejected([...run, "--call-agent", "pace-tester"]);
+  writeFileSync(tiers, JSON.stringify(TIERS));
+  const system = join(f.home, "system.md");
+  writeFileSync(system, "synthetic system\n");
+  rejected(["agent", "run", "--agent", "claude", "--mode", "p", "--system-prompt-file", system, "--call-agent", "pace-tester", ...scope],
+    /대안: --system-prompt-file 없이 --call-agent <구성원>, 또는 --call-agent 없이 --system-prompt-file/);
+  rejected(["agent", "run", "--agent", "codex", "--mode", "acp", "--call-agent", "pace-tester", ...scope],
+    /codex\/acp는 지원하지 않는다\)\. 대안: --agent claude\|codex --mode p --call-agent pace-tester/);
+  const chain = join(f.home, "chain.json");
+  writeFileSync(chain, JSON.stringify({ chains: { sample: { steps: [{ agent: "codex", mode: "p" }] } } }));
+  rejected(["agent", "run", "--chain", "sample", "--chain-file", chain, "--call-agent", "pace-tester", ...scope],
+    /대안: pace agent run --agent claude\|codex --mode p --call-agent <구성원>/);
+  rejected(verifyArgs(f.artifact, "--call-agent", "claude"));
+  // A budgeted target (task TASK.md) must reject before any reservation is written.
+  rejected(["agent", "verify", "--target", join(f.task, "TASK.md"), "--kind", "task", "--author-agent", "claude", "--purpose", PURPOSE, "--call-agent", "claude"]);
+  assert.equal(existsSync(join(f.task, "REVIEW-LOG.jsonl")), false, "예산 대상의 검토 예약이 남지 않는다");
+  assert.equal(existsSync(join(f.project, "REVIEW-LOG.jsonl")), false, "검토 예산·원장에 남지 않는다");
+  assert.equal(existsSync(join(f.project, "review-records")) && readdirSync(join(f.project, "review-records")).length > 0, false);
+
+  // BR02 required regression: without --call-agent the request is what it was before (plain verify: S-2).
+  const plain = f.run(run, INPUT);
+  assert.equal(plain.status, 0, plain.stderr || plain.stdout);
+  const seen = f.seen().at(-1)!;
+  assert.equal(seen.stdin, INPUT);
+  codexArgs(seen, {});
+  const row = f.rows().at(-1)!;
+  assert.deepEqual([row.agent, row.definition, row.effort.requested.value, row.model.requested.value], ["codex", undefined, null, null]);
+});
+
+test("P018 T02 S-4: 정의 지문은 도구만 쓰고, 채택 프로젝트는 구간 안 지문 있는 완료 호출만 참여로 센다", POSIX, () => {
+  const f = fixture();
+  writeFileSync(join(f.cwd, ".pace", "team", "required-roles.json"), JSON.stringify({ version: 1, roles: [{ role: "pace-late", scope: "worktree", conditional: true }, { role: "pace-tester", scope: "hub", conditional: false }] }));
+  const call = (name: string, ...extra: string[]) => f.run(["agent", "run", "--agent", "codex", "--mode", "p", ...extra, "--call-agent", name, ...scope], INPUT);
+  const pause = () => spawnSync(process.execPath, ["-e", "setTimeout(() => {}, 30)"]);
+  assert.equal(call("pace-early").status, 0, "구간 시작 전 호출");
+  pause();
+  const start = new Date().toISOString();
+  pause();
+  assert.equal(call("pace-tester").status, 0);
+  f.cli("codex", "process.exitCode = 1;");
+  assert.notEqual(call("pace-reviewer").status, 0);
+  f.cli("codex", "setTimeout(() => {}, 5000);");
+  assert.notEqual(call("pace-slow", "--timeout-ms", "500").status, 0);
+  f.cli("codex", f.codexPass());
+  // Every attempt records the fingerprint of the member it actually loaded.
+  assert.deepEqual(f.rows().map(({ agent, status, definition }) => [agent, status, definition]), [
+    ["pace-early", "completed", f.member("pace-early").hash], ["pace-tester", "completed", f.member("pace-tester").hash],
+    ["pace-reviewer", "failed", f.member("pace-reviewer").hash], ["pace-slow", "interrupted", f.member("pace-slow").hash],
+  ]);
+
+  // PM input cannot add or change the fingerprint; repeating the recorded value is preservation.
+  const callFile = (value: unknown) => {
+    const path = join(f.home, "call.json");
+    writeFileSync(path, JSON.stringify(value));
+    return f.run(["project", "log", "P001", "T01", "--type", "agent_call", "--call-file", path, "--json"]);
+  };
+  const ledger = () => readFileSync(f.file, "utf8");
+  const direct = f.rows()[1]!;
+  const label: Partial<AgentCall> = { ...direct, id: "c".repeat(32), agent: "pace-implementer" };
+  delete label.definition;
+  assert.equal(callFile(label).status, 0, "지문 없는 라벨 행");
+  const before = ledger();
+  assert.notEqual(callFile({ ...label, definition: f.member("pace-implementer").hash }).status, 0, "기존 무지문 ID에 지문 추가");
+  assert.notEqual(callFile({ ...label, id: "d".repeat(32), definition: direct.definition }).status, 0, "새 ID에 지문");
+  assert.notEqual(callFile({ ...direct, definition: "0".repeat(64) }).status, 0, "기존 지문 변경");
+  assert.equal(ledger(), before, "거부된 입력은 원장을 바꾸지 않는다");
+  assert.equal(callFile(direct).status, 0);
+  assert.equal(ledger(), before, "같은 값 반복은 보존");
+
+  pause();
+  const end = new Date().toISOString();
+  pause();
+  assert.equal(call("pace-late").status, 0, "구간 끝 뒤 호출");
+  const projectPath = join(f.project, "PROJECT.md");
+  writeFileSync(projectPath, readFileSync(projectPath, "utf8").replace("- 상태: 진행", "- 상태: 진행\n- 팀 측정: v1"));
+  writeFileSync(join(f.project, "TEAM-MEASUREMENT.json"), JSON.stringify({ version: 1, period: { start, end, unit: "representative-task", closed: false } }));
+  const stats = () => {
+    const r = f.run(["project", "stats", "P001", "--json"]);
+    assert.equal(r.status, 0, r.stderr);
+    return JSON.parse(r.stdout);
+  };
+  const team = stats().team;
+  const unused = (...roles: string[]) => roles.map((role) => ({ role, coverage: "unconfirmed", reason: UNUSED }));
+  assert.deepEqual(team.unusedRoleCandidates, unused("pace-early", "pace-implementer", "pace-reviewer", "pace-slow"));
+  assert.deepEqual(team.requiredRoleNonParticipation, [{ role: "pace-late", status: "unconfirmed", refs: [] }]);
+
+  // A damaged ledger is reported like the stats call section, never fatal; it counts exactly as no ledger at all.
+  renameSync(f.file, f.file + ".saved");
+  const control = stats().team;
+  renameSync(f.file + ".saved", f.file);
+  writeFileSync(f.file, ledger() + "{broken\n");
+  const damaged = stats();
+  assert.equal(damaged.agentCalls.state, "unreadable");
+  assert.ok(damaged.team.warnings.includes("호출 원장 판독 실패: 정의를 적재한 호출을 참여로 세지 않는다"));
+  assert.deepEqual(damaged.team.unusedRoleCandidates, control.unusedRoleCandidates);
+  assert.deepEqual(damaged.team.requiredRoleNonParticipation, control.requiredRoleNonParticipation);
+  assert.deepEqual(control.unusedRoleCandidates, unused("pace-early", "pace-implementer", "pace-reviewer", "pace-slow"));
+  assert.deepEqual(control.requiredRoleNonParticipation.map(({ role }: { role: string }) => role), ["pace-late", "pace-tester"]);
+});
+
+test("P018 T02 S-5: 정의는 호출이 귀속되는 체크아웃에서 읽고 그 원장에만 남긴다", POSIX, () => {
+  const f = fixture({ linked: true });
+  const linkedProject = join(f.tree, "projects", "P001_260101_fixture"), linkedBacklog = join(f.tree, "backlogs", "BL260101_01_fixture");
+  const main = { reviewer: f.member("pace-reviewer"), tester: f.member("pace-tester") };
+  const tree = { reviewer: f.member("pace-reviewer", f.tree), tester: f.member("pace-tester", f.tree) };
+  assert.notEqual(main.tester.hash, tree.tester.hash, "두 체크아웃의 같은 이름 구성원이 다르다");
+  const ledgers = () => [f.project, linkedProject, f.backlog, linkedBacklog].map((dir) => f.rows(dir).length);
+  const expectOne = (r: ReturnType<typeof f.run>, dir: string, expected: { body: string; hash: string }, task: string | null, counts: number[], prompt = INPUT) => {
+    assert.equal(r.status, 0, r.stderr || r.stdout);
+    assert.equal(f.seen().at(-1)!.stdin, withBody(expected.body, prompt));
+    const row = f.rows(dir).at(-1)!;
+    assert.deepEqual([row.definition, row.task], [expected.hash, task]);
+    assert.deepEqual(ledgers(), counts, "선택한 원장에만 한 행");
+  };
+  const run = (extra: string[], at?: string) => f.run(["agent", "run", "--agent", "codex", "--mode", "p", ...extra, "--call-agent", "pace-tester"], INPUT, at);
+
+  // run, main root, explicit project scope → owning worktree.
+  expectOne(run(scope), linkedProject, tree.tester, "T01", [0, 1, 0, 0]);
+  expectOne(run(["--call-scope", "P001"]), linkedProject, tree.tester, null, [0, 2, 0, 0]);
+  // run, --cwd in main's task folder (automatic scope) → owning worktree, that task.
+  expectOne(run(["--cwd", f.task]), linkedProject, tree.tester, "T01", [0, 3, 0, 0]);
+  // run, linked worktree root (scope from the branch, one task in progress).
+  expectOne(run([], f.tree), linkedProject, tree.tester, "T01", [0, 4, 0, 0]);
+  // run, explicit backlog scope from each checkout → that checkout's backlog.
+  expectOne(run(["--call-scope", "BL260101_01"]), f.backlog, main.tester, null, [0, 4, 1, 0]);
+  expectOne(run(["--call-scope", "BL260101_01"], f.tree), linkedBacklog, tree.tester, null, [0, 4, 1, 1]);
+  // verify follows the target's checkout, in both directions.
+  const linkedArtifact = join(linkedProject, "fixture.md");
+  expectOne(f.run(verifyArgs(linkedArtifact, "--call-agent", "pace-reviewer")), linkedProject, tree.reviewer, null, [0, 5, 1, 1], f.toolPrompt(linkedArtifact));
+  expectOne(f.run(verifyArgs(f.artifact, "--call-agent", "pace-reviewer"), undefined, f.tree), f.project, main.reviewer, null, [1, 5, 1, 1], f.toolPrompt());
+
+  // Negative: no scope at main root, and a member that exists only on the other side, reject before running.
+  const before = f.seen().length;
+  assert.notEqual(run([]).status, 0);
+  writeFileSync(join(f.cwd, ".pace", "team", "agents", "pace-mainonly.md"), readFileSync(join(f.cwd, ".pace", "team", "agents", "pace-implementer.md"), "utf8").replace("name: pace-implementer", "name: pace-mainonly"));
+  assert.equal(f.member("pace-mainonly").hash.length, 64, "main에는 유효한 구성원");
+  const other = f.run(["agent", "run", "--agent", "codex", "--mode", "p", ...scope, "--call-agent", "pace-mainonly"], INPUT);
+  assert.notEqual(other.status, 0, "소유 worktree에 없는 구성원은 main 원본으로 대신하지 않는다");
+  assert.equal(f.seen().length, before);
+  assert.deepEqual(ledgers(), [1, 5, 1, 1]);
+});
+
+test("P018 T02 S-6: 팀 지표는 stats 호출 절과 같은 병합 원장을 쓰고 결산은 결산 체크아웃 원장만 쓴다", POSIX, () => {
+  const f = fixture({ linked: true });
+  const linkedProject = join(f.tree, "projects", "P001_260101_fixture");
+  const projectPath = join(linkedProject, "PROJECT.md");
+  writeFileSync(projectPath, readFileSync(projectPath, "utf8").replace("- 상태: 진행", "- 상태: 진행\n- 팀 측정: v1"));
+  const reviewer = f.member("pace-reviewer");
+  // A main-side review: the completed, fingerprinted row lives in main's ledger only.
+  const verify = f.run(verifyArgs(f.artifact, "--call-agent", "pace-reviewer"));
+  assert.equal(verify.status, 0, verify.stderr || verify.stdout);
+  assert.deepEqual([f.rows().length, f.rows(linkedProject).length, f.rows()[0]?.definition], [1, 0, reviewer.hash]);
+  writeFileSync(join(linkedProject, "TEAM-MEASUREMENT.json"), JSON.stringify({ version: 1, period: { start: null, end: new Date().toISOString(), unit: "representative-task", closed: false } }));
+  const stats = () => {
+    const r = f.run(["project", "stats", "P001", "--json"]);
+    assert.equal(r.status, 0, r.stderr);
+    return JSON.parse(r.stdout);
+  };
+  const roles = (team: { unusedRoleCandidates: { role: string }[] }) => team.unusedRoleCandidates.map(({ role }) => role);
+  const live = stats();
+  assert.equal(live.agentCalls.attempts, 1);
+  assert.equal(roles(live.team).includes("pace-reviewer"), false, "조회 화면은 main 원장의 참여를 센다");
+  // Closing metrics keep the closing checkout's ledger only.
+  writeFileSync(join(linkedProject, "PROJECT-CLOSE.md"), "# P001 fixture — 마감\n\n## 지표\n\n[지표](METRICS.md)\n");
+  const written = f.run(["project", "stats", "P001", "--write"]);
+  assert.equal(written.status, 0, written.stderr || written.stdout);
+  assert.match(readFileSync(join(linkedProject, "METRICS.md"), "utf8"), /- 미사용 검토 후보 pace-reviewer:/);
+
+  // The same ID on both sides is one attempt and one participation; the worktree copy lacks the fingerprint (compatible).
+  const unsigned = JSON.parse(readFileSync(f.file, "utf8").trimEnd());
+  delete unsigned.definition;
+  mkdirSync(join(linkedProject, "calls"), { recursive: true });
+  writeFileSync(join(linkedProject, "calls", "log.jsonl"), JSON.stringify(unsigned) + "\n");
+  const merged = stats();
+  assert.equal(merged.agentCalls.attempts, 1);
+  assert.equal(roles(merged.team).includes("pace-reviewer"), false);
+  // A conflicting fingerprint for the same ID: the call view is unreadable and no ledger participation is counted.
+  writeFileSync(join(linkedProject, "calls", "log.jsonl"), JSON.stringify({ ...unsigned, definition: "0".repeat(64) }) + "\n");
+  const conflict = stats();
+  assert.equal(conflict.agentCalls.state, "unreadable");
+  assert.ok(conflict.team.warnings.includes("호출 원장 판독 실패: 정의를 적재한 호출을 참여로 세지 않는다"));
+  assert.equal(roles(conflict.team).includes("pace-reviewer"), true);
+});
