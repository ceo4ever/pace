diff --git a/AGENTS.md b/AGENTS.md
index 8a2519c..8a7f4fa 100644
--- a/AGENTS.md
+++ b/AGENTS.md
@@ -7,7 +7,7 @@ LLM CLI 세션 시작 훅으로 올라오는 개인 비서 에이전트. TypeScr
 ## 명령
 
 - 검사: `npm run check` (타입 검사 `tsc` + `node --test`)
-- 개발 중 빠른 검사: `pace test changed` — 커밋되지 않은 변경과 기준 브랜치의 `.pace/test-map.json`·`checks`를 사용한다. 구성 채택 전/공통·미분류 변경은 선언된 전체 검사로 전환한다. 전체 검사는 태스크 완료 때 받고, finish는 기준 브랜치 반영 뒤 선언된 기계 검사만 돌린다(`docs/README.md`, 사용자 예시는 `README.md`).
+- 개발 중 빠른 검사: `pace test changed` — 커밋되지 않은 변경과 기준 브랜치의 `.pace/test-map.json`·`checks`를 사용한다. 구성 채택 전/공통·미분류 변경은 선언된 전체 검사로 전환한다. finish는 기준 브랜치를 반영하기 전에 전체 검사(`검사`)를 한 번 돌려 실패하면 막고, 반영 뒤에는 선언된 기계 검사만 돌린다. worktree 안의 check·done·태그 커밋은 절차·형식 지적을 알리기만 한다(`docs/README.md`, 사용자 예시는 `README.md`).
 - 실행: `./bin/pace.ts <명령>` — 개발·테스트는 `PACE_HOME`을 임시 폴더로 지정한다. `~/.pace`은 설치 때 복사한 설치본이다 — 소스 변경은 `bash scripts/install.sh`를 다시 실행해야 반영된다
 
 ## 꼭 지킬 것
diff --git a/docs/README.md b/docs/README.md
index a5bf992..8aa8807 100644
--- a/docs/README.md
+++ b/docs/README.md
@@ -70,7 +70,7 @@
 | Windows 에이전트 | OS 기본 Windows PowerShell 5.1과 .NET Add-Type이 필요하다. 감시자 프로세스에만 실행 정책 Bypass를 적용하며 그룹 정책이나 제한 언어 모드가 준비를 막으면 에이전트를 실행하지 않고 오류를 안내한다 | Windows 실측 |
 | 설치 | `npm install` (devDependencies만) | ✅ |
 | 검사 | `npm run check` — `tsc` 타입 검사 + Node 테스트; Windows는 파일 동시성 4, macOS·Linux는 Node 기본 동시성을 사용. 명시 변경은 `npm test -- --test-concurrency=2` | ✅ 2026-11-19 · P004 T03 전체 5회 연속 실패 0 |
-| 기계 검사 | `npm run typecheck` — 타입 검사. finish가 기준 브랜치를 반영한 뒤 돌린다(전체 검사는 태스크 완료 때 받는다). 선언이 없는 저장소는 finish가 `검사`를 돌린다 | ✅ 2026-11-29 |
+| 기계 검사 | `npm run typecheck` — 타입 검사. finish가 기준 브랜치를 반영한 뒤 돌린다(전체 검사 `검사`는 finish가 반영 전에 한 번 돌린다). 선언이 없는 저장소는 반영 뒤 검사를 생략한다 | ✅ 2026-11-29 |
 | 보안 검사 | `node scripts/secret-scan.ts` — 커밋될 파일의 비밀 원문(제외 목록은 [TESTING](TESTING.md#보안-검사)) | ✅ 2026-10-23 |
 | worktree 준비 | `npm ci --no-audit --no-fund` (새 worktree에 `node_modules`가 없어 `tsc`가 없다. 취약점 조회는 main과 같은 잠금이라 생략 — `의존성 감사`가 맡는다) | ✅ 2026-11-13 |
 | 의존성 감사 | `npm audit --omit=dev` (finish가 잠금 파일이 base 대비 바뀐 브랜치에서만 실행. 런타임 의존성 0이라 보통 생략된다) | ✅ 2026-11-13 |
diff --git a/docs/WORK-PROCESS.md b/docs/WORK-PROCESS.md
index d446e47..bb1aed2 100644
--- a/docs/WORK-PROCESS.md
+++ b/docs/WORK-PROCESS.md
@@ -18,7 +18,7 @@
 
 프로젝트 작업자 역할은 `start --role <팀 구성원 이름>` > PROJECT 머리의 `작업자 역할` > 없음으로 고른다. 기존 worktree에 명시 역할을 적용하려면 `--launch`가 필요하다. 원본 적재와 tier 인자·시작 기록의 요청/관측 구별·재개/복구 경계는 [TEAM의 프로젝트 작업자 역할](TEAM.md#프로젝트-작업자-역할)을 따른다. `pace project new`는 커밋된 팀 원본에 role `lead`가 정확히 하나면 새 PROJECT의 `작업자 역할` 칸을 그 이름으로 채운다(그 밖과 `--no-lazy-fetch`를 모르는 구형 Git은 빈칸). 역할 미지정은 기존 경로이고 start가 숨겨 고르는 자동 lead는 없다.
 
-- 지표: `pace project stats P### [--json]` — 프로젝트·태스크 시간, 도구별 토큰, 게이트 실패, 리뷰 지적 수·개선 후보. main에서도 소유 worktree를 조회한다. `projects/P###_…/log.jsonl`은 커밋하는 사건 기록(`{ts,p,t?,type,by,msg,ok?,src?,ref?,data?,to?,requestId?}` — 시간대 포함 ISO·작성자 cli/agent/coordinator/user·짧은 메시지·수치 data)이며 기록 오류는 명령을 막지 않는다. finish·merge는 프로젝트의 `METRICS.md`(프로젝트 기준·태스크 기준·태스크 밖 집계)와 `projects/METRICS.md`(비교표)를 자동 생성한다. PROJECT-CLOSE `## 지표`는 METRICS.md 링크와 에이전트 해석 1~3줄이며 누락 시 finish 실패. 개선 후보를 메모리·브레인으로 올릴지는 사람이 고른다
+- 지표: `pace project stats P### [--json]` — 프로젝트·태스크 시간, 도구별 토큰, 게이트 실패, 리뷰 지적 수·개선 후보. main에서도 소유 worktree를 조회한다. `projects/P###_…/log.jsonl`은 커밋하는 사건 기록(`{ts,p,t?,type,by,msg,ok?,src?,ref?,data?,to?,requestId?}` — 시간대 포함 ISO·작성자 cli/agent/coordinator/user·짧은 메시지·수치 data)이며 기록 오류는 명령을 막지 않는다. finish·merge는 프로젝트의 `METRICS.md`(프로젝트 기준·태스크 기준·태스크 밖 집계)와 `projects/METRICS.md`(비교표)를 자동 생성한다. PROJECT-CLOSE `## 지표`는 METRICS.md 링크와 에이전트 해석 1~3줄이며 누락은 finish 알림이다. 개선 후보를 메모리·브레인으로 올릴지는 사람이 고른다
 - 새 TASK의 `TASK 형식: v2`는 증명 범위와 비어 있지 않은 판정 주체, 증명 범위 안의 `구현 후 reviewer: 필요|생략 — 이유` 한 줄을 요구한다(줄 형식은 check·done·사전 verify·review-hand가 예약 전에 확인하고, 판단 내용은 사전 reviewer가 판정한다. 구현 후 배정은 [태스크 단계](../skills/pace-project-dev/references/task-steps.md) 4단계)(기준·테스트 앞 배치는 템플릿 관례이며 게이트의 순서 검사는 아니다). 게이트·verify·수동 reviewer는 같은 표지로 나누며 표지 없는 옛 TASK에는 새 규칙을 강제하지 않는다. 구조 검사와 의미 판정의 경계는 reviewer.md의 TASK 증명 범위 절을 따른다. 표지 제거·허위 기록의 우회와 의미·진정성은 기계가 보증하지 않는다.
 - 새 태스크의 `사전 검토: v1`은 `PRE-REVIEW.json`의 마지막 판정·대상 해시·증거를 check/done/finish에서 확인한다. 작성법과 교차 대체 조건은 `skills/pace-project-dev/references/reviewer.md`의 사전 검토 기록 v1을 따른다. 과거 마커 없는 태스크는 기존 방식이며, 마커와 기록 삭제·허위 기록 우회 및 검토 의미·실제 선행 시점은 기계가 보증하지 않는다.
 - 검토 원장 decision의 `by: pm|user`는 프로젝트 사건의 `by: agent|coordinator|user`와 별개다. 옛 결정의 주체는 unknown이다. 도구 계약은 [AGENT-CALL](AGENT-CALL.md), 영향 분류·허브의 장애 대응·승인 원문 확인은 [결정 권한 정본](../skills/pace-project-dev/references/decision-rights.md)을 따른다.
@@ -68,7 +68,7 @@
 ## 선언 명령과 커밋 게이트
 
 - 선언 명령: `검사`·`보안 검사`·`worktree 준비`·`의존성 감사`는 실행 전에 명령을 출력한다. `의존성 감사`(선택)는 finish가 보안 검사 뒤, 잠금 파일(`package-lock.json`·`pnpm-lock.yaml`·`yarn.lock`·`poetry.lock`·`uv.lock`·`Cargo.lock`·`go.sum` 등)이 base 대비 바뀐 브랜치에서만 실행하고 실패하면 멈춘다 — 같은 잠금을 다시 조회하지 않는다. 기존 패키지의 새 취약점은 main 주기 점검이 맡는다(하네스 밖). worktree 선언이 main과 다르면 main 선언을 쓰며 차이를 알린다. main에 선언이 없으면 worktree 선언을 사용한다. 명령이 부르는 작업본 스크립트까지 격리하는 기능은 아니다.
-- 커밋 게이트: start가 저장소 git 내부에 PACE commit-msg 훅(`# PACE commit gate v1`)을 멱등 설치한다. 사용자 훅·링크·외부 또는 상대 hooksPath는 덮어쓰지 않고 경고한다. project/P### 브랜치의 `(P###/T##)` 태그마다 check 실패 시 커밋을 거부한다. pace 부재는 경고 후 허용한다. 훅 검사는 로그를 쓰지 않는다. finish는 완료 태스크의 태그 커밋 존재를 확인하므로 무태그 우회 이력도 마감에서 드러난다.
+- 커밋 게이트: start가 저장소 git 내부에 PACE commit-msg 훅(`# PACE commit gate v1`)을 멱등 설치한다. 사용자 훅·링크·외부 또는 상대 hooksPath는 덮어쓰지 않고 경고한다. project/P### 브랜치의 `(P###/T##)` 태그마다 check를 돌려 절차·형식 지적은 알림으로 보이고 커밋을 허용하며, 경로 안전 거부만 커밋을 거부한다. pace 부재는 경고 후 허용한다. 훅 검사는 로그를 쓰지 않는다. finish는 완료 태스크의 태그 커밋 존재를 확인하므로 무태그 우회 이력도 마감에서 드러난다.
 
 ## 작업자 모델 설정
 
diff --git a/skills/pace-project-dev/SKILL.md b/skills/pace-project-dev/SKILL.md
index 2f36911..42e110b 100644
--- a/skills/pace-project-dev/SKILL.md
+++ b/skills/pace-project-dev/SKILL.md
@@ -62,7 +62,7 @@ main에서 worktree 파일을 절대 경로로 고치지 않는다 — 프로젝
 ## 4. finish → merge
 
 1. 모든 태스크가 `완료`(또는 `보류`)면 PROJECT-CLOSE.md를 쓴다 — 기준 대조와 별도 **목표 달성 판정**([goal-review.md](references/goal-review.md)). 목표 미달/미확인은 게이트 통과로 덮지 않고 해당 위 단계 보완·합의 변경 질문으로 올린다. 구성·보안·지표는 [finish.md](references/finish.md).
-2. `pace project finish P###` — 검사 항목은 [finish.md](references/finish.md). 실패를 고치고 다시 실행한다. 기준 브랜치가 앞서 있으면 finish 전에 PM이 반영한다: 먼저 rebase, 충돌이 반복되거나 풀기 어려우면 기준 브랜치를 merge한다(어느 쪽인지는 PM이 상황을 보고 정한다). finish는 반영 방법을 묻지 않고, 반영 뒤에는 선언된 `기계 검사`만 돌린다 — 전체 검사와 허가 범위 확인은 태스크 완료 때 받는다.
+2. `pace project finish P###` — 검사 항목은 [finish.md](references/finish.md). 앞선 기준 브랜치는 PM이 먼저 반영한다(rebase, 어려우면 merge). finish는 반영 전 `검사`, 반영 뒤 `기계 검사`를 돌리고 형식 지적은 알리기만 한다.
    `finish` 직전·직후에 같은 검사를 따로 반복하지 않는다([verification.md](references/verification.md)).
 3. **자체 판단 대조** — finish가 통과한 뒤 `worker_done`·완료 보고 전에 워크트리 PM이 log.jsonl의 `자체 판단` 결정을 백로그·PROJECT.md 합의(목적·기준·범위)와 대조한다. 합의를 바꾼 것이 있으면 보고 전에 §6으로 올리고, 없으면 "대조: 변경 없음"을 보고에 적는다.
 4. 지표(`pace project stats`)·남은 일·브레인 정리는 [finish.md](references/finish.md).
diff --git a/skills/pace-project-dev/references/commands.md b/skills/pace-project-dev/references/commands.md
index 1fa745f..71dc407 100644
--- a/skills/pace-project-dev/references/commands.md
+++ b/skills/pace-project-dev/references/commands.md
@@ -4,10 +4,10 @@ SKILL.md에서 옮긴 문서다. `done`·`check` 등 태스크 마감 명령이
 
 ## 태스크 마감 명령의 동작
 
-   start가 Git 내부 commit-msg 훅을 멱등 설치한다. 프로젝트 브랜치의 태스크 태그는 check 실패 시 커밋을 막는다. 사용자 훅·링크·외부 또는 상대 hooksPath는 보존하고 pace가 없으면 경고 후 통과한다. 훅 check는 로그를 쓰지 않는다. finish는 완료 태스크의 태그 커밋 존재도 확인한다.
+   start가 Git 내부 commit-msg 훅을 멱등 설치한다. 프로젝트 브랜치의 태스크 태그는 check를 돌려 지적을 알림으로 보이고, 경로 안전 거부일 때만 커밋을 막는다. 사용자 훅·링크·외부 또는 상대 hooksPath는 보존하고 pace가 없으면 경고 후 통과한다. 훅 check는 로그를 쓰지 않는다. finish는 완료 태스크의 태그 커밋 존재도 확인한다.
    선언 명령(`검사`·`보안 검사`·`worktree 준비`)은 실행 전 출력하며 worktree 선언이 base와 다르면 base 선언을 사용한다(base 선언이 없으면 worktree 선언). 명령이 호출하는 스크립트는 작업본에서 실행된다.
-   `done`은 check를 다시 돌려 통과할 때만 TASK.md 상태·태스크 표 상태를 `완료`로, 같은 번호 BR 파일·BACKLOG.md 표를 `완료`로, 다른 완료 태스크의 빈·낡은 커밋 칸을 git 이력의 가장 최근 `(P###/T0n)` 커밋 해시로 맞춘다. 커밋은 하지 않는다. check가 실패하거나, 같은 번호 BR 파일·`- 상태:` 줄·BACKLOG.md의 `## 진행 현황` 행이 없으면 아무것도 바꾸지 않고 멈춘다. 상태·커밋 칸은 손으로 고치지 않는다 — 자기 커밋 해시는 다음 태스크의 `done`이나 `finish`가 채운다.
-   `check`가 보는 것: TASK-CLOSE의 `판정: 통과`, TASK.md 기준 `T-n`이 모두 기준 대조에 `통과`로 있음, 단위 테스트·E2E·리뷰·남긴 것 절이 비지 않음(해당 없으면 "해당 없음"), 적힌 `evidence/…` 파일이 있음. 상태 칸은 보지 않는다.
+   `done`은 check를 다시 돌려 절차·형식 지적은 알림으로 보이고(경로 안전 거부면 멈춘다) TASK.md 상태·태스크 표 상태를 `완료`로, 같은 번호 BR 파일·BACKLOG.md 표를 `완료`로, 다른 완료 태스크의 빈·낡은 커밋 칸을 git 이력의 가장 최근 `(P###/T0n)` 커밋 해시로 맞춘다. 커밋은 하지 않는다. 경로 안전 거부가 있거나, 같은 번호 BR 파일·`- 상태:` 줄·BACKLOG.md의 `## 진행 현황` 행이 없으면 아무것도 바꾸지 않고 멈춘다. 상태·커밋 칸은 손으로 고치지 않는다 — 자기 커밋 해시는 다음 태스크의 `done`이나 `finish`가 채운다.
+   `check`가 보는 것: TASK-CLOSE의 `판정: 통과`, TASK.md 기준 `T-n`이 모두 기준 대조에 `통과`로 있음, 단위 테스트·E2E·리뷰·남긴 것 절이 비지 않음(해당 없으면 "해당 없음"), 적힌 `evidence/…` 파일이 있음. 상태 칸은 보지 않는다. 빠진 것은 알림으로 출력하고 `gate` 사건에 수와 분류만 남기며 종료 코드는 0이다 — 경로 안전 거부(링크·일반 파일 아님·안전하지 않은 경로·숨긴 추적 상태)만 실패한다.
 
 ## 결정·리뷰 기록 (`pace project log`)
 
diff --git a/skills/pace-project-dev/references/finish.md b/skills/pace-project-dev/references/finish.md
index 74a2079..4a7ee2e 100644
--- a/skills/pace-project-dev/references/finish.md
+++ b/skills/pace-project-dev/references/finish.md
@@ -10,7 +10,7 @@ PROJECT-CLOSE의 `## 지표`에는 `[지표 집계](METRICS.md)` 링크와 에
 
 ## `finish`가 하는 일
 
-태스크 check(허가 범위는 태스크 완료 때 확인한 것으로 두고 다시 검사하지 않는다), PROJECT-CLOSE 형식, 정본 반영 ↔ diff, 비밀 노출, 브레인 lint, 보안 검사 명령, 의존성 감사(선언됐고 잠금 파일이 base 대비 바뀐 때만), 목차 재생성, 기준 브랜치 반영(이미 반영돼 있으면 건너뛰고, 아니면 main 위로 rebase), 기계 검사 명령(선언이 없으면 검사 명령), 커밋 칸 해시(반영 뒤 해시로), `병합 대기` 커밋. 실패하면 이유를 고치고 다시 돈다. rebase 충돌은 목차 외에는 멈춘다 — PM이 rebase를 이어 가거나 기준 브랜치를 merge해 반영한 뒤 finish를 다시 실행한다. 기계 검사가 프로젝트와 무관해 보이는 이유로 실패하면 같은 명령을 기준 브랜치에서도 돌려 가린다: 기준 브랜치에서도 실패하면 프로젝트 문제가 아니므로 허브가 처리를 정하고, 기준 브랜치에서 통과하면 반영이 만든 문제이므로 고친다.
+태스크 check(허가 범위는 태스크 완료 때 확인한 것으로 두고 다시 검사하지 않는다), PROJECT-CLOSE 형식, 정본 반영 ↔ diff, 비밀 노출, 브레인 lint, 보안 검사 명령, 의존성 감사(선언됐고 잠금 파일이 base 대비 바뀐 때만), 목차 재생성, 전체 검사 명령(`검사` — 기준 브랜치 반영 전에 한 번), 기준 브랜치 반영(이미 반영돼 있으면 건너뛰고, 아니면 main 위로 rebase), 기계 검사 명령(반영 뒤, 선언이 없으면 생략), 커밋 칸 해시(반영 뒤 해시로), `병합 대기` 커밋. 태스크 check·PROJECT-CLOSE 형식·정본 반영·브레인 행·브레인 lint 지적은 알림으로 출력하고 막지 않는다. 비밀 노출·보안 검사·전체 검사·기계 검사·태스크 상태·태스크 커밋·경로 안전이 실패하면 이유를 고치고 다시 돈다. rebase 충돌은 목차 외에는 멈춘다 — PM이 rebase를 이어 가거나 기준 브랜치를 merge해 반영한 뒤 finish를 다시 실행한다. 기계 검사가 프로젝트와 무관해 보이는 이유로 실패하면 같은 명령을 기준 브랜치에서도 돌려 가린다: 기준 브랜치에서도 실패하면 프로젝트 문제가 아니므로 허브가 처리를 정하고, 기준 브랜치에서 통과하면 반영이 만든 문제이므로 고친다.
 
 ## 지표 확인 (`stats`)
 
diff --git a/skills/pace-project-dev/references/testing.md b/skills/pace-project-dev/references/testing.md
index 85a5912..31d9a49 100644
--- a/skills/pace-project-dev/references/testing.md
+++ b/skills/pace-project-dev/references/testing.md
@@ -39,7 +39,7 @@ TASK.md 테스트 표에 기준(`T-n`)마다 한 줄 이상. **가장 싼 충분
 - 원인 불명 실패, 실행마다 결과가 다른 테스트
 - 여러 곳이 쓰는 부분(상태 전이·권한·CLI 목록·오류 코드·기록 형식)을 건드렸다
 
-finish는 기준 브랜치를 반영한 뒤 기계 검사만 돌린다. 회귀는 태스크 완료 때 전체 검사로 잡는다.
+finish는 기준 브랜치를 반영하기 전에 전체 검사를 한 번 돌려 회귀를 막고, 반영한 뒤에는 기계 검사만 돌린다.
 
 ## 개발 중 선택 검사와 전체 회귀
 
diff --git a/src/project/harness.ts b/src/project/harness.ts
index 035e7d2..43cca3f 100644
--- a/src/project/harness.ts
+++ b/src/project/harness.ts
@@ -3,7 +3,7 @@ import { InputSnapshot } from "../core/input-snapshot.ts";
 import { assertTeamFinishDestination, assertTeamFinishInputs, assertTeamFinishScope, checkedTeamTarget, commitTeamFinish, hasTeamFinishHistory, teamFinishFile, writeTeamFinish } from "./team-finish.ts";
 import { resolveWorkerRole, roleInstruction, soleLeadRole, startRoleRecord, type WorkerRole } from "../team/worker-role.ts";
 import { safeTeamPath } from "../team/store.ts";
-import { hasPermissionReview, reviewIssues, taskPlanWarnings, workingReview, type PermissionCheck, type ReviewCandidate } from "./pre-review.ts";
+import { hasPermissionReview, reviewIssues, taskPlanWarnings, UNSAFE_PATH, UNSAFE_TASK_MODE, workingReview, type PermissionCheck, type ReviewCandidate } from "./pre-review.ts";
 import { APPLIED_REVIEW, isGitObject, permissionPath, type ApprovedTaskEdit, type ReviewPermission } from "./review-permission.ts";
 import { shellState } from "./shell-result.ts";
 import { generateDashboard, refreshDashboard } from "./dashboard.ts";
@@ -17,7 +17,7 @@ import { hasSecret, isCodeFile } from "./secrets.ts";
 export { hasSecret } from "./secrets.ts";
 import { assertMetricsDestination, refreshProjectMetrics, metricsSummaryIssues, collectDashboard } from "./metrics-report.ts";
 import { assertTeamCommitReceipts } from "./team-input.ts";
-import { recordMetric, metricDir, failureReason } from "./metrics.ts";
+import { recordMetric, metricDir, failureReason, noticeData } from "./metrics.ts";
 import { spawnSync } from "node:child_process";
 import { createHash, randomBytes } from "node:crypto";
 import { chmodSync, existsSync, lstatSync, mkdirSync, readFileSync, readlinkSync, readdirSync, realpathSync, statSync, unlinkSync, writeFileSync, renameSync } from "node:fs";
@@ -62,7 +62,10 @@ export interface ProjectRef {
 
 export interface Report {
   ok: boolean;
+  /** Blocking problems: the command fails. */
   issues: string[];
+  /** Procedure/format findings inside a worktree: shown and logged as counts, never blocking. */
+  notices?: string[];
   notes: string[];
   reviewEdit?: ApprovedTaskEdit;
 }
@@ -1070,6 +1073,7 @@ function writeBacklogState(repo: Repo, change: { path: string; text: string } |
  */
 function doneTaskRaw(repo: Repo, id: string, taskId: string): Report {
   if (!/^T\d{2}$/i.test(taskId)) throw new HarnessError(`태스크 번호 형식이 아니다: ${taskId} (T01처럼)`);
+  // Procedure findings are notices: done still records completion. Only path-safety rejections stop it.
   const report = checkTaskRaw(repo, id, taskId);
   if (!report.ok) return report;
   const ref = findProject(repo, id);
@@ -1077,6 +1081,7 @@ function doneTaskRaw(repo: Repo, id: string, taskId: string): Report {
   const dir = taskDir(repo, ref, want);
   const writes = new Map<string, string>();
   const taskPath = join(dir, "TASK.md");
+  if (!existsSync(taskPath)) throw new HarnessError(`${ref.id} ${want}: TASK.md가 없다`);
   if (report.reviewEdit) {
     const path = relativeGitPath(repo.root, join(dir, APPLIED_REVIEW));
     if (workingPathKind(repo.root, path) === "unsafe") {
@@ -1139,7 +1144,7 @@ function doneTaskRaw(repo: Repo, id: string, taskId: string): Report {
   }
   const notes = [...report.notes, `${ref.id} ${want} 완료${filled.filled.length > 0 ? ` · 커밋 칸 ${filled.filled.join(", ")}` : ""}`];
   notes.push(changed.length > 0 ? `바뀐 파일(커밋은 직접): ${changed.join(", ")}` : "바뀐 파일 없음 — 이미 완료");
-  return { ok: true, issues: [], notes };
+  return { ok: true, issues: [], notices: report.notices ?? [], notes };
 }
 
 function taskDir(repo: Repo, ref: ProjectRef, taskId: string): string {
@@ -1243,6 +1248,13 @@ function indexTaskFiles(repo: Repo, dir: string): TaskCandidateFiles {
 function candidateReviewAt(dir: string, source: TaskCandidateFiles): ReviewCandidate {
   return {
     hasEntry: (path) => source.hasEntry(join(dir, path)),
+    unsafeEntry: (path) => {
+      const parts = path.split("/");
+      return parts.some((_, index) => {
+        const mode = source.mode(join(dir, ...parts.slice(0, index + 1)));
+        return mode !== null && (index === parts.length - 1 ? !/^100(644|755)$/.test(mode) : mode !== "040000");
+      });
+    },
     hasProof: (path) => source.hasProof(join(dir, path)),
     readText: (path) => source.readText(join(dir, path)),
     taskMode: (path) => source.mode(join(dir, path)),
@@ -1268,7 +1280,9 @@ function workingPathKind(root: string, path: string): "file" | "missing" | "unsa
   return "unsafe";
 }
 
-function permissionScopeIssues(repo: Repo, ref: ProjectRef, dir: string, permission: ReviewPermission, candidate?: TaskCandidateFiles): string[] {
+/** `unsafe` collects the returned messages that are path-safety rejections; the rest are procedure findings. */
+function permissionScopeIssues(repo: Repo, ref: ProjectRef, dir: string, permission: ReviewPermission, candidate: TaskCandidateFiles | undefined, unsafe: Set<string>): string[] {
+  const reject = (message: string) => { unsafe.add(message); return [message]; };
   const read = (args: string[]) => gitSpawn(repo.root, args, REVIEW_GIT_ENV);
   const headResult = candidate?.head ? null : read(["rev-parse", "--verify", "HEAD"]);
   const head = candidate?.head ?? headResult?.stdout.trim();
@@ -1296,9 +1310,9 @@ function permissionScopeIssues(repo: Repo, ref: ProjectRef, dir: string, permiss
   if (!candidate) {
     const flags = read(["ls-files", "-v", "-z"]);
     if (flags.status !== 0 || flags.stdout.split("\0").some((entry) => entry && !entry.startsWith("H "))) {
-      return ["작업본에서 추적 상태가 숨겨졌거나 확인할 수 없다"];
+      return reject("작업본에서 추적 상태가 숨겨졌거나 확인할 수 없다");
     }
-    if (permission.paths.some((path) => workingPathKind(repo.root, path) === "unsafe")) return ["허가 경로가 일반 파일 경로로 확인되지 않는다"];
+    if (permission.paths.some((path) => workingPathKind(repo.root, path) === "unsafe")) return reject("허가 경로가 일반 파일 경로로 확인되지 않는다");
   }
   const changes = (args: string[]) => read(["-c", "core.fileMode=true", "-c", "core.fsmonitor=false", "diff", "--no-ext-diff", "--no-renames", "--no-relative", "--raw", "--abbrev=64", "-z", ...args, "--"]);
   const history = base === head ? null : read(["log", "--format=", "--no-ext-diff", "--no-renames", "--raw", "--abbrev=64", "-m", "-z", `${base}..${head}`, "--"]);
@@ -1315,12 +1329,15 @@ function permissionScopeIssues(repo: Repo, ref: ProjectRef, dir: string, permiss
       const meta = view === 3 ? null : /^:(\d{6}) (\d{6}) [a-f0-9]+ [a-f0-9]+ [AMD][0-9]*$/.exec(item);
       if (view !== 3 && !meta) return ["후보의 Git 변경 형식을 확인하지 못했다"];
       const path = meta ? parts[++index] : item;
-      if (!permissionPath(path)) return ["후보의 변경 경로가 안전하지 않다"];
+      if (!permissionPath(path)) return reject("후보의 변경 경로가 안전하지 않다");
       const legalMode = !meta || [meta[1], meta[2]].every((mode) => /^(000000|100644|100755)$/.test(mode ?? "")) &&
         (meta[1] === "000000" || meta[2] === "000000" || meta[1] === meta[2]);
       const workingSafe = view !== 2 && view !== 3 || workingPathKind(repo.root, path) === (meta?.[2] === "000000" ? "missing" : "file");
       if ((!administrative.has(path) && !insideTask(path) && !permitted.has(path)) || !legalMode || !workingSafe) {
-        errors.add(`허가 범위 밖이거나 일반 파일 변경으로 확인할 수 없다 — ${path}`);
+        const message = `허가 범위 밖이거나 일반 파일 변경으로 확인할 수 없다 — ${path}`;
+        errors.add(message);
+        // Out of scope alone is procedure. A link, special mode or unsafe working path keeps blocking.
+        if (!legalMode || !workingSafe) unsafe.add(message);
       }
     }
   }
@@ -1350,12 +1367,17 @@ function checkEvidencePaths(dir: string, text: string, label: string, issues: st
   return seen.size;
 }
 
-/** scopeVerified: 완료 처리 때 허가 범위를 이미 확인한 태스크를 마감에서 다시 볼 때 — 이력으로 범위를 다시 검사하지 않는다. */
+/**
+ * scopeVerified: 완료 처리 때 허가 범위를 이미 확인한 태스크를 마감에서 다시 볼 때 — 이력으로 범위를 다시 검사하지 않는다.
+ * 절차·형식 지적은 `notices`로 알리기만 한다(워크트리 안은 되돌릴 수 있다). 경로 안전 거부만 `issues`로 막는다.
+ */
 function checkTaskRaw(repo: Repo, id: string, taskId: string, candidate?: TaskCandidateFiles, scopeVerified = false): Report {
   const ref = findProject(repo, id);
   requireOwnWorktree(repo, ref, "check");
   const dir = taskDir(repo, ref, taskId);
   const issues: string[] = [];
+  const blocking: string[] = [];
+  const unsafe = new Set<string>([UNSAFE_TASK_MODE, UNSAFE_PATH]);
   const label = `${ref.id} ${taskId.toUpperCase()}`;
   const contractPath = join(dir, "TASK.md");
   const closePath = join(dir, "TASK-CLOSE.md");
@@ -1385,9 +1407,12 @@ function checkTaskRaw(repo: Repo, id: string, taskId: string, candidate?: TaskCa
     contract = null;
   }
   const notes = contract === null ? [] : taskPlanWarnings(contract, taskId).map(warning => `${label}: 계획 경고 · ${warning}`);
-  if (close === null) return { ok: false, issues: [`${label}: TASK-CLOSE.md가 없다`], notes };
-  if (!/^- 태스크: .*판정: 통과/m.test(close)) issues.push(`${label}: 판정이 "통과"가 아니다`);
-  if (contract === null) return { ok: false, issues: [`${label}: 검사 후보의 TASK.md가 없다`], notes: [] };
+  // 후보에 있는데 읽을 수 없는 항목은 링크·특수 파일이다 — 없는 것과 달리 막는다.
+  const unreadable = [closePath, contractPath].filter((path, index) => candidate?.hasEntry(path) && (index === 0 ? close : contract) === null);
+  if (unreadable.length) return { ok: false, issues: unreadable.map((path) => `${label}: 검사 후보의 ${basename(path)} ${UNSAFE_PATH}`), notes: [] };
+  if (close === null) issues.push(`${label}: TASK-CLOSE.md가 없다`);
+  else if (!/^- 태스크: .*판정: 통과/m.test(close)) issues.push(`${label}: 판정이 "통과"가 아니다`);
+  if (contract === null) return { ok: true, issues: [], notices: [...issues, `${label}: 검사 후보의 TASK.md가 없다`], notes: [] };
   const reader = candidate ? candidateReviewAt(dir, candidate) : working;
   const gate: PermissionCheck = { required, checkScope: (permission) => {
     if (scopeVerified) return [];
@@ -1399,17 +1424,19 @@ function checkTaskRaw(repo: Repo, id: string, taskId: string, candidate?: TaskCa
       if (completed.status !== 0 || !isGitObject(commit)) return ["검사 후보에 태스크 완료 커밋이 없다"];
       range = { ...candidate, head: commit };
     }
-    return permissionScopeIssues(repo, ref, dir, permission, range);
+    return permissionScopeIssues(repo, ref, dir, permission, range, unsafe);
   } };
-  issues.push(...reviewIssues(dir, contract, reader, gate).map(issue => `${label}: ${issue}`));
+  const reviewed = reviewIssues(dir, contract, reader, gate).map(issue => `${label}: ${issue}`);
+  issues.push(...reviewed);
   // Staging can leave a different TASK in the index than the reader just approved.
   // Use the working approval to check any staged TASK without requiring unrelated evidence to be staged before done.
-  if (required && !candidate && index && issues.length === 0) {
+  // It also runs when the working review has findings: a staged link must still be refused.
+  if (required && !candidate && index) {
     const indexMode = index.mode(contractPath);
     const indexContract = index.readText(contractPath);
     if (indexMode !== (headFiles?.mode(contractPath) ?? null) || indexContract !== (headFiles?.readText(contractPath) ?? null)) {
-      if (indexContract === null) issues.push(`${label}: index의 검토 대상이 일반 파일로 확인되지 않는다 · 범위 재검토 필요`);
-      else {
+      if (indexContract === null) blocking.push(`${label}: index의 검토 대상이 일반 파일로 확인되지 않는다 · 범위 재검토 필요`);
+      else if (reviewed.length === 0) {
         const staged = { ...working, taskMode: () => indexMode };
         issues.push(...reviewIssues(dir, indexContract, staged, { required }).map(issue => `${label} index: ${issue}`));
       }
@@ -1418,17 +1445,24 @@ function checkTaskRaw(repo: Repo, id: string, taskId: string, candidate?: TaskCa
   if (candidate && gate.edit && reader.readText(APPLIED_REVIEW) !== reviewEditText(gate.edit)) {
     issues.push(`${label}: 허용 TASK 변경의 증거가 후보와 다르다 — done으로 기록한다`);
   }
-  checkCriteria(contract, close, "T", label, issues);
   const headings = ["## 단위 테스트", "## E2E", "## 리뷰", "## 남긴 것"];
-  for (const heading of headings) {
-    const section = sectionBody(close, heading);
-    if (section === null) issues.push(`${label}: ${heading} 절이 없다`);
-    else if (section.replace(/<!--[\s\S]*?-->/g, "").trim() === "") issues.push(`${label}: ${heading} 절이 비었다`);
+  let evidence = 0;
+  if (close !== null) {
+    checkCriteria(contract, close, "T", label, issues);
+    for (const heading of headings) {
+      const section = sectionBody(close, heading);
+      if (section === null) issues.push(`${label}: ${heading} 절이 없다`);
+      else if (section.replace(/<!--[\s\S]*?-->/g, "").trim() === "") issues.push(`${label}: ${heading} 절이 비었다`);
+    }
+    evidence = checkEvidencePaths(dir, close, label, issues, candidate);
   }
-  const evidence = checkEvidencePaths(dir, close, label, issues, candidate);
   const criteria = tableRows(contract, "## 기준").map((r) => r[0]!).filter((c) => /^T-\d+$/.test(c));
-  if (issues.length === 0) notes.unshift(`확인: 판정 통과 · 기준 ${criteria.length}개(${criteria.join(", ")}) 모두 통과 · 절 ${headings.length}개 · 증거 파일 ${evidence}개`);
-  return { ok: issues.length === 0, issues, notes, ...(gate.edit ? { reviewEdit: gate.edit } : {}) };
+  // Path-safety rejections are tagged where they are produced; everything else is a notice.
+  const isUnsafe = (issue: string) => [...unsafe].some((message) => issue.endsWith(message) || issue.includes(`${message} · `));
+  blocking.unshift(...issues.filter(isUnsafe));
+  const notices = issues.filter((issue) => !isUnsafe(issue));
+  if (issues.length === 0 && blocking.length === 0) notes.unshift(`확인: 판정 통과 · 기준 ${criteria.length}개(${criteria.join(", ")}) 모두 통과 · 절 ${headings.length}개 · 증거 파일 ${evidence}개`);
+  return { ok: blocking.length === 0, issues: blocking, notices, notes, ...(gate.edit ? { reviewEdit: gate.edit } : {}) };
 }
 
 function stripComments(text: string): string {
@@ -1631,6 +1665,8 @@ function finishProjectRaw(repo: Repo, id: string, attempt: { source?: string; pr
   }
   const issues: string[] = [];
   const notes: string[] = [];
+  // 절차·형식 지적(태스크·PROJECT-CLOSE·정본 반영·브레인)은 알리기만 한다. 문은 전체 검사·비밀·보안·상태·커밋에서 막는다.
+  const notices: string[] = [];
   let projectRel = relativeGitPath(repo.root, join(projectsRoot(repo.root), ref.dir));
   const finishGit = (args: string[], env?: Record<string, string>) => gitSpawn(repo.root, args, env);
   const initialHead = git(repo.root, ["rev-parse", "--verify", "HEAD"]);
@@ -1639,8 +1675,20 @@ function finishProjectRaw(repo: Repo, id: string, attempt: { source?: string; pr
   const originalBase = mainDirect ? initialHead : git(repo.root, ["rev-parse", "--verify", baseRef], true);
   if (!originalBase) {
     attempt.preserveLog = true;
-    return { ok: false, issues: ["마감 기준 브랜치를 확인할 수 없다: 기준을 확인하고 finish를 다시 실행한다"], notes };
-  }
+    return { ok: false, issues: ["마감 기준 브랜치를 확인할 수 없다: 기준을 확인하고 finish를 다시 실행한다"], notes, notices };
+  }
+  // 전체 검사(`검사`)는 main을 반영하기 전에 한 번 돌린다. 반영 뒤에는 기계 검사만 돈다.
+  let fullCheck: string | null = null;
+  const runFullCheck = (): string | undefined => {
+    fullCheck = executionCommand(repo, repo.root, "검사");
+    if (fullCheck === null) { notes.push("경고: 검사 명령이 선언되지 않았다 (docs/README.md 환경)"); return undefined; }
+    const before = git(repo.root, ["rev-parse", "HEAD"]);
+    const r = run(repo.root, fullCheck, CHECK_TIMEOUT_MS);
+    if (!r.ok) return `검사 실패: ${fullCheck}\n${r.output.slice(-2000)}`;
+    if (git(repo.root, ["rev-parse", "HEAD"]) !== before) return "검사 중 HEAD가 바뀌었다: 생성된 커밋을 보존하고 확인 뒤 finish를 다시 실행한다";
+    notes.push(`검사 통과: ${fullCheck}`);
+    return undefined;
+  };
   let initialTeamRequired = false;
   try {
     initialTeamRequired = teamRetrospectiveRequired(repo.root, projectRel);
@@ -1652,28 +1700,31 @@ function finishProjectRaw(repo: Repo, id: string, attempt: { source?: string; pr
         : undefined;
       if (history) {
         attempt.preserveLog = true;
-        return { ok: false, issues: [history], notes };
+        return { ok: false, issues: [history], notes, notices };
       }
     }
     if (initialTeamRequired) {
       if (!cleanTeamWorktree(repo.root) || git(repo.root, ["rev-parse", "--verify", "HEAD"]) !== initialHead) {
         attempt.preserveLog = true;
-        return { ok: false, issues: [reviewedTeamWorktree], notes };
+        return { ok: false, issues: [reviewedTeamWorktree], notes, notices };
       }
+      const checkFailure = runFullCheck();
+      if (checkFailure) return { ok: false, issues: [checkFailure], notes, notices };
+      if (!cleanTeamWorktree(repo.root)) return { ok: false, issues: ["검사 뒤 staged/unstaged 자료가 바뀌었다: 확인·커밋하고 finish를 다시 실행한다"], notes, notices };
       if (!mainDirect) {
         const conflict = rebaseOnto(repo.root, repo.base, notes, originalBase);
-        if (conflict.length) return { ok: false, issues: conflict, notes };
+        if (conflict.length) return { ok: false, issues: conflict, notes, notices };
         ref = findProject(repo, id);
         projectRel = relativeGitPath(repo.root, join(projectsRoot(repo.root), ref.dir));
         if (!teamRetrospectiveRequired(repo.root, projectRel)) {
-          return { ok: false, issues: ["팀 채택 근거가 rebase/검사 중 사라졌다: 팀 측정 입력을 복원하고 다시 마감한다"], notes };
+          return { ok: false, issues: ["팀 채택 근거가 rebase/검사 중 사라졌다: 팀 측정 입력을 복원하고 다시 마감한다"], notes, notices };
         }
         assertTeamFinishDestination(repo.root, projectRel, ref.id);
       }
       candidateHead = git(repo.root, ["rev-parse", "--verify", "HEAD"]);
       if (!cleanTeamWorktree(repo.root)) {
         attempt.preserveLog = true;
-        return { ok: false, issues: [reviewedTeamWorktree], notes };
+        return { ok: false, issues: [reviewedTeamWorktree], notes, notices };
       }
       issues.push(...handoffCommitPrivacyIssues(repo.root, candidateHead, mainDirect ? undefined : originalBase));
       issues.push(...validateTeamFinishCandidate(repo, ref, projectRel, candidateHead, finishGit));
@@ -1712,7 +1763,9 @@ function finishProjectRaw(repo: Repo, id: string, attempt: { source?: string; pr
     else {
       const useCandidate = initialTeamRequired || hasPermissionReview(candidateReviewAt(taskDir(repo, ref, taskId!), taskCandidate));
       // 허가 범위는 태스크 완료 때 확인했다. 마감은 기준 브랜치를 반영한 뒤(rebase·merge)의 이력으로 다시 검사하지 않는다.
-      issues.push(...checkTaskRaw(repo, id, taskId!, useCandidate ? taskCandidate : undefined, true).issues);
+      const taskReport = checkTaskRaw(repo, id, taskId!, useCandidate ? taskCandidate : undefined, true);
+      issues.push(...taskReport.issues);
+      notices.push(...(taskReport.notices ?? []));
       // 승인된 선반영 뒤에도 태스크 커밋은 HEAD의 조상이다. 다른 브랜치의 태그는 인정하지 않는다.
       const commits = git(repo.root, ["log", "-1", "--format=%h", "-F", `--grep=(${ref.id}/${taskId})`, "HEAD"]);
       if (commits === "") issues.push(`${taskId}: 태스크 커밋이 없다 — (${ref.id}/${taskId})`);
@@ -1754,15 +1807,15 @@ function finishProjectRaw(repo: Repo, id: string, attempt: { source?: string; pr
   const closePath = projectFile(repo, ref, "PROJECT-CLOSE.md");
   if (existsSync(closePath)) assertMetricsDestination(repo, ref);
   const close = existsSync(closePath) ? readFileSync(closePath, "utf8") : null;
-  if (close === null) issues.push("PROJECT-CLOSE.md가 없다");
+  if (close === null) notices.push("PROJECT-CLOSE.md가 없다");
   else {
-    checkCriteria(project, close, "P", ref.id, issues);
-    issues.push(...metricsSummaryIssues(close));
+    checkCriteria(project, close, "P", ref.id, notices);
+    notices.push(...metricsSummaryIssues(close));
     const security = sectionBody(close, "## 보안");
-    if (security === null || stripComments(security).trim() === "") issues.push("PROJECT-CLOSE: ## 보안 절이 비었다");
+    if (security === null || stripComments(security).trim() === "") notices.push("PROJECT-CLOSE: ## 보안 절이 비었다");
     // 템플릿 기본 행(브레인)은 첫 칸이 차 있으므로, 반영 칸까지 채운 행만 센다.
     const canonRows = tableRows(stripComments(close), "## 정본 반영").filter((r) => (r[0] ?? "") !== "" && (r[1] ?? "").trim() !== "");
-    if (canonRows.length === 0) issues.push("PROJECT-CLOSE: ## 정본 반영 표가 비었다");
+    if (canonRows.length === 0) notices.push("PROJECT-CLOSE: ## 정본 반영 표가 비었다");
   }
   // 2-1. 브레인 행 — main 직접 프로젝트도 확인한다. 반영 여부는 커밋된 변경과 아직 커밋하지 않은 변경을 함께 본다.
   {
@@ -1770,7 +1823,7 @@ function finishProjectRaw(repo: Repo, id: string, attempt: { source?: string; pr
     const pending = pendingPaths(repo.root);
     const changed = new Set([...committed, ...pending].filter(Boolean));
     for (const page of brainUpdateCandidates(repo.root, changed)) notes.push(`브레인 갱신 후보: ${page} — 변경된 근거의 주장을 확인한다`);
-    issues.push(...checkBrainRow(repo.root, close ? tableRows(close, "## 정본 반영") : [], changed));
+    notices.push(...checkBrainRow(repo.root, close ? tableRows(close, "## 정본 반영") : [], changed));
   }
   // 3. 정본 반영 — 목록의 경로가 이 브랜치에서 바뀌었거나, PROJECT-CLOSE에 "해당 없음"으로 적혔는지
   if (!mainDirect) {
@@ -1779,7 +1832,7 @@ function finishProjectRaw(repo: Repo, id: string, attempt: { source?: string; pr
     for (const target of canonTargets(project)) {
       const touched = canonTouched(target, changed);
       const waived = closeRows.some((r) => (r[0] ?? "").includes(target) && /해당 없음/.test(r[1] ?? ""));
-      if (!touched && !waived) issues.push(`정본 반영: ${target}가 바뀌지 않았다 (반영하거나 PROJECT-CLOSE에 "해당 없음")`);
+      if (!touched && !waived) notices.push(`정본 반영: ${target}가 바뀌지 않았다 (반영하거나 PROJECT-CLOSE에 "해당 없음")`);
     }
   }
   // 3-1. 프로젝트 밖의 커밋하지 않은 변경 — 마감 커밋에 검사 없이 쓸려 들어가지 않게
@@ -1792,11 +1845,11 @@ function finishProjectRaw(repo: Repo, id: string, attempt: { source?: string; pr
   if (existsSync(join(brainDir(repo.root), "SCHEMA.md"))) {
     const lint = lintBrain(repo.root);
     notes.push(...lint.notes);
-    for (const issue of lint.issues.filter((i) => i.severity === "error")) issues.push(`브레인 lint: ${issue.page} — ${issue.detail}`);
+    for (const issue of lint.issues.filter((i) => i.severity === "error")) notices.push(`브레인 lint: ${issue.page} — ${issue.detail}`);
   }
-  if (issues.length > 0) return { ok: false, issues, notes };
+  if (issues.length > 0) return { ok: false, issues, notes, notices };
   const securityFailure = finishSecurityChecks(repo, mainDirect, notes, initialTeamRequired ? comparisonBase : undefined);
-  if (securityFailure) return { ok: false, issues: [securityFailure], notes };
+  if (securityFailure) return { ok: false, issues: [securityFailure], notes, notices };
   // 활성 대시보드 오류는 원본이나 인덱스를 바꾸기 전에 발견한다.
   const dashboardPath = "backlogs/dashboard/data.js";
   const dashboardPresent = existsSync(join(repo.root, dashboardPath));
@@ -1813,27 +1866,27 @@ function finishProjectRaw(repo: Repo, id: string, attempt: { source?: string; pr
   if (initialTeamRequired) {
     if (!cleanTeamWorktree(repo.root) || git(repo.root, ["rev-parse", "--verify", "HEAD"]) !== candidateHead) {
       attempt.preserveLog = true;
-      return { ok: false, issues: [reviewedTeamWorktree], notes };
+      return { ok: false, issues: [reviewedTeamWorktree], notes, notices };
     }
   } else {
     if (teamRetrospectiveRequired(repo.root, projectRel)) {
       attempt.preserveLog = true;
-      return { ok: false, issues: ["검사 뒤 현재 작업본의 팀 채택 상태가 바뀌었다: 검토한 커밋을 확인하고 다시 마감한다"], notes };
+      return { ok: false, issues: ["검사 뒤 현재 작업본의 팀 채택 상태가 바뀌었다: 검토한 커밋을 확인하고 다시 마감한다"], notes, notices };
     }
     const currentBase = git(repo.root, ["rev-parse", "--verify", baseRef]);
     if (currentBase !== originalBase && hasTeamFinishHistory(projectRel, ref.id, currentBase, finishGit)) {
       attempt.preserveLog = true;
-      return { ok: false, issues: ["기준 브랜치에만 팀 채택 이력이 있다: 채택 입력을 확인한 뒤 다시 마감한다"], notes };
+      return { ok: false, issues: ["기준 브랜치에만 팀 채택 이력이 있다: 채택 입력을 확인한 뒤 다시 마감한다"], notes, notices };
     }
     const currentHead = git(repo.root, ["rev-parse", "--verify", "HEAD"]);
     if (currentHead !== initialHead && hasTeamFinishHistory(projectRel, ref.id, currentHead, finishGit)) {
       attempt.preserveLog = true;
-      return { ok: false, issues: ["검사 뒤 팀 채택 이력이 생겼다: 검토한 커밋을 확인하고 다시 마감한다"], notes };
+      return { ok: false, issues: ["검사 뒤 팀 채택 이력이 생겼다: 검토한 커밋을 확인하고 다시 마감한다"], notes, notices };
     }
     const commitPrivacy = handoffPrivacyIssues(repo.root);
-    if (commitPrivacy.length) return { ok: false, issues: commitPrivacy, notes };
+    if (commitPrivacy.length) return { ok: false, issues: commitPrivacy, notes, notices };
     const stray = finishStrayPaths(repo.root, projectRel, mainDirect);
-    if (stray.length) return { ok: false, issues: [`보안 검사/의존성 감사 뒤 자료 또는 인덱스가 범위 밖에서 바뀌었다: ${stray.slice(0, 10).join(", ")}`], notes };
+    if (stray.length) return { ok: false, issues: [`보안 검사/의존성 감사 뒤 자료 또는 인덱스가 범위 밖에서 바뀌었다: ${stray.slice(0, 10).join(", ")}`], notes, notices };
     regenerateIndexes(repo.root);
     if (!isClean(repo.root)) {
       git(repo.root, ["add", "-A"]);
@@ -1842,40 +1895,46 @@ function finishProjectRaw(repo: Repo, id: string, attempt: { source?: string; pr
       if (mainDirect) restoreDirect = snapshotFinishOwned(repo.root, ownedFinish, finishLog, false);
     }
   }
-  // 6. rebase
+  // 6. 전체 검사 — main을 반영하기 전에 한 번(팀 경로는 앞에서 돌렸다). 실패하면 병합 대기로 가지 않는다.
+  if (!initialTeamRequired) {
+    const checkFailure = runFullCheck();
+    if (checkFailure) return { ok: false, issues: [checkFailure], notes, notices };
+  }
+  // 6-1. rebase
   if (!mainDirect && !initialTeamRequired) {
     const conflict = rebaseOnto(repo.root, repo.base, notes);
-    if (conflict.length > 0) return { ok: false, issues: conflict, notes };
+    if (conflict.length > 0) return { ok: false, issues: conflict, notes, notices };
   }
-  // 7. 검사 명령(회귀)
+  // 7. 기계 검사(회귀) — main을 반영한 뒤에는 선언된 기계 검사만 돈다. 선언이 없으면 생략한다(전체 검사를 다시 돌리지 않는다).
   const checkedHead = initialTeamRequired ? candidateHead : git(repo.root, ["rev-parse", "HEAD"]);
-  // 전체 검사는 태스크 완료 때 받는다. 기준 브랜치를 반영한 뒤의 마감은 선언된 기계 검사만 돌리고, 선언이 없으면 검사를 돌린다.
-  // 기준 브랜치의 선언이 먼저다 — worktree에서 새로 선언한 기계 검사가 기준 브랜치의 검사를 대신하지 못한다.
-  const check = committedCommand(repo, repo.base, "기계 검사") ?? executionCommand(repo, repo.root, "검사") ?? declaredCommand(repo.root, "기계 검사");
-  if (check === null) notes.push("경고: 검사 명령이 선언되지 않았다 (docs/README.md 환경)");
-  else {
-    const r = run(repo.root, check, CHECK_TIMEOUT_MS);
-    if (!r.ok) return { ok: false, issues: [`검사 실패: ${check}\n${r.output.slice(-2000)}`], notes };
-    notes.push(`검사 통과: ${check}`);
+  if (!mainDirect) {
+    // 기준 브랜치의 선언이 먼저다 — worktree에서 새로 선언한 기계 검사가 기준 브랜치의 검사를 대신하지 못한다.
+    const machine = committedCommand(repo, repo.base, "기계 검사") ?? declaredCommand(repo.root, "기계 검사");
+    if (machine === null) notes.push("기계 검사 생략: 선언이 없다 — 검사는 main 반영 전에 돌았다");
+    else {
+      const r = run(repo.root, machine, CHECK_TIMEOUT_MS);
+      if (!r.ok) return { ok: false, issues: [`검사 실패: ${machine}\n${r.output.slice(-2000)}`], notes, notices };
+      notes.push(`기계 검사 통과: ${machine}`);
+    }
   }
-  if (git(repo.root, ["rev-parse", "HEAD"]) !== checkedHead) return { ok: false, issues: ["검사 중 HEAD가 바뀌었다: 생성된 커밋을 보존하고 확인 뒤 finish를 다시 실행한다"], notes };
+  if (git(repo.root, ["rev-parse", "HEAD"]) !== checkedHead) return { ok: false, issues: ["검사 중 HEAD가 바뀌었다: 생성된 커밋을 보존하고 확인 뒤 finish를 다시 실행한다"], notes, notices };
   // Rebase/check may change team definitions; validate against the same final state used by metrics.
   let finalTeamRequired = false;
   try {
     finalTeamRequired = teamRetrospectiveRequired(repo.root, projectRel);
-    if (initialTeamRequired && !finalTeamRequired) return { ok: false, issues: ["팀 채택 근거가 rebase/검사 중 사라졌다: 팀 측정 입력을 복원하고 다시 마감한다"], notes };
-    if (!initialTeamRequired && finalTeamRequired) return { ok: false, issues: ["rebase/검사 중 팀 채택 상태가 바뀌었다: 검토한 커밋을 확인하고 다시 마감한다"], notes };
+    if (initialTeamRequired && !finalTeamRequired) return { ok: false, issues: ["팀 채택 근거가 rebase/검사 중 사라졌다: 팀 측정 입력을 복원하고 다시 마감한다"], notes, notices };
+    if (!initialTeamRequired && finalTeamRequired) return { ok: false, issues: ["rebase/검사 중 팀 채택 상태가 바뀌었다: 검토한 커밋을 확인하고 다시 마감한다"], notes, notices };
     if (!finalTeamRequired && hasTeamFinishHistory(projectRel, ref.id, checkedHead, finishGit)) {
-      return { ok: false, issues: ["rebase 뒤 팀 채택 이력이 있다: 팀 측정 입력을 복원하고 다시 마감한다"], notes };
+      return { ok: false, issues: ["rebase 뒤 팀 채택 이력이 있다: 팀 측정 입력을 복원하고 다시 마감한다"], notes, notices };
     }
     if (finalTeamRequired) {
-      if (!cleanTeamWorktree(repo.root)) return { ok: false, issues: ["검사 뒤 staged/unstaged 자료가 바뀌었다: 확인·커밋하고 finish를 다시 실행한다"], notes };
+      if (!cleanTeamWorktree(repo.root)) return { ok: false, issues: ["검사 뒤 staged/unstaged 자료가 바뀌었다: 확인·커밋하고 finish를 다시 실행한다"], notes, notices };
       const commitPrivacy = handoffCommitPrivacyIssues(repo.root, checkedHead, mainDirect ? undefined : originalBase);
-      if (commitPrivacy.length) return { ok: false, issues: commitPrivacy, notes };
+      if (commitPrivacy.length) return { ok: false, issues: commitPrivacy, notes, notices };
       const finalTeamIssues = validateTeamFinishCandidate(repo, ref, projectRel, checkedHead, finishGit);
-      if (finalTeamIssues.length) return { ok: false, issues: finalTeamIssues, notes };
+      if (finalTeamIssues.length) return { ok: false, issues: finalTeamIssues, notes, notices };
     }
-  } catch (error) { return { ok: false, issues: [`최종 팀 측정/회고 대조 실패; finish 보류${error instanceof Error ? `\n${error.message}` : ""}`], notes }; }
+  } catch (error) { return { ok: false, issues: [`최종 팀 측정/회고 대조 실패; finish 보류${error instanceof Error ? `\n${error.message}` : ""}`], notes, notices }; }
   // 8. 병합 대기 — 커밋 칸은 rebase 뒤 해시로
   const filled = fillCommitHashes(repo.root, ref, readFileSync(projectPath, "utf8"));
   if (filled.filled.length > 0) notes.push(`커밋 칸: ${filled.filled.join(", ")}`);
@@ -1885,7 +1944,7 @@ function finishProjectRaw(repo: Repo, id: string, attempt: { source?: string; pr
   writeBacklogState(repo, backlogChange);
   writeFileAtomic(projectPath, setState(filled.text, mainDirect ? "완료" : "병합 대기"));
   const validatedTeamInputs = new InputSnapshot();
-  if (finalTeamRequired && !emitMetric(repo, ref.id, "finish", true, undefined, undefined, { src: attempt.source }, false, true)) {
+  if (finalTeamRequired && !emitMetric(repo, ref.id, "finish", true, undefined, undefined, { src: attempt.source, data: noticeData(notices) }, false, true)) {
     throw new HarnessError("팀 마감 성공 사건을 기록하지 못했다");
   }
   const finalDashboard = refreshProjectMetrics(repo, ref, { finishing: true }, finalTeamRequired ? validatedTeamInputs : undefined);
@@ -1894,7 +1953,7 @@ function finishProjectRaw(repo: Repo, id: string, attempt: { source?: string; pr
     if (finalIssues.length) throw new HarnessError(finalIssues.join("\n"));
   }
   git(repo.root, ["add", "--", projectFile(repo, ref, "METRICS.md"), join(repo.root,"projects","METRICS.md")]);
-  if (!finalTeamRequired) emitMetric(repo, ref.id, "finish", true);
+  if (!finalTeamRequired) emitMetric(repo, ref.id, "finish", true, undefined, undefined, { data: noticeData(notices) });
   git(repo.root, ["add", "--", join(dir, "log.jsonl")], !finalTeamRequired);
   // 검사 명령이 만든 파일(로그 등)은 마감 커밋에 넣지 않는다.
   git(repo.root, ["add", "--", projectPath]);
@@ -1908,7 +1967,7 @@ function finishProjectRaw(repo: Repo, id: string, attempt: { source?: string; pr
     if (!mainDirect) finishReceipt = {
       path: `${projectRel}/${teamFinishFile}`,
       content: writeTeamFinish(repo.root, projectRel, ref.id, finishGit, {
-        tree: capturedTree, parent: checkedHead, checkStatus: check === null ? "not-run" : "passed",
+        tree: capturedTree, parent: checkedHead, checkStatus: fullCheck === null ? "not-run" : "passed",
       }),
     };
   }
@@ -1924,10 +1983,10 @@ function finishProjectRaw(repo: Repo, id: string, attempt: { source?: string; pr
       if (mainDirect) {
         if (finalTree !== capturedTree) throw new HarnessError("마감 커밋과 고정 Git tree가 다르다");
       } else checkedTeamTarget(projectRel, ref.id, finishedHead, finishGit);
-    } catch { return { ok: false, issues: ["마감 커밋 중 입력/tree가 바뀌었다. 생성된 커밋을 보존했으니 변경을 확인하고 finish를 다시 실행한다"], notes }; }
+    } catch { return { ok: false, issues: ["마감 커밋 중 입력/tree가 바뀌었다. 생성된 커밋을 보존했으니 변경을 확인하고 finish를 다시 실행한다"], notes, notices }; }
   }
   notes.push(mainDirect ? "완료 (main 직접 프로젝트 — merge 필요 없음)" : `병합 대기 — main 체크아웃에서: pace project merge ${ref.id}`);
-  return { ok: true, issues, notes };
+  return { ok: true, issues, notes, notices };
   } catch (error) { if (restoreFinal) restoreAfterFailure(error, restoreFinal); throw error; }
   } catch (error) { if (restoreDirect) restoreAfterFailure(error, restoreDirect); throw error; }
 }
@@ -2183,6 +2242,7 @@ export function formatList(items: ProjectSummary[]): string {
 
 export function formatReport(report: Report): string {
   const lines = [...report.notes.map((n) => `- ${n}`)];
+  if (report.notices?.length) lines.push("알림(막지 않음):", ...report.notices.map((i) => `- ${i}`));
   if (report.issues.length > 0) lines.push("빠진 것:", ...report.issues.map((i) => `- ${i}`));
   lines.push(report.ok ? "통과" : "실패");
   return lines.join("\n");
@@ -2203,12 +2263,13 @@ function emitMetric(repo: Repo, id: string, cmd: import("./metrics.ts").MetricCo
 function observed<T>(repo: Repo, id: string, cmd: import("./metrics.ts").MetricCommand, task: string | undefined, fn: () => T, committed = false, mergeApplied: () => boolean = () => false, metricSource: () => string | undefined = () => undefined, record: () => boolean = () => true): T {
   try {
     const result = fn();
-    const report = result as { ok?: boolean; issues?: string[]; taskId?: string; ref?: ProjectRef; created?: boolean; choice?: AgentChoice; launch?: LaunchResult | null; roleChoice?: WorkerRole };
+    const report = result as { ok?: boolean; issues?: string[]; notices?: string[]; taskId?: string; ref?: ProjectRef; created?: boolean; choice?: AgentChoice; launch?: LaunchResult | null; roleChoice?: WorkerRole };
     const ok = report.ok !== false;
     if (record() && (!committed || !ok)) {
       const target = cmd === "start" && report.ref ? { ...repo, root: report.ref.worktree } : repo;
       const details = cmd === "start" && ok ? { msg: `start: ${report.choice?.agent ?? "resume"} · launch ${report.launch?.status ?? "existing"}`, ...(report.choice ? { src: report.choice.source } : {}), ...(report.roleChoice ? { data: { teamMetricsVersion: 1 }, role: startRoleRecord(report.roleChoice, report.launch?.status === "launched" ? "arguments" : report.launch?.status === "unknown" ? "unconfirmed" : report.launch?.status === "failed" ? "rejected" : "planned") } : {}) } : {};
-      emitMetric(target, id, cmd, ok, report.taskId ?? task, ok ? undefined : failureReason(report.issues?.join(" ") ?? ""), { ...details, ...(metricSource() ? { src: metricSource() } : {}) });
+      const notices = noticeData(report.notices);
+      emitMetric(target, id, cmd, ok, report.taskId ?? task, ok ? undefined : failureReason(report.issues?.join(" ") ?? ""), { ...details, ...(Object.keys(notices).length ? { data: notices } : {}), ...(metricSource() ? { src: metricSource() } : {}) });
       if (cmd === "start" && ok && report.created && report.ref) {
         const dir = metricDir(target, report.ref);
         try {
diff --git a/src/project/metrics-report.ts b/src/project/metrics-report.ts
index e722212..9817ce8 100644
--- a/src/project/metrics-report.ts
+++ b/src/project/metrics-report.ts
@@ -110,10 +110,12 @@ export function replaceMetricsSection(close: string, body: string): string {
   return replaced ? text : `${close.trimEnd()}\n\n${generated}`;
 }
 /** A generated document must never import a linked external document into git. */
-export function assertMetricsDestination(repo: Repo, ref: ProjectRef): void {
+export function assertMetricsDestination(repo: Repo, ref: ProjectRef, allowMissingClose = false): void {
   try {
-    if (!lstatSync(join(repo.root, "projects")).isDirectory() || !lstatSync(metricDir(repo, ref)).isDirectory() || !lstatSync(join(metricDir(repo, ref), "PROJECT-CLOSE.md")).isFile()) throw new Error();
+    if (!lstatSync(join(repo.root, "projects")).isDirectory() || !lstatSync(metricDir(repo, ref)).isDirectory()) throw new Error();
   } catch { throw new Error("지표 생성 대상은 프로젝트 안의 일반 파일이어야 한다"); }
+  try { if (!lstatSync(join(metricDir(repo, ref), "PROJECT-CLOSE.md")).isFile()) throw new Error(); }
+  catch (error) { if (!allowMissingClose || (error as NodeJS.ErrnoException).code !== "ENOENT") throw new Error("지표 생성 대상은 프로젝트 안의 일반 파일이어야 한다"); }
   assertComparisonDestination(repo);
   try { if (!lstatSync(join(metricDir(repo, ref), "METRICS.md")).isFile()) throw new Error("일반 파일"); }
   catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw new Error("지표 생성 대상은 일반 파일이어야 한다"); }
@@ -136,7 +138,9 @@ export function metricsSummaryIssues(close: string): string[] {
   return issues;
 }
 export function refreshProjectMetrics(repo: Repo, ref: ProjectRef, options: TokenOptions = {}, inputs?: InputTrace): Dashboard {
-  readClose(repo, ref); // Validate the legacy input even though it is never copied.
+  // Validate the legacy input even though it is never copied. A missing PROJECT-CLOSE is a finish notice, not a stop.
+  assertMetricsDestination(repo, ref, true);
+  if (existsSync(join(metricDir(repo, ref), "PROJECT-CLOSE.md"))) readClose(repo, ref);
   const path = join(metricDir(repo, ref), "METRICS.md");
   try { if (!lstatSync(path).isFile()) throw new Error("일반 파일"); }
   catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw new Error("지표 생성 대상은 일반 파일이어야 한다"); }
diff --git a/src/project/metrics.ts b/src/project/metrics.ts
index 727630e..858718b 100644
--- a/src/project/metrics.ts
+++ b/src/project/metrics.ts
@@ -29,6 +29,16 @@ export function failureReason(text: string): string {
   if (/상태|완료/.test(text)) return "state";
   return "command";
 }
+/** Worktree notices are recorded as a count and categories only, never as message text. */
+export function noticeData(notices: readonly string[] | undefined): Record<string, number> {
+  if (!notices?.length) return {};
+  const data: Record<string, number> = { notices: notices.length };
+  for (const notice of notices) {
+    const key = `notice_${failureReason(notice)}`;
+    data[key] = (data[key] ?? 0) + 1;
+  }
+  return data;
+}
 export function recordMetric(dir: string, event: MetricEvent, required = false): boolean {
   const reason = gateFailureReasons.includes(event.reason ?? "") ? event.reason : "command";
   const base = { ts: event.ts, p: event.project, ...(/^T\d{2}$/.test(event.task ?? "") ? { t: event.task } : {}), by: "cli" as const, ok: event.ok };
diff --git a/src/project/pre-review.ts b/src/project/pre-review.ts
index a1e847a..cb4bf74 100644
--- a/src/project/pre-review.ts
+++ b/src/project/pre-review.ts
@@ -128,8 +128,15 @@ export function safeReviewFile(dir: string, path: string): boolean {
   } catch { return false; }
 }
 
+/** Path safety, not procedure: the reviewed TASK is a link or changed file type. Callers keep blocking on it. */
+export const UNSAFE_TASK_MODE = '검토 대상이 일반 파일이 아니거나 파일 모드가 달라졌다';
+/** Every review-record path rejection (escaping path, link, non-regular entry) ends with this. Callers keep blocking on it. */
+export const UNSAFE_PATH = '경로가 안전하지 않다';
+
 export interface ReviewCandidate {
   hasEntry(path: string): boolean;
+  /** The entry exists but is a link, sits under a link, or is not a regular file. Missing entries are not unsafe. */
+  unsafeEntry?(path: string): boolean;
   hasProof(path: string): boolean;
   readText(path: string): string | null;
   taskMode?(path: string): string | null;
@@ -145,6 +152,16 @@ export interface PermissionCheck {
 export function workingReview(dir: string): ReviewCandidate {
   return {
     hasEntry(path) { try { lstatSync(join(dir, path)); return true; } catch { return false; } },
+    unsafeEntry(path) {
+      let current = dir;
+      try {
+        for (const part of path.split('/')) {
+          current = join(current, part);
+          if (lstatSync(current).isSymbolicLink()) return true;
+        }
+        return !lstatSync(current).isFile();
+      } catch { return false; }
+    },
     hasProof: (path) => safeReviewFile(dir, path),
     readText: (path) => safeReviewFile(dir, path) ? readFileSync(join(dir, path), 'utf8') : null,
     taskMode: (path) => safeReviewFile(dir, path) ? taskFileMode(join(dir, path)) : null,
@@ -245,11 +262,12 @@ export function reviewIssues(dir: string, task: string, candidate = workingRevie
   const marker = markers[0]?.[1]?.trim();
   const name = 'PRE-REVIEW.json';
   const canReadProof = (path: string) => safeReviewPath(path) && candidate.hasProof(path);
+  const unsafeProof = (path: string) => !safeReviewPath(path) || (candidate.unsafeEntry?.(path) ?? false);
   const required = gate.required || hasPermissionReview(candidate);
   if (!required && markers.length === 0 && !candidate.hasEntry(name)) return [];
   const bad = (reason: string) => [`사전 검토: ${reason}`];
   if (markers.length !== 1 || marker !== 'v1') return bad('마커가 없거나 지원하지 않는 버전');
-  if (!canReadProof(name)) return bad('기록 파일이 없거나 안전하지 않다');
+  if (!canReadProof(name)) return bad(unsafeProof(name) ? `기록 파일 ${UNSAFE_PATH}` : '기록 파일이 없거나 안전하지 않다');
   let data: unknown;
   try { data = JSON.parse(candidate.readText(name) ?? ''); } catch { return bad('기록 JSON이 잘못됐다'); }
   if (!data || typeof data !== 'object' || Array.isArray(data)) return bad('기록 형식 오류');
@@ -258,6 +276,7 @@ export function reviewIssues(dir: string, task: string, candidate = workingRevie
   const attempts = record.attempts as Record<string, unknown>[];
   for (let i = 0; i < attempts.length; i++) {
     const a = attempts[i];
+    if (a && typeof a === 'object' && typeof a.evidence === 'string' && unsafeProof(a.evidence)) return bad(`시도 ${i + 1} 증거 ${UNSAFE_PATH}`);
     if (!a || typeof a !== 'object' || (typeof a.provider !== 'string' || !/^[a-z][a-z0-9_-]{0,63}$/.test(a.provider)) || a.cross !== (a.provider !== record.author) || (typeof a.status !== 'string' || !['pass', 'fail', 'unavailable'].includes(a.status)) || !Number.isInteger(a.blocking) || Number(a.blocking) < 0 || typeof a.hash !== 'string' || !/^[a-f0-9]{64}$/.test(a.hash) || typeof a.evidence !== 'string' || !canReadProof(a.evidence) || (typeof a.continuity !== 'string' || !['new', 'same', 'changed'].includes(a.continuity)) || (a.continuity === 'changed' && (typeof a.reason !== 'string' || !a.reason.trim()))) return bad(`시도 ${i + 1} 형식 또는 증거 오류`);
     if (attempts.slice(0, i).some(p => p.status === 'fail') && a.status === 'pass' && a.continuity === 'new') return bad('실패 뒤 재검토 연속성이 없다');
     if (a.status === 'pass' && a.blocking !== 0) return bad('pass 판정에 blocking이 있다');
@@ -267,7 +286,7 @@ export function reviewIssues(dir: string, task: string, candidate = workingRevie
   }
   const last = attempts.at(-1)!;
   if (record.waiver !== undefined) {
-    const waiver = waiverIssues(task, record.waiver, attempts, canReadProof);
+    const waiver = waiverIssues(task, record.waiver, attempts, canReadProof, unsafeProof);
     if (!required || waiver.length) return waiver.map((r) => `사전 검토: ${r}`);
     // A user may waive a failed review. It does not erase a previously recorded permission.
     try {
@@ -307,7 +326,7 @@ export function reviewIssues(dir: string, task: string, candidate = workingRevie
     catch { return scope('허가 원문 또는 원장을 확인할 수 없다'); }
     if (!verified || !samePermission(verified.permission, copied)) return scope('허가 범위가 최신 검토 원장·검토 원문과 맞지 않는다');
     const { permission, snapshot, findings } = verified;
-    if (candidate.taskMode?.('TASK.md') !== permission.task_mode) return scope('검토 대상이 일반 파일이 아니거나 파일 모드가 달라졌다');
+    if (candidate.taskMode?.('TASK.md') !== permission.task_mode) return scope(UNSAFE_TASK_MODE);
     const scopeIssues = gate.checkScope?.(permission) ?? [];
     if (scopeIssues.length) return scopeIssues.flatMap(scope);
     if (!isReviewText(task)) return scope('검토 대상이 UTF-8 텍스트로 확인되지 않는다');
@@ -328,12 +347,13 @@ export function reviewIssues(dir: string, task: string, candidate = workingRevie
  * 검토 이력은 그대로 두고(pass로 위장하지 않는다), 현재 TASK 해시·사용자 결정 근거 파일·사유·날짜에 묶는다.
  * 실행된 검토(pass·fail) 없이 쓸 수 없고, 마지막 시도가 pass면 예외가 필요 없으므로 거부한다.
  */
-function waiverIssues(task: string, raw: unknown, attempts: Record<string, unknown>[], canReadProof: (path: string) => boolean): string[] {
+function waiverIssues(task: string, raw: unknown, attempts: Record<string, unknown>[], canReadProof: (path: string) => boolean, unsafeProof: (path: string) => boolean): string[] {
   if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return ['게이트 예외 형식 오류'];
   const w = raw as Record<string, unknown>;
   if (w.by !== 'user') return ['게이트 예외는 사용자 결정만 허용한다(by: "user")'];
   if (typeof w.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(w.date)) return ['게이트 예외 날짜(YYYY-MM-DD)가 없다'];
   if (typeof w.reason !== 'string' || !w.reason.trim()) return ['게이트 예외 사유가 없다'];
+  if (typeof w.evidence === 'string' && unsafeProof(w.evidence)) return [`게이트 예외 근거 파일 ${UNSAFE_PATH}`];
   if (typeof w.evidence !== 'string' || !canReadProof(w.evidence)) return ['게이트 예외 근거 파일(사용자 결정 원문)이 없거나 안전하지 않다'];
   if (w.hash !== reviewHash(task)) return ['게이트 예외의 TASK 해시가 현재 TASK와 다르다'];
   if (!attempts.some((a) => a.status === 'pass' || a.status === 'fail')) return ['실행된 검토 없이 게이트 예외를 쓸 수 없다'];
diff --git a/src/project/team-metrics.ts b/src/project/team-metrics.ts
index 93d3134..ee1c54a 100644
--- a/src/project/team-metrics.ts
+++ b/src/project/team-metrics.ts
@@ -109,7 +109,12 @@ function sumReviewed(rows: readonly ProjectEvent[], key: "blocking" | "should_fi
 }
 function completeGateEvent(event: ProjectEvent): boolean {
   const keys = Object.keys(event.data ?? {}), cmd = keys[0];
-  if (keys.length !== 1 || !cmd || !["check", "done", "finish"].includes(cmd) || event.data?.[cmd] !== 1) return false;
+  if (!cmd || !["check", "done", "finish"].includes(cmd) || event.data?.[cmd] !== 1) return false;
+  // Notices are a count with per-category counts that add up to it.
+  const notices = keys.slice(1);
+  if (notices.length && (notices[0] !== "notices" || notices.length < 2 ||
+      !notices.slice(1).every((key) => gateFailureReasons.some((reason) => key === `notice_${reason}`)) ||
+      notices.slice(1).reduce((sum, key) => sum + (event.data?.[key] ?? 0), 0) !== event.data?.notices)) return false;
   if (event.ok === true) return event.msg === cmd;
   return event.ok === false && gateFailureReasons.some((reason) => event.msg === `${cmd}: ${reason}`);
 }
diff --git a/test/project-harness.test.ts b/test/project-harness.test.ts
index ba568e0..8124143 100644
--- a/test/project-harness.test.ts
+++ b/test/project-harness.test.ts
@@ -181,7 +181,9 @@ test("CRLF 설치본: BL 프로젝트 생성·예정/추가 태스크·check/don
   writeFileSync(join(task, "TASK.md"), crlf(readFileSync(join(task, "TASK.md"), "utf8")));
   const close = join(task, "TASK-CLOSE.md");
   writeFileSync(close, crlf(readFileSync(close, "utf8").replace("| T-1 | 통과 |", "| T-1 | 실패 |")));
-  assert.equal(installed("check", "P001", "T03").status, 1, "CRLF 기준을 누락해 거짓 통과하지 않는다");
+  const crlfCheck = installed("check", "P001", "T03");
+  assert.equal(crlfCheck.status, 0, "절차 지적은 막지 않는다");
+  assert.match(crlfCheck.stdout, /알림[\s\S]*T-1 결과가 통과가 아니다/, "CRLF 기준을 누락해 지적 없이 통과하지 않는다");
   writeFileSync(close, readFileSync(close, "utf8").replace("| T-1 | 실패 |", "| T-1 | 통과 |"));
   const done = installed("done", "P001", "T03");
   assert.equal(done.status, 0, done.stderr + done.stdout);
@@ -290,7 +292,8 @@ test("프로젝트 전 과정: new → start → task → check → finish → m
     "# T01 — 마감\n\n- 태스크: [TASK.md](TASK.md) · 판정: 통과\n\n## 기준 대조\n\n| # | 결과 | 증거 |\n|---|---|---|\n| T-1 | 실패 | `evidence/s1.png` |\n\n## 단위 테스트\n\n통과 3\n\n## E2E\n\n## 리뷰\n\nblocking 0\n\n## 남긴 것\n\n없음\n",
   );
   const bad = runCli(home, wt, "check", "P001", "T01");
-  assert.equal(bad.status, 1);
+  assert.equal(bad.status, 0, "절차·형식 지적은 알리기만 한다");
+  assert.match(bad.stdout, /알림\(막지 않음\):/);
   assert.match(bad.stdout, /T-1 결과가 통과가 아니다/);
   assert.match(bad.stdout, /증거 파일이 없다 — evidence\/s1\.png/);
   assert.match(bad.stdout, /## E2E 절이 비었다/);
@@ -325,10 +328,12 @@ test("프로젝트 전 과정: new → start → task → check → finish → m
   git(wt, "add", "-A");
   git(wt, "commit", "-q", "-m", "chore: 작업 메모");
 
-  // finish — PROJECT-CLOSE 없음, 비밀 노출
+  // finish — PROJECT-CLOSE 없음은 알림이고, 비밀 노출이 막는다
+  write(join(taskDir, "evidence", "log.txt"), "password=supersecret123\n");
   const noClose = runCli(home, wt, "finish", "P001");
   assert.equal(noClose.status, 1);
-  assert.match(noClose.stdout, /PROJECT-CLOSE\.md가 없다/);
+  assert.match(noClose.stdout, /알림[\s\S]*PROJECT-CLOSE\.md가 없다/);
+  assert.match(noClose.stdout, /빠진 것:[\s\S]*비밀 노출 의심/);
   write(
     join(proj, "PROJECT-CLOSE.md"),
     "# P001 — 마감\n\n## 기준 대조\n\n| # | 결과 | 증거 |\n|---|---|---|\n| P-1 | 통과 | T01 |\n\n## 보안\n\n보안 검사 통과\n\n## 정본 반영\n\n| 정본 | 반영 | 비고 |\n|---|---|---|\n| `docs/README.md` | 반영 | |\n| `docs/한글_안내/` | 반영 | |\n\n## 지표\n[집계](METRICS.md)\n\n질의 대기와 작업 시간을 확인했다.\n",
@@ -337,7 +342,7 @@ test("프로젝트 전 과정: new → start → task → check → finish → m
   const originalClose = readFileSync(closeFile, "utf8");
   writeFileSync(closeFile, originalClose.replace(/## 지표[\s\S]*/, ""));
   const missingSummary = runCli(home,wt,"finish","P001");
-  assert.equal(missingSummary.status,1); assert.match(missingSummary.stdout,/지표 METRICS.md 링크가 없다/);
+  assert.equal(missingSummary.status,1); assert.match(missingSummary.stdout,/알림[\s\S]*지표 METRICS.md 링크가 없다/);
   writeFileSync(closeFile,originalClose);
   const externalClose = join(home, "external-close.md");
   writeFileSync(externalClose, originalClose + "\nPRIVATE_EXTERNAL_DOCUMENT\n");
@@ -350,7 +355,6 @@ test("프로젝트 전 과정: new → start → task → check → finish → m
   assert.equal(readFileSync(join(proj, "PROJECT.md"), "utf8"), projectBeforeLink);
   assert.equal(readFileSync(externalClose, "utf8"), originalClose + "\nPRIVATE_EXTERNAL_DOCUMENT\n");
   rmSync(closeFile); writeFileSync(closeFile, originalClose);
-  write(join(taskDir, "evidence", "log.txt"), "password=supersecret123\n");
   const leak = runCli(home, wt, "finish", "P001");
   assert.equal(leak.status, 1);
   assert.match(leak.stdout, /비밀 노출 의심: .*log\.txt/);
@@ -565,7 +569,7 @@ test("check: 템플릿 주석이 남아도 통과하고, 빠진 기준·판정 
     .replace(/(## 남긴 것\n\n<!--[\s\S]*?-->)/, "$1\n없음");
   writeFileSync(join(taskDir, "TASK-CLOSE.md"), filled);
   const missing = runCli(home, wt, "check", "P001", "T01");
-  assert.equal(missing.status, 1);
+  assert.equal(missing.status, 0, "빠진 기준은 알림이다");
   assert.doesNotMatch(missing.stdout, /증거 파일이 없다/, "주석 속 evidence/… 는 경로가 아니다");
   assert.match(missing.stdout, /기준 대조에 T-2가 없다/);
   writeFileSync(join(taskDir, "TASK-CLOSE.md"), filled.replace("| T-1 | 통과 | S-1 |", "| T-1 | 통과 | S-1 |\n| T-2 | 통과 | S-2 |"));
@@ -651,12 +655,13 @@ test("T08 계획 경고는 크기와 실제 기준·테스트의 다른 태스
   const passedClose = readFileSync(close, "utf8");
   renameSync(close, join(dir, "draft-close.md"));
   const missing = runCli(home, wt, "check", "P001", "T01");
-  assert.equal(missing.status, 1, missing.stdout + missing.stderr);
-  assert.match(missing.stdout, /TASK-CLOSE.md가 없다/);
+  assert.equal(missing.status, 0, missing.stdout + missing.stderr);
+  assert.match(missing.stdout, /알림[\s\S]*TASK-CLOSE.md가 없다/);
   assert.match(missing.stdout, /계획 경고.*81줄/);
   writeFileSync(close, passedClose.replace("판정: 통과", "판정: 실패"));
   const failed = runCli(home, wt, "check", "P001", "T01");
-  assert.equal(failed.status, 1, failed.stdout + failed.stderr);
+  assert.equal(failed.status, 0, failed.stdout + failed.stderr);
+  assert.match(failed.stdout, /판정이 "통과"가 아니다/);
   assert.match(failed.stdout, /다른 태스크.*T04, BR05/);
   assert.doesNotMatch(failed.stdout, /확인: 판정 통과/);
   writeFileSync(close, passedClose);
@@ -673,7 +678,7 @@ test("T08 계획 경고는 검토 허가를 확인한 실제 Git 후보의 TASK
   write(h.target, h.snapshot + "- 작업본 메모\n".repeat(76));
 
   const local = h.gate("check");
-  assert.equal(local.status, 1, local.stdout + local.stderr);
+  assert.equal(local.status, 0, local.stdout + local.stderr);
   assert.match(local.stdout, /계획 경고.*80줄/);
   assert.match(local.stdout, /범위 재검토/);
 
@@ -732,49 +737,35 @@ function permissionFixture() {
     gate: (name: string) => runCli(home, wt, name, "P001", "T01") };
 }
 
-test("허가 범위: 작업본·실제 index·중간 커밋에 범위 밖 변경이 남으면 진행하지 않는다", () => {
+test("허가 범위: 작업본·실제 index·중간 커밋의 범위 밖 변경은 알리고 진행한다", () => {
   const h = permissionFixture();
   h.seed();
   git(h.wt, "add", "-A");
   git(h.wt, "commit", "-qm", "검토 자료 준비");
   const outside = join(h.wt, "src/feature.ts");
-  const original = readFileSync(outside, "utf8");
-  const dirty = "export const feature = 2;\n";
   const before = git(h.wt, "rev-parse", "HEAD");
-  const statePaths = [h.target, h.pre, join(h.project, "PROJECT.md")];
-  const prior = statePaths.map((path) => readFileSync(path, "utf8"));
-  const reject = () => {
-    for (const name of ["check", "done"]) {
-      const result = h.gate(name);
-      assert.equal(result.status, 1, result.stdout + result.stderr);
-      assert.match(result.stdout + result.stderr, /허가 범위 밖.*src\/feature\.ts/);
-    }
-    assert.deepEqual(statePaths.map((path) => readFileSync(path, "utf8")), prior);
-    assert.equal(git(h.wt, "rev-parse", "HEAD"), before);
+  const notice = (name: string) => {
+    const result = h.gate(name);
+    assert.equal(result.status, 0, result.stdout + result.stderr);
+    assert.match(result.stdout, /알림[\s\S]*허가 범위 밖.*src\/feature\.ts/);
   };
-  write(outside, dirty);
-  reject();
+  // 작업본
+  write(outside, "export const feature = 2;\n");
+  notice("check");
+  notice("done");
+  assert.equal(git(h.wt, "rev-parse", "HEAD"), before, "check·done은 커밋하지 않는다");
+  assert.match(readFileSync(h.target, "utf8"), /^- 상태: 완료$/m, "알림이 있어도 완료를 기록한다");
   const commit = (...args: string[]) => gitRun(h.wt, ["commit", "-qm", "feat(P001/T01): 허가", ...args]);
-  const all = commit("-a");
-  assert.notEqual(all.status, 0);
-  assert.match(all.stdout + all.stderr, /허가 범위 밖.*src\/feature\.ts/);
+  // 실제 index — 태그 커밋은 알림을 보이고 만들어진다
   git(h.wt, "add", "src/feature.ts");
-  write(outside, original);
-  reject();
   const staged = commit();
-  assert.notEqual(staged.status, 0);
+  assert.equal(staged.status, 0, staged.stdout + staged.stderr);
   assert.match(staged.stdout + staged.stderr, /허가 범위 밖.*src\/feature\.ts/);
-  // Path-limited commits use their own index. An unrelated staged change does not become part of that commit.
-  write(join(h.wt, "src/probe.ts"), "export const probe = 2;\n");
-  const partial = commit("--", "src/probe.ts");
-  assert.equal(partial.status, 0, partial.stdout + partial.stderr);
-  assert.match(git(h.wt, "diff", "--cached", "--name-only"), /src\/feature\.ts/);
-  git(h.wt, "commit", "-qm", "태스크 태그 없는 로컬 커밋");
-  git(h.wt, "add", "src/feature.ts");
-  git(h.wt, "commit", "-qm", "작업본 상태 복구");
-  const intermediate = h.gate("done");
-  assert.equal(intermediate.status, 1, intermediate.stdout + intermediate.stderr);
-  assert.match(intermediate.stdout + intermediate.stderr, /허가 범위 밖.*src\/feature\.ts/);
+  assert.notEqual(git(h.wt, "rev-parse", "HEAD"), before);
+  // 중간 커밋 — 작업본이 깨끗해도 이력의 범위 밖 변경을 알린다
+  write(outside, "export const feature = 3;\n");
+  git(h.wt, "commit", "-qam", "태스크 태그 없는 로컬 커밋");
+  notice("done");
 });
 
 test("허가 범위: 도구가 쓰는 후속 원장(REVIEW-FOLLOWUPS.jsonl)은 태스크 관리 파일이다", () => {
@@ -837,32 +828,177 @@ test("finish: 기준 브랜치를 merge로 반영한 프로젝트를 마감하
   assert.equal(readFileSync(join(h.main, "src/probe.ts"), "utf8"), "export const probe = 2;\n");
 });
 
-test("finish: 선언된 기계 검사만 돌리고, 선언이 없으면 검사를 돌린다", () => {
-  for (const mechanical of [true, false, "worktree-only"] as const) {
-    const { home, main } = repoFixture();
-    writeFileSync(join(main, "docs", "README.md"), `# app\n- 검사: \`false\`\n${mechanical === true ? "- 기계 검사: `true`\n" : ""}- 보안 검사: \`true\`\n`);
-    git(main, "commit", "-qam", "declarations");
-    assert.equal(runCli(home, main, "new", "기계").status, 0);
-    const contract = join(projectDir(main), "PROJECT.md");
-    writeFileSync(contract, readFileSync(contract, "utf8").replace(/\| P-1 \| <!--.*?--> \| <!--.*?--> \|/, "| P-1 | 기계 | CLI |"));
-    assert.equal(runCli(home, main, "start", "P001").status, 0);
-    const wt = join(dirname(main), "app.wt", "P001");
-    write(join(projectDir(wt), "PROJECT-CLOSE.md"), "# 마감\n## 기준 대조\n| # | 결과 | 증거 |\n|---|---|---|\n| P-1 | 통과 | CLI |\n## 보안\n검사\n## 정본 반영\n| 정본 | 반영 | 비고 |\n|---|---|---|\n| docs/README.md | 해당 없음 | 변경 없음 |\n## 지표\n[집계](METRICS.md)\n작업 시간을 확인했다.\n");
-    // 기준 브랜치에 검사만 있을 때 worktree에서 새로 선언한 기계 검사는 그 검사를 대신하지 못한다.
-    if (mechanical === "worktree-only") writeFileSync(join(wt, "docs", "README.md"), "# app\n- 검사: `false`\n- 기계 검사: `true`\n- 보안 검사: `true`\n");
-    git(wt, "add", "-A"); git(wt, "commit", "-qm", "docs: 마감 문서");
-    const result = runCli(home, wt, "finish", "P001");
-    if (mechanical === true) {
-      assert.equal(result.status, 0, result.stdout + result.stderr);
-      assert.ok(result.stdout.includes("검사 통과: true"), result.stdout);
-      assert.doesNotMatch(result.stderr, /실행: false/);
+const minimalClose = "# 마감\n## 기준 대조\n| # | 결과 | 증거 |\n|---|---|---|\n| P-1 | 통과 | CLI |\n## 보안\n검사\n## 정본 반영\n| 정본 | 반영 | 비고 |\n|---|---|---|\n| docs/README.md | 해당 없음 | 변경 없음 |\n## 지표\n[집계](METRICS.md)\n작업 시간을 확인했다.\n";
+
+/** 검사·기계 검사가 실행한 HEAD를 저장소 밖 표지 파일에 남기는 선언. */
+function markerDeclarations(home: string, check: "pass" | "fail", machine: boolean): { declarations: string; checkLog: string; machineLog: string } {
+  const checkLog = join(home, "check.log"), machineLog = join(home, "machine.log");
+  const mark = (log: string) => `git rev-parse HEAD >> '${log}'`;
+  return {
+    checkLog, machineLog,
+    declarations: `# app\n- 검사: \`${mark(checkLog)}${check === "fail" ? " && false" : ""}\`\n${machine ? `- 기계 검사: \`${mark(machineLog)}\`\n` : ""}- 보안 검사: \`true\`\n`,
+  };
+}
+const markerLines = (log: string) => existsSync(log) ? readFileSync(log, "utf8").trim().split("\n").filter(Boolean) : [];
+
+function finishMarkerProject(check: "pass" | "fail", machine: boolean | "worktree-only") {
+  const { home, main } = repoFixture();
+  const marks = markerDeclarations(home, check, machine === true);
+  writeFileSync(join(main, "docs", "README.md"), marks.declarations);
+  git(main, "commit", "-qam", "declarations");
+  assert.equal(runCli(home, main, "new", "기계").status, 0);
+  const contract = join(projectDir(main), "PROJECT.md");
+  writeFileSync(contract, readFileSync(contract, "utf8").replace(/\| P-1 \| <!--.*?--> \| <!--.*?--> \|/, "| P-1 | 기계 | CLI |"));
+  assert.equal(runCli(home, main, "start", "P001").status, 0);
+  const wt = join(dirname(main), "app.wt", "P001");
+  write(join(projectDir(wt), "PROJECT-CLOSE.md"), minimalClose);
+  if (machine === "worktree-only") writeFileSync(join(wt, "docs", "README.md"), markerDeclarations(home, check, true).declarations);
+  git(wt, "add", "-A"); git(wt, "commit", "-qm", "docs: 마감 문서");
+  // main이 앞서 나가 finish가 rebase한다
+  write(join(main, "elsewhere.txt"), "main 변경\n");
+  git(main, "add", "-A"); git(main, "commit", "-qm", "main 앞섬");
+  return { home, main, wt, ...marks };
+}
+
+test("finish: 검사는 main 반영 전에 한 번, 반영 뒤에는 선언된 기계 검사만 돈다", () => {
+  for (const machine of [true, false, "worktree-only"] as const) {
+    const h = finishMarkerProject("pass", machine);
+    const preRebase = git(h.wt, "rev-parse", "HEAD");
+    const result = runCli(h.home, h.wt, "finish", "P001");
+    assert.equal(result.status, 0, result.stdout + result.stderr);
+    assert.deepEqual(markerLines(h.checkLog), [preRebase], "검사는 rebase 전 HEAD에서 한 번");
+    const finished = git(h.wt, "rev-parse", "HEAD^");
+    assert.notEqual(finished, preRebase, "main을 반영했다");
+    if (machine === false) {
+      assert.deepEqual(markerLines(h.machineLog), [], "기계 검사 선언이 없으면 반영 뒤 검사를 생략한다");
+      assert.match(result.stdout, /기계 검사 생략/);
     } else {
-      assert.equal(result.status, 1, result.stdout + result.stderr);
-      assert.ok(result.stdout.includes("검사 실패: false"), result.stdout);
+      // 기준 브랜치 선언이 먼저고, 없으면 worktree 선언을 쓴다. 어느 쪽도 rebase 뒤 한 번 돈다.
+      const lines = markerLines(h.machineLog);
+      assert.equal(lines.length, 1, lines.join("\n"));
+      assert.notEqual(lines[0], preRebase, "기계 검사는 rebase 뒤 HEAD에서 돈다");
+      assert.match(result.stdout, /기계 검사 통과/);
     }
+    assert.match(readFileSync(join(projectDir(h.wt), "PROJECT.md"), "utf8"), /^- 상태: 병합 대기$/m);
   }
 });
 
+test("finish: 검사가 실패하면 main 반영 전에 멈추고 상태를 바꾸지 않아 merge가 거부한다", () => {
+  const h = finishMarkerProject("fail", true);
+  const preRebase = git(h.wt, "rev-parse", "HEAD");
+  const projectBefore = readFileSync(join(projectDir(h.wt), "PROJECT.md"), "utf8");
+  const result = runCli(h.home, h.wt, "finish", "P001");
+  assert.equal(result.status, 1, result.stdout + result.stderr);
+  assert.match(result.stdout, /검사 실패: /);
+  assert.deepEqual(markerLines(h.checkLog), [preRebase]);
+  assert.deepEqual(markerLines(h.machineLog), [], "검사가 실패하면 기계 검사까지 가지 않는다");
+  assert.equal(git(h.wt, "rev-parse", "HEAD"), preRebase, "rebase 전에 멈춘다");
+  assert.equal(readFileSync(join(projectDir(h.wt), "PROJECT.md"), "utf8"), projectBefore);
+  assert.doesNotMatch(projectBefore, /^- 상태: 병합 대기$/m);
+  const gate = readFileSync(join(projectDir(h.wt), "log.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l)).filter((e) => e.type === "gate" && e.data?.finish === 1).at(-1);
+  assert.deepEqual([gate.ok, gate.msg], [false, "finish: checks"]);
+  const mainHead = git(h.main, "rev-parse", "HEAD");
+  const merged = runCli(h.home, h.main, "merge", "P001", "--yes");
+  assert.equal(merged.status, 1, merged.stdout + merged.stderr);
+  assert.equal(git(h.main, "rev-parse", "HEAD"), mainHead, "main은 그대로다");
+});
+
+test("finish: main 직접 마감도 검사를 한 번 돌린다", () => {
+  for (const check of ["pass", "fail"] as const) {
+    const { home, main } = repoFixture();
+    const marks = markerDeclarations(home, check, true);
+    writeFileSync(join(main, "docs", "README.md"), marks.declarations);
+    git(main, "commit", "-qam", "declarations");
+    assert.equal(runCli(home, main, "new", "직접").status, 0);
+    const dir = projectDir(main);
+    writeFileSync(join(dir, "PROJECT.md"), readFileSync(join(dir, "PROJECT.md"), "utf8").replace(/\| P-1 \| <!--.*?--> \| <!--.*?--> \|/, "| P-1 | 된다 | 기록 |"));
+    write(join(dir, "PROJECT-CLOSE.md"), minimalClose);
+    git(main, "add", "-A"); git(main, "commit", "-qm", "main 직접");
+    const head = git(main, "rev-parse", "HEAD");
+    const result = runCli(home, main, "finish", "P001");
+    assert.equal(result.status, check === "pass" ? 0 : 1, result.stdout + result.stderr);
+    assert.deepEqual(markerLines(marks.checkLog), [head], "검사 한 번");
+    assert.deepEqual(markerLines(marks.machineLog), [], "반영할 main이 없으니 기계 검사는 돌지 않는다");
+    if (check === "pass") assert.match(readFileSync(join(dir, "PROJECT.md"), "utf8"), /^- 상태: 완료$/m);
+    else assert.doesNotMatch(readFileSync(join(dir, "PROJECT.md"), "utf8"), /^- 상태: 완료$/m);
+  }
+});
+
+test("finish: PROJECT-CLOSE·정본 반영·브레인 행 지적은 알리고 병합 대기로 끝나며 사건에 수와 분류만 남긴다", () => {
+  const { home, main } = repoFixture();
+  assert.equal(runPace(["brain", "init"], { home, cwd: main }).status, 0);
+  git(main, "add", "-A"); git(main, "commit", "-qm", "brain");
+  assert.equal(runCli(home, main, "new", "알림").status, 0);
+  const contract = join(projectDir(main), "PROJECT.md");
+  writeFileSync(contract, readFileSync(contract, "utf8")
+    .replace(/\| P-1 \| <!--.*?--> \| <!--.*?--> \|/, "| P-1 | 알림 | CLI |")
+    .replace("| 정본 | 바뀌는 것 |\n|---|---|\n| | |", "| 정본 | 바뀌는 것 |\n|---|---|\n| `docs/README.md` | 안내 |"));
+  assert.equal(runCli(home, main, "start", "P001").status, 0);
+  const wt = join(dirname(main), "app.wt", "P001");
+  const proj = projectDir(wt);
+  write(join(wt, "src", "a.ts"), "export const a = 1;\n");
+  git(wt, "add", "-A"); git(wt, "commit", "-qm", "feat: 구현");
+  const result = runCli(home, wt, "finish", "P001");
+  assert.equal(result.status, 0, result.stdout + result.stderr);
+  assert.match(result.stdout, /알림\(막지 않음\):/);
+  assert.match(result.stdout, /PROJECT-CLOSE\.md가 없다/);
+  assert.match(result.stdout, /정본 반영: docs\/README\.md가 바뀌지 않았다/);
+  assert.match(result.stdout, /정본 반영: 브레인 행이 없다/);
+  assert.match(readFileSync(join(proj, "PROJECT.md"), "utf8"), /^- 상태: 병합 대기$/m);
+  const events = readFileSync(join(proj, "log.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
+  // 알림 수와 분류는 finish 게이트 사건(data.finish === 1)에 실린다. 전이 사건(type: finish)은 그대로다.
+  const gate = events.filter((e) => e.type === "gate" && e.data?.finish === 1).at(-1);
+  assert.equal(gate.ok, true);
+  assert.equal(gate.msg, "finish", "사건에는 원문을 쓰지 않는다");
+  assert.match(result.stdout, /브레인 lint: /);
+  assert.equal(gate.data.notices, 4, JSON.stringify(gate) + result.stdout);
+  assert.equal(Object.entries(gate.data).filter(([key]) => key.startsWith("notice_")).reduce((sum, [, n]) => sum + Number(n), 0), 4);
+  assert.equal(gate.data.notice_contract, 2, "PROJECT-CLOSE를 가리키는 지적은 contract로 분류한다");
+  assert.ok(!JSON.stringify(events).includes("바뀌지 않았다"), "원문은 로그에 없다");
+  // 알림으로 마감한 프로젝트도 병합된다
+  const merged = runCli(home, main, "merge", "P001", "--yes");
+  assert.equal(merged.status, 0, merged.stdout + merged.stderr);
+  assert.ok(existsSync(join(main, "src", "a.ts")));
+});
+
+test("check·done은 알림 수와 분류를 gate 사건에 남기고, 경로 안전 거부는 막는다", () => {
+  const { home, main } = repoFixture();
+  assert.equal(runCli(home, main, "new", "사건").status, 0);
+  assert.equal(runCli(home, main, "start", "P001").status, 0);
+  const wt = join(dirname(main), "app.wt", "P001");
+  assert.equal(runCli(home, wt, "task", "P001", "하나").status, 0);
+  const proj = projectDir(wt);
+  const dir = join(proj, "tasks", "T01_하나");
+  // TASK-CLOSE 없음 · 사전 검토 기록 없음
+  const check = runCli(home, wt, "check", "P001", "T01");
+  assert.equal(check.status, 0, check.stdout + check.stderr);
+  assert.match(check.stdout, /알림[\s\S]*TASK-CLOSE\.md가 없다/);
+  const gates = () => readFileSync(join(proj, "log.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l)).filter((e) => e.type === "gate");
+  const checked = gates().filter((e) => e.data?.check === 1).at(-1);
+  assert.equal(checked.ok, true);
+  assert.equal(checked.msg, "check");
+  assert.ok(checked.data.notices >= 1, JSON.stringify(checked) + check.stdout);
+  assert.ok(checked.data.notice_contract >= 1, JSON.stringify(checked));
+  assert.ok(!JSON.stringify(gates()).includes("TASK-CLOSE"), "원문은 로그에 없다");
+  // 경로 안전 — 증거 기록 경로가 저장소 밖을 가리키면 알림이 아니라 막는다
+  passTask(dir);
+  const taskText = readFileSync(join(dir, "TASK.md"), "utf8");
+  if (!/^- 사전 검토: v1$/m.test(taskText)) writeFileSync(join(dir, "TASK.md"), taskText.replace("- 상태: 진행\n", "- 상태: 진행\n- 사전 검토: v1\n"));
+  write(join(dir, "PRE-REVIEW.json"), JSON.stringify({ version: 1, author: "openai", attempts: [{ hash: "0".repeat(64), provider: "anthropic", cross: true, status: "pass", blocking: 0, evidence: "../outside", continuity: "new" }] }));
+  const before = readFileSync(join(proj, "PROJECT.md"), "utf8");
+  for (const name of ["check", "done"]) {
+    const unsafe = runCli(home, wt, name, "P001", "T01");
+    assert.equal(unsafe.status, 1, unsafe.stdout + unsafe.stderr);
+    assert.match(unsafe.stdout, /빠진 것:[\s\S]*경로가 안전하지 않다/);
+  }
+  assert.equal(readFileSync(join(proj, "PROJECT.md"), "utf8"), before, "막힌 done은 아무것도 바꾸지 않는다");
+  rmSync(join(dir, "PRE-REVIEW.json"));
+  const done = runCli(home, wt, "done", "P001", "T01");
+  assert.equal(done.status, 0, done.stdout + done.stderr);
+  const doneGate = gates().filter((e) => e.data?.done === 1).at(-1);
+  assert.deepEqual([doneGate.ok, doneGate.msg], [true, "done"]);
+  assert.ok(doneGate.data.notices >= 1, JSON.stringify(doneGate));
+});
 
 test("허가 범위: 최신 원본과 대조해 여러 줄의 작은 수정만 진행하고 다음 검토에 보존한다", async () => {
   const h = permissionFixture();
@@ -877,8 +1013,8 @@ test("허가 범위: 최신 원본과 대조해 여러 줄의 작은 수정만 
     const original = readFileSync(path, "utf8");
     write(path, change(original));
     const result = h.gate("check");
-    assert.equal(result.status, 1, result.stdout + result.stderr);
-    assert.match(result.stdout + result.stderr, /범위 재검토/);
+    assert.equal(result.status, 0, result.stdout + result.stderr);
+    assert.match(result.stdout, /알림[\s\S]*범위 재검토/);
     write(path, original);
   }
   assert.deepEqual([h.pre, h.ledger, h.record].map((path) => readFileSync(path, "utf8")), pristine);
@@ -902,19 +1038,26 @@ test("허가 범위: 최신 원본과 대조해 여러 줄의 작은 수정만 
   ]) {
     write(h.target, current);
     const result = h.gate("check");
-    assert.equal(result.status, 1, result.stdout + result.stderr);
-    assert.match(result.stdout + result.stderr, /범위 재검토/);
+    assert.equal(result.status, 0, result.stdout + result.stderr);
+    assert.match(result.stdout, /알림[\s\S]*범위 재검토/);
   }
   writeFileSync(h.target, Buffer.concat([Buffer.from(h.snapshot), Buffer.from([0xff])]));
   assert.match(h.gate("check").stdout, /UTF-8 텍스트/);
   write(h.target, h.snapshot);
   chmodSync(h.target, 0o755);
-  assert.match(h.gate("check").stdout, /파일 모드/);
+  const mode = h.gate("check");
+  assert.equal(mode.status, 1, "검토 대상의 파일 종류·모드 변경은 경로 안전이라 막는다");
+  assert.match(mode.stdout, /빠진 것:[\s\S]*파일 모드/);
   chmodSync(h.target, 0o644);
   if (process.platform !== "win32") {
     renameSync(h.target, join(h.dir, "옛 대상.md"));
     symlinkSync(join(h.dir, "옛 대상.md"), h.target);
-    assert.match(h.gate("check").stdout, /경로가 안전하지 않다/);
+    for (const name of ["check", "done"]) {
+      const linked = h.gate(name);
+      assert.equal(linked.status, 1, "경로 안전 거부는 알림이 아니다");
+      assert.match(linked.stdout, /빠진 것:[\s\S]*경로가 안전하지 않다/);
+    }
+    assert.ok(lstatSync(h.target).isSymbolicLink());
     rmSync(h.target);
     renameSync(join(h.dir, "옛 대상.md"), h.target);
   }
@@ -1009,7 +1152,7 @@ test("허가 범위: 사용자의 A-3 예외는 유지하고 이전 탐침 허
     assert.equal(accepted.status, 0, accepted.stdout + accepted.stderr);
     write(join(h.wt, "src/feature.ts"), "export const feature = 2;\n");
     const narrowed = h.gate("check");
-    assert.equal(narrowed.status, prior ? 1 : 0, narrowed.stdout + narrowed.stderr);
+    assert.equal(narrowed.status, 0, narrowed.stdout + narrowed.stderr);
     if (prior) assert.match(narrowed.stdout, /사용자 예외는 앞선 허가 범위를 넓히지 않는다.*범위 재검토/);
   }
 });
@@ -1045,7 +1188,7 @@ test("T06 외부 검토와 생성한 PRE-REVIEW가 실제 프로젝트 check를
   assert.ok(postFixed.prompt.includes("허용 위치에 반영한 문구 A"));
 });
 
-test("done: check 통과 때만 상태·백로그·커밋 칸을 한 번에 맞추고, 실패하면 아무것도 바꾸지 않는다", async (ctx) => {
+test("done: 상태·백로그·커밋 칸을 한 번에 맞추고, 절차 지적은 알리며, 실패하면 아무것도 바꾸지 않는다", async (ctx) => {
   const direct = createProjectCalls();
   ctx.after(() => direct.close());
   const runDirect = direct.run;
@@ -1082,17 +1225,24 @@ test("done: check 통과 때만 상태·백로그·커밋 칸을 한 번에 맞
   const link = /백로그: \[[^\]]+\]\(([^)]+)\)/.exec(read(join(t01, "TASK.md")))?.[1];
   assert.ok(link !== undefined && existsSync(join(t01, link)), `TASK.md 출처 링크: ${link}`);
 
-  // 실패 — check가 통과하지 않으면 바이트 하나 바꾸지 않는다
+  // 절차 지적 — 판정이 통과가 아니어도 완료를 기록하고 지적을 알린다
   passTask(t01);
   writeFileSync(join(t01, "TASK-CLOSE.md"), read(join(t01, "TASK-CLOSE.md")).replace("판정: 통과", "판정: 막힘"));
   const backlogFiles = ["02_보내기.md", "00_현황.md"].map((n) => join(wt, "backlogs", "261001_알림", n));
   const dashboardBefore = read(join(wt, "backlogs/dashboard/data.js"));
   const before = [read(join(t01, "TASK.md")), read(projectPath), ...backlogFiles.map(read)];
   const bad = (await runDirect(home, wt, "done", "P001", "T01"));
-  assert.equal(bad.status, 1);
-  assert.match(bad.stdout, /판정이 "통과"가 아니다/);
-  assert.deepEqual([read(join(t01, "TASK.md")), read(projectPath), ...backlogFiles.map(read)], before);
-  assert.equal(read(join(wt, "backlogs/dashboard/data.js")), dashboardBefore);
+  assert.equal(bad.status, 0, bad.stdout + bad.stderr);
+  assert.match(bad.stdout, /알림[\s\S]*판정이 "통과"가 아니다/);
+  assert.match(read(join(t01, "TASK.md")), /^- 상태: 완료$/m);
+  const gate = read(join(proj, "log.jsonl")).trim().split("\n").map((line) => JSON.parse(line)).filter((e) => e.type === "gate" && e.data?.done === 1).at(-1);
+  assert.equal(gate.ok, true);
+  assert.equal(gate.msg, "done", "사건에는 원문을 쓰지 않는다");
+  assert.ok(gate.data.notices >= 1, JSON.stringify(gate));
+  assert.equal(Object.entries(gate.data).filter(([key]) => key.startsWith("notice_")).reduce((sum, [, n]) => sum + Number(n), 0), gate.data.notices);
+  // 아래 통과 사례를 위해 원래 상태로 되돌린다
+  [join(t01, "TASK.md"), projectPath, ...backlogFiles].forEach((path, i) => writeFileSync(path, before[i]!));
+  writeFileSync(join(wt, "backlogs/dashboard/data.js"), dashboardBefore);
 
   // 통과 — TASK.md·표·백로그 단계 파일·00 표, 커밋하지 않음
   passTask(t01);
@@ -1614,19 +1764,16 @@ test("정본 반영 표: 템플릿 브레인 행만 남은 표는 비었다고 
     .replace(/(## 보안\n\n<!--[\s\S]*?-->)/, "$1\n보안 검사 통과")
     .replace("## 지표", "## 지표\n\n시간과 리뷰를 확인했다.");
   writeFileSync(join(dir, "PROJECT-CLOSE.md"), close);
-  git(main, "add", "-A");
-  git(main, "commit", "-q", "-m", "main 직접");
-  const empty = runCli(home, main, "finish", "P001");
-  assert.equal(empty.status, 1);
-  assert.match(empty.stdout, /정본 반영 표가 비었다/);
   // 브레인이 있으면 main 직접 프로젝트도 브레인 행을 본다
   assert.equal(runPace(["brain", "init"], { home, cwd: main }).status, 0);
-  writeFileSync(join(dir, "PROJECT-CLOSE.md"), close.replace("| | <!-- 반영 · 해당 없음 --> | |", "| `docs/README.md` | 해당 없음 | 문서 변경 없음 |"));
   git(main, "add", "-A");
-  git(main, "commit", "-q", "-m", "브레인");
-  const brain = runCli(home, main, "finish", "P001");
-  assert.equal(brain.status, 1);
-  assert.match(brain.stdout, /브레인 행의 반영 칸은/);
+  git(main, "commit", "-q", "-m", "main 직접");
+  // 정본 반영·브레인 행 지적은 마감을 막지 않고 알린다
+  const noticed = runCli(home, main, "finish", "P001");
+  assert.equal(noticed.status, 0, noticed.stdout + noticed.stderr);
+  assert.match(noticed.stdout, /알림[\s\S]*정본 반영 표가 비었다/);
+  assert.match(noticed.stdout, /브레인 행의 반영 칸은/);
+  assert.match(readFileSync(join(dir, "PROJECT.md"), "utf8"), /^- 상태: 완료$/m);
 });
 
 
@@ -1647,7 +1794,8 @@ test("finish: changed sources produce candidate notes and every waived page must
   writeFileSync(join(wt, "docs", "README.md"), "# changed\n");
   git(wt, "add", "docs/README.md"); git(wt, "commit", "-qm", "source changed");
   const result = runCli(home, wt, "finish", "P001");
-  assert.equal(result.status, 1, "unfinished contract still blocks");
+  assert.equal(result.status, 0, "unfinished contract is a notice, not a stop");
+  assert.match(result.stdout, /알림[\s\S]*PROJECT-CLOSE\.md가 없다/);
   assert.match(result.stdout, /브레인 갱신 후보: .pace[\\/]brain[\\/]pages[\\/]concept[\\/]one.md/);
   assert.match(result.stdout, /브레인 갱신 후보: .pace[\\/]brain[\\/]pages[\\/]concept[\\/]two.md/);
   const changed = new Set(["docs/README.md"]);
@@ -1797,11 +1945,12 @@ test("commit gate: start 설치·갱신, check 실패/성공, 무관 커밋과 
   assert.equal(runCli(home, wt, "task", "P001", "검사").status, 0);
   git(wt, "add", "-A");
   const before = git(wt, "rev-parse", "HEAD");
-  const rejected = gitRun(wt, ["commit", "-qm", "feat(P001/T01): incomplete"]);
-  assert.notEqual(rejected.status, 0);
-  assert.equal(git(wt, "rev-parse", "HEAD"), before);
-  assert.match(rejected.stdout + rejected.stderr, /TASK-CLOSE/);
-  git(wt, "commit", "-qm", "wip: no tag");
+  // 형식이 빠진 태스크의 태그 커밋도 만들어지고, 훅 출력에 알림이 보인다
+  const incomplete = gitRun(wt, ["commit", "-qm", "feat(P001/T01): incomplete"]);
+  assert.equal(incomplete.status, 0, incomplete.stdout + incomplete.stderr);
+  assert.notEqual(git(wt, "rev-parse", "HEAD"), before);
+  assert.match(incomplete.stdout + incomplete.stderr, /알림[\s\S]*TASK-CLOSE/);
+  assert.equal(git(wt, "status", "--porcelain"), "", "훅 check는 로그를 쓰지 않는다");
   const task = join(projectDir(wt), "tasks", "T01_검사");
   passTask(task);
   git(wt, "add", "-A");
@@ -2659,7 +2808,7 @@ test('start 자동 커밋 자료는 작업본에서만 삭제된 인덱스 문
   assert.doesNotMatch(git(main, 'diff', '--cached', '--name-only'), /backlogs\/BL_EXISTING\/BACKLOG\.md/);
 });
 
-test('신규 태스크 사전 검토 게이트는 check와 done을 막고 기록 뒤 통과한다', async () => {
+test('신규 태스크 사전 검토 지적은 check와 done에 알림으로 보이고, 기록 경로가 안전하지 않으면 막는다', async () => {
   const { reviewHash } = await import('../src/project/pre-review.ts');
   const { home, main } = repoFixture();
   assert.equal(runCli(home, main, 'new', '검토 게이트').status, 0);
@@ -2676,26 +2825,38 @@ test('신규 태스크 사전 검토 게이트는 check와 done을 막고 기록
   passTask(dir);
   const task = readFileSync(join(dir, 'TASK.md'), 'utf8');
   assert.match(task, /사전 검토: v1/);
-  assert.equal(runCli(home, wt, 'check', 'P001', 'T01').status, 1);
-  assert.equal(runCli(home, wt, 'done', 'P001', 'T01').status, 1);
-  assert.match(readFileSync(join(dir, 'TASK.md'), 'utf8'), /상태: 진행/);
+  const noticed = (name: string) => {
+    const result = runCli(home, wt, name, 'P001', 'T01');
+    assert.equal(result.status, 0, result.stdout + result.stderr);
+    assert.match(result.stdout, /알림[\s\S]*사전 검토/);
+  };
+  const blocked = (name: string) => {
+    const result = runCli(home, wt, name, 'P001', 'T01');
+    assert.equal(result.status, 1, result.stdout + result.stderr);
+    assert.match(result.stdout, /빠진 것:[\s\S]*사전 검토: .*경로가 안전하지 않다/);
+  };
+  noticed('check');
+  noticed('done');
+  assert.match(readFileSync(join(dir, 'TASK.md'), 'utf8'), /상태: 완료/);
   write(join(dir, 'evidence', 'review.md'), '독립 검토 결과');
   write(join(dir, 'PRE-REVIEW.json'), JSON.stringify({ version: 1, author: 'openai', attempts: [{ hash: reviewHash(task), provider: 'anthropic', cross: true, status: 'pass', blocking: 0, evidence: 'evidence/review.md', continuity: 'new' }] }));
   assert.equal(runCli(home, wt, 'check', 'P001', 'T01').status, 0);
   assert.equal(runCli(home, wt, 'done', 'P001', 'T01').status, 0);
   assert.equal(runCli(home, wt, 'check', 'P001', 'T01').status, 0);
   writeFileSync(join(dir, 'TASK.md'), readFileSync(join(dir, 'TASK.md'), 'utf8') + '\n변경\n');
-  assert.equal(runCli(home, wt, 'check', 'P001', 'T01').status, 1);
+  noticed('check');
   const beforeProject = readFileSync(join(projectDir(wt), 'PROJECT.md'), 'utf8');
+  // 태스크 커밋이 없어 마감은 막히고, 사전 검토 지적은 알림으로 함께 보인다
   const finish = runCli(home, wt, 'finish', 'P001');
   assert.notEqual(finish.status, 0);
-  assert.match(finish.stdout + finish.stderr, /사전 검토/);
+  assert.match(finish.stdout, /알림[\s\S]*사전 검토/);
+  assert.match(finish.stdout, /빠진 것:[\s\S]*태스크 커밋이 없다/);
   assert.equal(readFileSync(join(projectDir(wt), 'PROJECT.md'), 'utf8'), beforeProject);
-  assert.equal(runCli(home, wt, 'done', 'P001', 'T01').status, 1);
+  noticed('done');
   assert.equal(readFileSync(join(projectDir(wt), 'PROJECT.md'), 'utf8'), beforeProject);
   git(wt, 'add', '-A');
   const commit = gitRun(wt, ['commit', '-m', 'feat(P001/T01): invalid review']);
-  assert.notEqual(commit.status, 0);
+  assert.equal(commit.status, 0, commit.stdout + commit.stderr);
   assert.match(commit.stdout + commit.stderr, /사전 검토/);
   const current = readFileSync(join(dir, 'TASK.md'), 'utf8');
   const newAttempt = { hash: reviewHash(current), provider: 'anthropic', cross: true, status: 'pass', blocking: 0, evidence: 'evidence/review.md', continuity: 'same' };
@@ -2707,22 +2868,24 @@ test('신규 태스크 사전 검토 게이트는 check와 done을 막고 기록
     { ...record, attempts: [{ ...newAttempt, status: 'fail', blocking: 1 }] },
     { ...record, attempts: [{ ...newAttempt, blocking: 2 }] },
     { ...record, attempts: [{ ...newAttempt, evidence: 'evidence/missing' }] },
-    { ...record, attempts: [{ ...newAttempt, evidence: '../outside' }] },
   ]) {
     writeFileSync(join(dir, 'PRE-REVIEW.json'), JSON.stringify(bad));
-    assert.equal(runCli(home, wt, 'check', 'P001', 'T01').status, 1);
-    assert.equal(runCli(home, wt, 'done', 'P001', 'T01').status, 1);
-    assert.equal(readFileSync(join(projectDir(wt), 'PROJECT.md'), 'utf8'), beforeProject);
+    noticed('check');
+    noticed('done');
   }
+  writeFileSync(join(dir, 'PRE-REVIEW.json'), JSON.stringify({ ...record, attempts: [{ ...newAttempt, evidence: '../outside' }] }));
+  blocked('check');
+  blocked('done');
   writeFileSync(join(dir, 'PRE-REVIEW.json'), '{');
-  assert.equal(runCli(home, wt, 'check', 'P001', 'T01').status, 1);
+  noticed('check');
   rmSync(join(dir, 'PRE-REVIEW.json'));
   symlinkSync('evidence/review.md', join(dir, 'PRE-REVIEW.json'));
-  assert.equal(runCli(home, wt, 'check', 'P001', 'T01').status, 1);
+  blocked('check');
   rmSync(join(dir, 'PRE-REVIEW.json'));
   symlinkSync('evidence', join(dir, 'linked'));
   writeFileSync(join(dir, 'PRE-REVIEW.json'), JSON.stringify({ ...record, attempts: [{ ...newAttempt, evidence: 'linked/review.md' }] }));
-  assert.equal(runCli(home, wt, 'check', 'P001', 'T01').status, 1);
+  blocked('check');
+  blocked('done');
 });
 
 test("start --launch: worktree에서 done이 백로그 현황 표를 고치고 main이 앞서 나가도 다시 띄운다", () => {
@@ -2770,13 +2933,14 @@ test('P017 T01 S-3: check와 done은 구현 후 reviewer 줄 형식 문제를 
   const beforeProject = readFileSync(join(projectDir(wt), 'PROJECT.md'), 'utf8');
   const outputs = ['check', 'done'].map((name) => {
     const result = runCli(home, wt, name, 'P001', 'T01');
-    assert.equal(result.status, 1, name);
+    assert.equal(result.status, 0, name);
+    assert.match(result.stdout, /알림/);
     return (result.stdout + result.stderr).split('\n').filter((line) => line.includes('구현 후 reviewer')).map((line) => line.trim());
   });
   assert.equal(outputs[0]!.length, 1, outputs.join('\n'));
   assert.match(outputs[0]![0]!, /T01: 구현 후 reviewer: 줄 누락/);
   assert.deepEqual(outputs[1], outputs[0]);
-  assert.equal(readFileSync(join(projectDir(wt), 'PROJECT.md'), 'utf8'), beforeProject);
+  assert.notEqual(readFileSync(join(projectDir(wt), 'PROJECT.md'), 'utf8'), beforeProject, 'done은 알림과 함께 완료를 기록한다');
   writeFileSync(join(dir, 'TASK.md'), readFileSync(join(dir, 'TASK.md'), 'utf8').replace('- 판정 주체: 자동 테스트\n', '- 판정 주체: 자동 테스트\n- 구현 후 reviewer: 생략 — 문구만 바뀐다\n'));
   pass(readFileSync(join(dir, 'TASK.md'), 'utf8'));
   const check = runCli(home, wt, 'check', 'P001', 'T01');
diff --git a/test/project-metrics.test.ts b/test/project-metrics.test.ts
index 6070766..847e186 100644
--- a/test/project-metrics.test.ts
+++ b/test/project-metrics.test.ts
@@ -67,11 +67,14 @@ test("metrics: CLI boundaries, fixed failure reason, blocked logging preserves g
   const dir = join(root, "projects", readdirSync(join(root, "projects"))[0]!);
   // Task commands also work for main-direct projects.
   assert.equal(runCli("task", "P001", "first").status, 0);
-  assert.equal(runCli("check", "P001", "T01").status, 1);
-  assert.equal(runCli("done", "P001", "T01").status, 1);
+  // Procedure findings are notices: the gate passes and records only a count and fixed categories.
+  assert.equal(runCli("check", "P001", "T01").status, 0);
+  assert.equal(runCli("done", "P001", "T01").status, 0);
   let es = readMetrics(dir);
-  assert.deepEqual(es.map((e) => [e.cmd, e.ok, e.task]), [["task", true, "T01"], ["check", false, "T01"], ["done", false, "T01"]]);
-  assert.equal(es[1]!.reason, "contract");
+  assert.deepEqual(es.map((e) => [e.cmd, e.ok, e.task]), [["task", true, "T01"], ["check", true, "T01"], ["done", true, "T01"]]);
+  const gates = readFileSync(join(dir, "log.jsonl"), "utf8").trim().split("\n").map((line) => JSON.parse(line)).filter((e) => e.type === "gate");
+  assert.equal(gates[0].msg, "check");
+  assert.ok(gates[0].data.notice_contract >= 1, JSON.stringify(gates[0]));
   assert.ok(es.every((e) => e.project === "P001" && Number.isFinite(Date.parse(e.ts))));
   const target = join(dir, "tasks", readdirSync(join(dir, "tasks"))[0]!);
   writeFileSync(join(target, "TASK.md"), "# T01\n\n## 기준\n| # | 기준 |\n|---|---|\n| T-1 | ready |\n");
diff --git a/test/team-metrics.test.ts b/test/team-metrics.test.ts
index 2e2bf40..ce82a58 100644
--- a/test/team-metrics.test.ts
+++ b/test/team-metrics.test.ts
@@ -2354,7 +2354,7 @@ for (const sourceInProject of [false, true]) test(`R83 비팀 보안 검사의 
   }
 });
 
-test("R81 작업 폴더의 ignored 태스크 증거만으로 팀 후보를 봉인하지 않는다", () => {
+test("R81 작업 폴더의 ignored 태스크 증거는 팀 후보에 없다고 알린다", () => {
   const { f, worktree, dir, run, reviewed } = mergeFixture();
   const opened = run("project", "task", "P001", "synthetic evidence");
   assert.equal(opened.status, 0, opened.stdout + opened.stderr);
@@ -2373,15 +2373,12 @@ test("R81 작업 폴더의 ignored 태스크 증거만으로 팀 후보를 봉
   reviewed("feat(P001/T01): synthetic checked task", contract, close, ignore, bundle, join(dir, "PROJECT.md"), join(dir, "log.jsonl"));
   const git = (...args: string[]) => f.git("-C", worktree, ...args);
   const head = git("rev-parse", "HEAD").stdout;
-  const rejected = run("project", "finish", "P001");
-  assert.notEqual(rejected.status, 0, rejected.stdout + rejected.stderr);
-  assert.match(rejected.stdout + rejected.stderr, /검사 후보의 증거 파일이 없다.*evidence\/proof\.txt/);
-  assert.equal(git("rev-parse", "HEAD").stdout, head);
-  assert.equal(readFileSync(evidence, "utf8"), "Synthetic working-only proof.\n");
-  assert.equal(git("add", "-f", "--", evidence).status, 0);
-  reviewed("synthetic add reviewed evidence", join(dir, "log.jsonl"));
-  const accepted = run("project", "finish", "P001");
-  assert.equal(accepted.status, 0, accepted.stdout + accepted.stderr);
+  const noticed = run("project", "finish", "P001");
+  assert.equal(noticed.status, 0, noticed.stdout + noticed.stderr);
+  assert.match(noticed.stdout, /알림[\s\S]*검사 후보의 증거 파일이 없다.*evidence\/proof\.txt/);
+  assert.doesNotMatch(noticed.stdout, /검사 후보의 증거 파일이 없다.*evidence\/bundle/, "커밋된 증거 묶음은 후보에서 찾는다");
+  assert.notEqual(git("rev-parse", "HEAD").stdout, head);
+  assert.equal(git("ls-files", "--", evidence).stdout, "", "작업 폴더의 ignored 증거는 마감 커밋에 들어가지 않는다");
   assert.ok(readdirSync(dir).includes("TEAM-FINISH.json"));
 });
 
@@ -2407,14 +2404,11 @@ for (const omitted of ["record", "attempt", "waiver"] as const) test(`R82 팀 
   const git = (...args: string[]) => f.git("-C", worktree, ...args);
   const head = git("rev-parse", "HEAD").stdout, original = readFileSync(ignored, "utf8");
   const missing = run("project", "finish", "P001");
-  assert.notEqual(missing.status, 0, missing.stdout + missing.stderr);
-  assert.match(missing.stdout + missing.stderr, /사전 검토: .*(?:증거|근거)|사전 검토: 기록 파일/);
-  assert.equal(git("rev-parse", "HEAD").stdout, head);
+  assert.equal(missing.status, 0, missing.stdout + missing.stderr);
+  assert.match(missing.stdout, /알림[\s\S]*(?:사전 검토: .*(?:증거|근거)|사전 검토: 기록 파일)/);
+  assert.notEqual(git("rev-parse", "HEAD").stdout, head);
   assert.equal(readFileSync(ignored, "utf8"), original);
-  assert.equal(git("add", "-f", "--", ignored).status, 0);
-  reviewed("synthetic add reviewed proof", join(dir, "log.jsonl"));
-  const accepted = run("project", "finish", "P001");
-  assert.equal(accepted.status, 0, accepted.stdout + accepted.stderr);
+  assert.equal(git("ls-files", "--", ignored).stdout, "", "작업 폴더의 ignored 근거는 마감 커밋에 들어가지 않는다");
   assert.ok(readdirSync(dir).includes("TEAM-FINISH.json"));
 });
 
@@ -2509,7 +2503,7 @@ test("R77 rebase 이후 검사 후보에서도 선언된 보안 검사를 통과
   assert.ok(!readdirSync(dir).includes("TEAM-FINISH.json"));
 });
 
-test("R80 rebase로 바뀐 마감 문서에 공통 검증을 적용한다", () => {
+test("R80 rebase로 바뀐 마감 문서에도 공통 검증을 적용해 알린다", () => {
   const { f, worktree, dir, run, reviewed } = mergeFixture();
   assert.equal(f.git("merge", "--ff-only", "project/P001").status, 0);
   const topic = join(worktree, "reviewed.txt");
@@ -2520,10 +2514,10 @@ test("R80 rebase로 바뀐 마감 문서에 공통 검증을 적용한다", () =
   assert.equal(f.git("add", "--", close).status, 0);
   assert.equal(f.git("commit", "-qm", "synthetic-base-with-empty-security-section").status, 0);
   const result = run("project", "finish", "P001");
-  assert.notEqual(result.status, 0, result.stdout + result.stderr);
-  assert.match(result.stdout + result.stderr, /PROJECT-CLOSE: ## 보안 절이 비었다/);
+  assert.equal(result.status, 0, result.stdout + result.stderr);
+  assert.match(result.stdout, /알림[\s\S]*PROJECT-CLOSE: ## 보안 절이 비었다/);
   assert.equal(f.git("-C", worktree, "merge-base", "--is-ancestor", "main", "HEAD").status, 0);
-  assert.ok(!readdirSync(dir).includes("TEAM-FINISH.json"));
+  assert.ok(readdirSync(dir).includes("TEAM-FINISH.json"));
 });
 
 for (const protectionAfterFinish of [false, true]) test(`R80 새로 편입할 중간 커밋의 보호 경로를 검사한다 (merge=${protectionAfterFinish})`, () => {
