# T01 대시보드 데이터 생성

- 프로젝트: [P019](../../PROJECT.md) · 백로그: [BL261127_02_프로젝트_대시보드와_E2E_시나리오_뷰어](../../../../backlogs/BL261127_02_프로젝트_대시보드와_E2E_시나리오_뷰어/BACKLOG.md)
- 상태: 진행
- 사전 검토: v1
- TASK 형식: v2

## 목적

프로젝트 대시보드(SC01)가 읽을 자료를 한 저장소의 P### 기록에서 만든다. 진행 중 worktree 프로젝트도 포함한다. 생성기가 읽는 원본을 원본 표로 정하고, 수동 재생성 명령으로 언제든 자료를 다시 만들고 화면을 연다(D22 (b)).

기록 명령 뒤 자동 갱신(D21 연결, D22 (a))은 T08(BR08)이 만든다(D27). T01 단독으로는 D22 (b)만 성립한다.

이 태스크는 P-1을 직접 채우고 P-2의 자료 쪽을 맡는다. 계약은 축소된 [BR01](../../../../backlogs/BL261127_02_프로젝트_대시보드와_E2E_시나리오_뷰어/BR01_대시보드_데이터_생성.md)이다. `D-n`은 BACKLOG 결정이고 정의를 되풀이하지 않는다. `K-n`은 이 태스크의 결정, `B`~`D`는 부류 규칙이다(규칙 A 갱신 표시는 T08로 옮겼다).

이 판은 BR01 분할(D27) 뒤 판이다. 직전 판(R4 검토 판)과의 경계는 [evidence/split-map.md](evidence/split-map.md)에, 관측·조건의 이동은 [evidence/preservation-r4-to-split.md](evidence/preservation-r4-to-split.md)에 있다.

## 재료

기준 커밋 `1ddeb80`(D27 반영), 코드 줄은 `226370a`에서 2026-11-28 확인.

- **재사용**
  - `statsRepo` `src/project/harness.ts:2245`, `listProjects` `:2112`.
  - `collectDashboard` `src/project/metrics-report.ts:81`. 홈 토큰 `tokens.ts:161`, 팀 `team-metrics.ts:139`(역할 토큰 `:378`), 검토 원장 `review-metrics.ts:309`, TASK-CLOSE `metrics-report.ts:28`을 읽는다.
  - `readEvents` `event-log.ts:90`은 `ts` 오름차순 안정 정렬이다(`:85`~`:88`). `collectStats`·`questionWait`(`metrics.ts:85`·`:64`)이 이 결과를 쓴다.
  - `InputSnapshot` `src/core/input-snapshot.ts:18`.
- **실측 입력**(P009·P011~P014·P019에 `InputSnapshot`)
  - 프로젝트 안: `log.jsonl`, `calls/log.jsonl`, `PROJECT.md`, `TASK-CLOSE.md`, `REVIEW-LOG.jsonl`·`REVIEW-FOLLOWUPS.jsonl`·`review-records/R*.json`. `handoffs.jsonl`·`TEAM-MEASUREMENT.json`은 없어 absent로 나왔다.
  - 프로젝트 밖: 출처 백로그 검토 원장, `.pace/team/agents/*.md`, 구형 `.pace/team/*.md`(`store.ts:79`~`:82`), `.pace/team/required-roles.json`.
  - 추적 밖: git log(`gitTime`), 홈 토큰 파일.
- **원본 쓰기 지점**(원본 표의 "쓰는 명령·함수" 칸 근거. 연결은 T08)
  - 추가: `recordEvents` `event-log.ts:69`, `HandoffStore.record` `handoff-store.ts:66`, `appendLedger` `review-log.ts:218`, followups `review-followup.ts:109`.
  - 교체: `recordAgentCall` `agent-calls.ts:231`, 결정 표 `event-log.ts:176`, `newBacklog` `backlog.ts:79`, `newBrief` `:109`(BR)·`:110`(BACKLOG), `refreshProjectMetrics` `metrics-report.ts:145`.
  - 교체(harness): PROJECT.md `harness.ts:536`·`:870`·`:936`·`:1868`·`:2043`, `writeBacklogState` `:1050`, done 쓰기 루프 `:1122`~`:1126`.
  - 새 파일: `createTeamMember` `src/team/store.ts:106`.
- **원본 아닌 쓰기**: `pace test` 신호는 Git 메타 폴더에 쓴다(`signals.ts:28`~`:48`). `syncTeam`은 native 생성물을 쓴다(`sync.ts:43`~`:49`).
- **정정(BR01 표 대비)**: task 쓰기는 `:936`, done 쓰기는 `:1080`·`:1122`. BR01의 `:1671`·`:1862`는 읽기 줄이다. backlog refresh 분기는 `cli.ts:1219`~`:1234`다.
- **git 시간 한도 경로**
  - `withGitLimits` `harness.ts:80`은 이미 내보내져 있다. `gitSpawn`(`:91`~`:97`)이 그 기한을 따른다.
  - `gitTime` `metrics.ts:81`은 고정 3초로 직접 실행한다.
  - `withGitLimits`는 블록 전체에 기한 하나를 둔다(`harness.ts:82`·`:94`). 뒤 호출의 남은 시간은 한도보다 짧다.
  - 수집의 git 호출에는 `worktree list`·`log` 외에 `for-each-ref`(`harness.ts:2117`)와 브랜치 대체 `show`(`:2102`)가 있다. 명령 진입부 저장소 확인(`openRepo`, `harness.ts:259`~`:271`)은 한도 블록 밖이다.
- **Git 공통 폴더**
  - PACE 운영 파일을 이미 Git 공통 폴더 아래에 둔다(`team/resource-lock.ts:94`, `handoff-private.ts:78`, `test-runner/signals.ts:34`). 이 선례들은 `pace/…` 하위 폴더를 만든다.
  - 찾기 함수 `commonGitDirectory`(`team/resource-lock.ts:69`~`:77`)는 한도가 5초 고정이고 `src/team/`은 민감 경로라 재사용하지 않는다.
- **잠금 복구 실측**(상위 검토 R5, `evidence/upper-review-2026-11-28-r5-repro.mjs`): 자료 폴더에 죽은 pid 형식의 잠금 이름 파일이 있으면 기존 복구(`dashboard.ts:44`~`:55`)가 미추적·추적 파일을 모두 지운다. 부모 폴더가 없으면 잠금 후보 `wx`가 `ENOENT`다(`dashboard.ts:13`~`:19`는 폴더가 없으면 잠금 전에 끝남).
- **실측 비용**(17개 프로젝트): 전체 9.3~13.6초. 토큰 탐색을 빼면 약 1초이고, CLI 시작은 약 0.4초다.
- **기존 백로그 대시보드**
  - `generateDashboard` `dashboard.ts:8`: 경로 검사 `:13`~`:19`, 잠금 `:22`~`:62`, 임시 파일 정리 `:64`~`:68`, 이스케이프 `:183`, 원자 교체 `:188`~`:191`.
  - `ensureLocalLink` 사전 검사 `dashboard-layout.ts:144`~`:161`, 생성·되돌리기 `:157`~`:177`. stage 정책 `harness.ts:162`~`:169`은 바꾸지 않는다.
- **문서**
  - `docs/DASHBOARD.md`(백로그만). `docs/README.md:55`·`:125`.
  - `.pace/test-map.json`(단위 없음). `docs/SECURITY.md:20`·`:21`·`:25`·`:28`·`:30`.
- **화면 요구**: 칸반 대기·진행·검토·완료와 막힘·게이트 실패 표시, 간트 4종과 현재 시각선(Canvas v8, `docs/plan.json`).

## 증명 범위

- 판정 주체: 자동 테스트(node --test, 임시 Git 저장소·임시 PACE_HOME, 주입한 홈·시계·실행기·쓰기 실패·멈춤 지점·git 한도)와 문서 대조 check
- 포함: 원본 표 문서와 입력 대조, 수동 재생성과 화면 열기(D22 (b)), 열기 경계(D), 생성 경로 닫힌 목록과 사전 검사(C), 수동 재생성의 실패와 겹침, 미병합 worktree에서의 수동 재생성, git 한도 경로, 도출 규칙, 총량 일치, 자료 계약(토큰 '없음'·게시 순번 자리 포함), 시험 검출력(B)
- 범위 밖
  - 화면은 T02 몫이다. E2E 행과 그 시험은 BR05 몫이다(D14). `suggestions`·`questions` 값은 T06·T07 몫이다.
  - 실제 opener 실행과 실제 홈은 쓰지 않는다. A1 관측은 T02로 넘긴다(K-2).
  - T08(BR08)로 옮긴 것은 아래 줄마다 split-map 근거를 단다(D27).
    - 기록 뒤 갱신 표시 규칙 A(`markDashboardSource`·표시 Set·쓰기 지점 표시 줄·쓰기 함수 주입 인자)와 `main` finally 재생성 — split-map "빠질 장치" 1·2.
    - 거짓 양성 부류 선언과 그 시험 — split-map "빠질 장치" 3.
    - 원본 표 행별 기록 뒤 재생성 시험(행마다 시나리오, 미병합 worktree의 기록 명령), 정본 표 "재생성 연결 지점" 칸 갱신 — split-map 1-2 T-1, 1-3 S-2~S-14.
    - 순번 값 부여와 게시 비교(Q1·Q2 비교 부분), `.pace-seq` — split-map "빠질 장치" 4·5, 표 3 I-2.
    - 비교에서 진 수동 재생성의 재수집(Q3) — split-map "빠질 장치" 6.
    - 절대 기한(Q4)과 한도 값, 훅 한도, `gitTime`·`withGitLimits`에 값 적용, 수동 명령 기한 — split-map "빠질 장치" 7, 애매 5·13. BR01은 한도를 받는 경로만 둔다.
    - 기록 모드 토큰 이월과 `tokens.ts` 끄기 선택지 — split-map "빠질 장치" 8, K-7.
    - 공유 잠금의 기한 인자 — split-map "빠질 장치" 9.
    - 원 기록 명령의 실패 격리(종료 코드·stdout·status 불변), call-hook·call-id 경로 — split-map "빠질 장치" 10, 1-3 S-20·S-21.
    - 민감 경로(`harness.ts`·`backlog.ts`·`team/store.ts`) 수정과 점검 메모 — split-map "빠질 장치" 11.
    - 동시 실행 끼어들기 시험(기록 게시자 포함) — split-map 1-3 S-31~S-33.
    - 강제 종료가 남긴 오래된 임시 파일 정리 — BR08 설계 3(D27).
    - D22 경계(원본을 못 바꾼 실패 뒤 PACE 밖 변경 미반영) — split-map 1-3 S-12·S-14, BR08.

## 기준

새 BR01 완료 기준 9개와 순서대로 1:1로 대응한다.

| # | 완료 기준 |
|---|---|
| T-1 | 원본 표가 `docs/DASHBOARD.md`에 정본으로 있고 코드 상수와 같다. 생성기의 실제 입력이 모두 그 표의 행에 맞는다. 행별 기록 뒤 재생성 시험은 T08(E2E 행은 BR05) 몫이다 (P-1) |
| T-2 | 출처 백로그 `## 미결`을 직접 편집하고 홈에 도구 세션 토큰을 더한 뒤 수동 재생성 명령을 1회 실행하면 다음이 모두 성립한다(백로그 대시보드가 없는 저장소에서도 같다) (P-1, P-2)<br>- 자료의 해당 값과 `generatedAt`, 토큰 값과 토큰 집계 시각이 바뀐다.<br>- 진입 화면 열기가 호출된다.<br>- 명령 뒤 main `git status`에 새 변경이 없다. |
| T-3 | 수동 재생성 실패와 겹침에서 다음이 성립한다 (P-1)<br>- 임시 파일 쓰기나 교체 실패를 주입하거나 자료 폴더 사전 검사가 거부하면, 직전 자료 바이트가 그대로이고 이 실행이 만든 파일이 남지 않으며 화면을 열지 않는다.<br>- 자료 폴더가 없을 때 수동 재생성 둘을 겹쳐 한쪽에 실패를 주입해도, 다른 쪽 게시본과 Git 제외 규칙이 남는다.<br>- 정리 대상과 같은 이름의 기존 미추적 사용자 파일은 정리 뒤에도 남는다. |
| T-4 | 미병합 worktree에서 수동 재생성을 실행하면 main 쪽 자료가 갱신되고 worktree에는 자료가 생기지 않는다 (P-1, P-2) |
| T-5 | 수집·사전 검사의 git 호출이 시간 한도 인자를 받는 경로를 지나고, 주입한 한도 값이 각 git 호출에 전달된다 (P-1) |
| T-6 | 칸반 열·간트 구간 도출 규칙이 `docs/DASHBOARD.md`에 있다. 사건 총량은 같고 순서가 다른 두 픽스처의 기대 열·구간 경계를 독립적으로 적었고, 정상 생성 진입점의 결과가 각 기대와 같다 (P-1, P-2) |
| T-7 | worktree 프로젝트와 병합된 프로젝트가 섞인 픽스처에서 둘 다 자료에 들어가고, 시간·토큰 총량이 같은 홈·환경·시계의 `collectDashboard` 결과와 같다 (P-1, P-2) |
| T-8 | 계약 예시가 계약 검사를 통과하고 깨진 예시는 실패한다 (P-1)<br>- 계약에 다음이 키가 없을 때의 뜻과 함께 있다: `generatedAt`, 토큰 집계 시각, 선택 키 `e2e`·`suggestions`·`questions`, 게시 순번 자리 `seq`.<br>- 순번이 없는 예시와 토큰 값·집계 시각이 '없음'인 예시는 통과한다. 깨진 순번은 실패한다. |
| T-9 | `.pace/test-map.json`에 새 검사 단위가 있다. `docs/README.md` 구성 요소 표 `백로그 대시보드` 행과 문서 표가 새 범위를 가리킨다. 민감 경로를 바꾸지 않았음을 `docs/SECURITY.md` 체크리스트로 점검한 기록과 새 모듈 행이 있다 (P-1, P-6) |

## 테스트

공통 조건

- 임시 Git 저장소이고, 따로 적지 않으면 백로그 대시보드가 없다. 미병합 worktree가 필요한 시험은 `pace project start --no-launch`로 만든다.
- "자료"는 main `backlogs/dashboard/projects/data.js`다. "Git 공통 폴더"는 main의 `git rev-parse --git-common-dir` 실경로이고, 공유 잠금 파일은 그 바로 아래에 둔다(C).
- 생성기 시계·홈·환경·실행기·멈춤 지점·git 한도는 함수 인자와 `MainDeps`로 주입한다. 운영용 환경 변수는 쓰지 않는다(가짜 git은 시험 프로세스의 PATH로만 둔다).
- 각 기대 결과의 **결함** 항목은 그 결함이 있으면 이 시험이 실패한다는 뜻이다(B).
- 전·후 값은 서로 다르고, 0·null과도 다르게 픽스처를 고정한다(B2).
- 주입 실패는 주입 지점 호출 수로 도달을 단언한다(B3).
- **관측 정의(T01 판)**: "갱신됨 X→Y"는 값이 X에서 Y로 바뀌고 `generatedAt`이 전진한다는 뜻이다. "그대로"는 자료 파일 바이트가 같다는 뜻이다. 순번 증가 관측은 T08이 더한다(BR01·D27).
- **시계**: `generatedAt`은 `MainDeps.now`로 주입한 시계다. 시험마다 앞 실행과 다른 값을 준다.
- **분기 도달**: 결함 칸은 사전에는 결함 부류까지만 정한다. 행에 "한 줄"이라 적힌 것도 그 부류를 가리킨다. 관측은 그 부류만 만드는 값으로 한다. 실제 코드 한 줄은 구현 뒤 tester가 변이 실행(그 줄을 지우거나 바꾸면 이 시험이 실패한 기록)으로 TASK-CLOSE에 남긴다.
- **규칙형 대상**: 기준이 전칭("모든", "각", 형식 범위)이면 시험은 사례 열거 대신 대상 집합을 만드는 규칙과 음성 대조를 적는다. 형식 제약이 있는 계약 키는 허용 경계 양끝 통과, 바깥 한 칸 실패, 형 틀림 실패, 키 없음 판정을 한 묶음으로 본다.
- **구현에서 정함**: 한도 수치·여유값, 멈춤 장치·주입 지점 이름, 가짜 git 구현, 픽스처 파일 이름, 잠금 함수 서명은 이 문서에서 확정하지 않는다.
- 시험 ID는 R4 판 ID를 유지한다. T08로 옮긴 ID(S-2~S-8, S-11~S-14, S-20, S-21, S-31~S-33)는 비워 둔다.

| ID | 유형 | 검증 기준 | 조건 | 행동 | 기대 결과 | 방법 |
|---|---|---|---|---|---|---|
| S-1 | check | T-1 | 문서 원본 표와 상수 `PROJECT_DASHBOARD_SOURCES` | 표를 파싱해 행 ID·경로 패턴·종류·쓰는 명령·함수를 상수와 비교 | 완전히 같음. 결함: 한쪽에만 있는 행, 같은 행 ID에 쓰는 함수나 경로 패턴만 다른 표·상수 | test/project-dashboard-sources.test.ts |
| S-15 | unit | T-1 | 모든 원본 종류(구형 팀 위치 포함), `InputSnapshot`. (나)의 모집단: 픽스처 저장소(main·worktree)와 주입 홈의 일반 파일 전부(`.git` 제외) | (가) 전체 생성. (나) 상수 패턴에 맞지 않는 파일 전부에 바이트를 덧붙이고 표 밖 새 파일(프로젝트 폴더의 `TASK.md` 등, K-11)을 더한 뒤 같은 시계로 다시 생성. 음성 대조: T01이 읽는 파일 행마다 그 행을 상수에서 뺀 표로 (나)를 다시 돌림 | (가) 기록 경로(파일·없음·목록)가 모두 상수의 PACE 행 또는 PACE 밖 행 패턴에 맞음. `InputSnapshot`은 호출자가 넣은 경로만 보므로 (가)만으로 판정하지 않는다. (나) 자료 바이트가 같음. 음성 대조는 뺀 행 파일의 변형이 자료를 바꿔 실패해야 함. 결함: 표에 없는 입력(기록 안 된 읽기 포함). 한계: 픽스처에 있는 파일 모집단에 한하고, 출력에 영향 없는 읽기는 검출하지 않는다(자료가 바뀌지 않으므로 D21 관점 무해) | test/project-dashboard-sources.test.ts |
| S-9 | unit | T-2 | 팀 측정 채택 프로젝트. ① 미병합 프로젝트(worktree 팀 원본에 새 역할 파일) ② main 소유 프로젝트(main 팀 원본에 새 역할 파일) | 각 경우 수동 재생성 | 갱신됨: 그 소유 프로젝트의 미사용 역할 후보 n→n+1. 다른 쪽 프로젝트의 값은 같음. 결함: 체크아웃 혼동(팀 원본을 `statsRepo` 소유 체크아웃에서 읽는 한 줄) | test/project-dashboard-sources.test.ts |
| S-10 | unit | T-2 | METRICS.md 없음. 하위 경우: `pace project finish`, main에서 `pace project merge --yes`가 쓴 METRICS.md | `stats --write` → 수동 재생성 → 결정 1건 기록 → `stats --write` → 수동 재생성. 하위 경우는 그 명령 뒤 수동 재생성 | 갱신됨: `metricsDoc` null → 결정 수 행 1 → 2. 하위 경우마다 `metricsDoc.at`·`metricsDoc.rows`가 그 METRICS.md와 같음. 결함: METRICS.md 판독 한 줄 | test/project-dashboard-sources.test.ts |
| S-16 | unit | T-2 | `## 미결` 1행→2행 편집, 홈 토큰 합 X→Y(X≠Y, 둘 다 0 초과), 가짜 진입 HTML. ① 백로그 대시보드 있음 ② 없음 | `main(["project","dashboard"], { openExec, now })` | 두 경우 모두 갱신됨: `backlog.open` 1→2, KPI 출력 토큰 X→Y, `tokensAt` 전진. 실행기가 상수 경로·진입 HTML 절대 경로 하나로 1회 호출되고 그 호출은 게시 뒤. 종료 0, main `git status --porcelain` 그대로. 결함: 직전 `generatedAt`을 넣은 채 게시, 수동에서 토큰을 다시 세지 않음 | test/project-dashboard.test.ts |
| S-17 | unit | T-2 | 진입 HTML ①없음 ②외부 링크 ③폴더 ④조상 링크 ⑥main 안의 다른 일반 HTML을 가리키는 링크. ⑤실행기 상수 경로가 일반 파일 아님(상수 표 주입) | `project dashboard` | 자료는 생성되고 실행기 호출 0회, 경로만 출력, 종료 0. ①은 안내, ②~⑥은 거부 경고. 결함: 존재만 확인하고 엶(D), 진입 경로 자체의 링크 거부·실경로 일치 검사 한 줄(⑥) | test/project-dashboard.test.ts |
| S-35 | unit | T-2 | 실행기가 시작 실패(오류 사건)를 내는 주입, 유효한 진입 HTML | `pace project dashboard` | 갱신됨, 실행기 호출 1회, 열기 실패 경고와 진입 경로 출력, 종료 0 | test/project-dashboard.test.ts |
| S-27 | unit | T-2·T-7 | 첫 출력 토큰 합 X, 추가 뒤 Y(X≠Y, 둘 다 0 초과) | 수동 재생성 → 홈에 추가 → 수동 재생성 | KPI·`tokens`: X → Y, `tokensAt` 전진. 결함: KPI 상수, 수동에서 토큰 미집계. 기록 명령 뒤 이월(X 그대로) 단계는 T08 | test/project-dashboard.test.ts |
| S-18 | unit | T-3 | 직전 자료가 있는 픽스처. ①임시 파일 쓰기 ②게시 rename에서 실패 주입 | `pace project dashboard` | 주입 호출 수 1. 직전 자료 바이트 그대로. 자료 폴더에 닫힌 목록 밖 파일과 이번 실행의 임시 파일이 없고, Git 공통 폴더에 이번 실행의 잠금·reaper·owner 임시 파일이 없음. 실행기 호출 0회. stderr 경고 한 줄, 종료 1(K-14). 결함: 실패 때 이 실행의 임시 파일을 지우는 한 줄, 게시 뒤에만 여는 한 줄 | test/project-dashboard.test.ts |
| S-19 | unit | T-3 | ① 추적된 `data.js` ② 표지 없는 `data.js` ③ 외부 `.gitignore` ④ Git 공통 폴더의 잠금 경로가 링크 ⑤ 자료 폴더에 잠금 이름(`.pace-refresh-lock`)·죽은 pid 형식의 파일: (가) 미추적 (나) Git 추적 ⑥ 자료 폴더에 그 밖의 추적 파일 1개 ⑦ `data.js` 자리에 폴더 | `pace project dashboard` | ①②③④⑤(나)⑥⑦: 기존 바이트 그대로, 새 경로 생성 0, 삭제 0, 실행기 호출 0회. 경고 한 줄, 종료 1(C·K-16). ⑤(가): 정상 게시되고 그 파일 바이트가 그대로. 결함: 자료 폴더 추적 파일·링크·폴더 검사 누락, 잠금 링크 검사 누락(④), 잠금 복구가 자료 폴더 파일을 만짐(⑤) | test/project-dashboard.test.ts |
| S-36 | unit | T-3 | 자료 폴더 없음. 수동 A·B, 멈춤 지점 주입. 잠금 안에서 직렬이므로 겹침은 두 순서뿐이다. 순서 1: A가 잠금 안에서 첫 생성(폴더·`.gitignore`) 직후 멈춤 → B 시작 → A 실패·되돌리기·잠금 해제 → B 진행. 순서 2: B 게시 완료 뒤 A가 임시 파일 쓰기에서 실패 | 각 순서 실행 | 순서 1: A가 멈춘 동안 B의 게시 호출 0(잠금 대기). B는 첫 생성부터 다시 하고 게시. 두 순서 모두 B의 게시본과 `.gitignore`가 남고 `check-ignore`로 제외됨. A가 만든 임시 파일은 없음. main `git status` 그대로. 결함: 첫 생성을 잠금 밖에서 함(순서 1), 다른 실행이 만든 것을 되돌림(순서 2) | test/project-dashboard.test.ts |
| S-37 | unit | T-3 | 자료 폴더에 `.pace-data-<무작위>.tmp` 이름 형식의 미추적 사용자 파일 1개 | 수동 재생성 정상 1회, 실패 주입 1회 | 두 경우 모두 그 사용자 파일 바이트가 그대로. 결함: 이름 형식만으로 정리 대상을 고르는 한 줄 | test/project-dashboard.test.ts |
| S-38 | unit | T-4 | 미병합 worktree 프로젝트, main 자료 있음 | worktree에서 `pace project dashboard --no-open` | main 자료 갱신됨(그 프로젝트 값 X→Y). worktree에 `backlogs/dashboard/projects/`가 생기지 않음. 결함: 출력 경로를 현재 체크아웃 기준으로 잡는 한 줄 | test/project-dashboard.test.ts |
| S-39 | unit | T-5 | 가짜 git(시험 PATH): 호출을 기록하고, 지정한 호출 하나를 오래 늦춤. 픽스처는 목록 수집의 세 분기(worktree 프로젝트, 브랜치만 있는 프로젝트 — `show` 경로, main 프로젝트)와 사전 검사, Git 공통 폴더 찾기를 모두 지남. 서로 다른 두 주입 한도 L1 < L2 | 기준 실행으로 수집 함수와 게시 함수를 직접 불러 그 구간에서 기록된 git 호출 전부를 지연 대상으로 삼는다(명령 진입부 `openRepo`는 한도 블록 밖이라 제외). 대상마다 L1·L2로 각각 실행 | 늦춘 호출이 종료 신호를 받은 시각이 L1 실행에서는 L1+여유 안, L2 실행에서는 L1+여유 뒤이고 L2+여유 안. 하한은 "L1+여유 초과"로만 단언한다(블록 기한 공유). 결함: 어느 한 호출의 한도 누락(고정 3초 `gitTime`, 기본 한도), 주입값 대신 상수 | test/project-dashboard.test.ts |
| S-22 | unit | T-6 | 같은 태스크의 task_start·task_done. A·B는 어느 쪽이 시간상 마지막인지 다르고, A는 물리 순서가 ts와 반대. C는 같은 ts 두 사건의 파일 순서만 다름 | 정상 생성 진입점(파일 읽기 포함) | A·B·C 각각 손으로 적은 기대 열·구간과 같고 A≠B. C는 파일 순서대로 갈림(안정 정렬). 결함: 파일 순서 소비, 불안정 정렬(B1) | test/project-dashboard.test.ts |
| S-23 | unit | T-6 | 재개, 연속 gate 실패, 실패·통과 review, 짝 없는 answer, t 없는 질문. 모든 구간 길이 0 초과 | 정상 생성 진입점 | 손으로 적은 열·구간 경계와 같음. 재개 뒤 진행, 실패 review 뒤 진행, 짝 없는 answer 무시, 프로젝트 줄 질문 구간 | test/project-dashboard.test.ts |
| S-24 | unit | T-6 | 재개 없음, 같은 시계. 작업·검토·질문 길이가 모두 0 초과로 서로 다름. question 없이 escalation 1건과 짝 answer가 있는 구간 포함 | 결과와 `collectStats` 비교 | 작업+검토 합 = `durationMs`. 질문 대기 합집합의 [시작, 끝] 안 길이 = `questionWaitMs`(escalation 구간 포함). 결함: 간트 질문 대기 시작에서 escalation 누락 | test/project-dashboard.test.ts |
| S-25 | check | T-6 | `docs/DASHBOARD.md` | 규칙 절 확인 | 열 4개·표시 2개·구간 4종·순서·경계·겹침·열린 구간 규칙이 있음 | test/project-dashboard.test.ts |
| S-26 | unit | T-7 | 미병합·병합 프로젝트 각 1개. 주입 홈(가짜 Claude·Codex 세션), 빈 도구 환경 변수. 토큰과 시간이 두 프로젝트 모두 0 초과이고 서로 다름. 고정 시계 | 전체 생성 | 두 프로젝트 존재. 시간·토큰 총량 = `collectDashboard`(같은 home·env·now). KPI 출력 토큰 = 손으로 계산한 기대 합 | test/project-dashboard.test.ts |
| S-28 | unit | T-8 | `docs/DASHBOARD-DATA.example.json`과 깨진 사례: 필수 키 삭제·형 틀림·알 수 없는 최상위 키·깨진 `seq`(음수·문자열·정수 아님·안전 정수 밖 `2**53`). 통과 사례: `seq` 없음, `seq: 0`, `seq: Number.MAX_SAFE_INTEGER`, `tokensAt: null`과 토큰 `null` | 계약 검사 | 예시와 통과 사례는 오류 0, 깨진 사례는 각각 오류. 결함: `seq` 형식 검사 한 줄, '없음' 허용 한 줄 | test/project-dashboard.test.ts |
| S-29 | unit | T-8 | 수동(전체) 모드 출력. 쓰기 전 계약 검사 실패 주입 | 계약 검사, 실패 주입 실행 | 출력 오류 0. 생성기는 쓰기 전에도 같은 검사를 하고, 실패하면 직전 자료 바이트가 그대로이며 열지 않음. 기록 모드 출력 검사는 T08 | test/project-dashboard.test.ts |
| S-30 | check | T-8 | 계약 절 | 키 확인 | `generatedAt`·`tokensAt`·선택 키 3개·`seq`의 부재 뜻과 '없음' 형식, `seq` 판정이 있음 | test/project-dashboard.test.ts |
| S-34 | check | T-9 | test-map, README, SECURITY, 이 문서 보안 절 | 확인, `pace test changed` 선택 결과 | 단위·두 행·SECURITY 새 모듈 행·점검 메모(체크리스트 7항목, 민감 경로 무수정 확인)가 있음 | 수동 + TASK-CLOSE |

## 접근

### 부류 규칙

- **A 갱신 표시**: T08(BR08)로 옮겼다(증명 범위 "범위 밖").
- **B 시험 검출력**: 각 시나리오는 결함과 차이를 강제하는 조건을 적는다. B1·B2·B3과 관측 정의·분기 도달은 시험 공통 조건을 따른다.
- **C 생성 경로 닫힌 목록**
  - 생성기는 아래 표 밖을 쓰거나 지우지 않는다.
  - 순서는 K-16을 따른다. 기존 상태를 먼저 검사하고, 없는 폴더·`.gitignore`를 만든 뒤 제외를 확인한다. 확인에 실패하면 이번 호출이 만든 것을 되돌린다(선례 `dashboard-layout.ts:157`~`:170`, 되돌리기 `:175`~`:177`).
  - 자료 폴더나 자료 파일 자리에 Git 추적 파일·링크·폴더가 있으면 쓰지도 지우지도 않고 경고한다.
  - 실패하면 이 실행이 만든 경로를 역순으로 지워 아무것도 남기지 않는다. 다만 게시에 성공한 `data.js`와 그때 만든 폴더·`.gitignore`는 남긴다.
  - 잠금은 기존 백로그 생성기의 잠금 코드(`dashboard.ts:22`~`:62`)를 함수로 떼어 공유한다. 잠금 폴더는 호출자가 정한다. 백로그 생성기는 지금 폴더(`backlogs/dashboard`)를 넘겨 동작이 그대로다.
  - 프로젝트 자료 생성기의 잠금 폴더는 main의 Git 공통 폴더 바로 아래다. 하위 폴더를 만들지 않는다(그 폴더의 첫 생성·되돌리기가 다시 생기므로). Git 공통 폴더는 항상 있으므로 만들지도 지우지도 않는다. 잠금 복구는 자료 폴더의 어떤 파일도 만지지 않는다.
  - Git 공통 폴더는 새 모듈이 자기 git 호출(`rev-parse --git-common-dir`, 한도 대상)로 찾고, 링크 없는 폴더인지 확인한다. `src/team/`의 찾기 함수는 쓰지 않는다(민감 경로).
  - 순서: 잠금 → 자료 폴더 사전 검사(K-16 ①) → 첫 생성(폴더·`.gitignore`) → 제외 확인. 첫 생성·그 되돌리기·임시 파일 쓰기와 게시·정리는 모두 그 잠금 안에서 한다.
  - 임시 파일은 잠금 안에서 만들고 정리한다(`dashboard.ts:64`~`:68` 방식). 정리는 이 실행이 만든 파일만 한다(이름 형식만으로 고르지 않음). 강제 종료가 남긴 오래된 임시 파일의 정리는 T08이다.
  - 수동 재생성 둘이 겹치면 순번이 없는 동안(T08 전) 마지막 게시가 이긴다.

| 경로(main 기준) | 만들기 | 지우기 |
|---|---|---|
| `backlogs/`, `backlogs/dashboard/`, `backlogs/dashboard/projects/` | 없을 때만, 잠금 안 | 이 실행이 만들었고 게시 전 실패일 때만 |
| `…/projects/.gitignore`(내용 `*`, PACE 표지) | 없을 때 `wx`, 잠금 안 | 이 실행이 만들었고 게시 전 실패일 때만 |
| Git 공통 폴더 바로 아래의 프로젝트 대시보드 전용 잠금·reaper·owner 임시 파일(이름은 구현에서 정함) | 공유 잠금 함수가 만듦 | 공유 잠금 함수 규칙대로(자기 것, 또는 reaper를 쥔 상태에서 죽은 pid의 같은 inode·내용) |
| `…/projects/.pace-data-<무작위>.tmp` | 잠금 안에서 `wx` | 이 실행이 만든 파일만 |
| `…/projects/data.js` | 임시 파일 rename으로만 교체 | 지우지 않음 |

자료 폴더 안에서 생성기가 만드는 것은 `.gitignore`·`.pace-data-<무작위>.tmp`·`data.js`뿐이다. T08이 이 목록에 순번 파일과 오래된 임시 파일 정리 규칙을 더한다.

- **D 실행 경계**
  - 실행기는 플랫폼별 절대 경로 상수다: darwin `/usr/bin/open`, win32 `C:\Windows\explorer.exe`, linux `/usr/bin/xdg-open`. 환경 변수·PATH는 쓰지 않는다.
  - 실행 직전 실행기 실경로가 일반 파일인지 본다.
  - 진입 HTML은 실행 직전에 다음을 모두 다시 검사한다(술어 선례 `dashboard-layout.ts:143`).
    - `realpath(mainRoot)` 안에 있다.
    - 실경로가 기대 경로와 같고, 조상 폴더에 링크가 없다.
    - 진입 경로 자체가 링크가 아닌 일반 파일이다(`lstat`).
  - 하나라도 어기거나 다른 플랫폼이면 호출 0회이고 경로만 출력한다. 셸 없이 분리 실행하며, 시작 오류는 경고만 낸다.

### 수동 재생성 흐름

- **순서**: 토큰 집계 → 수집 → Git 공통 폴더 확인(링크 아닌 폴더) → 공유 잠금 → K-16 ① 자료 폴더 기존 상태·추적 검사 → 첫 생성 → ③ 제외 확인 → ④ → 계약 검사 → 임시 파일 → rename 게시 → 잠금 해제 → 열기.
  - 토큰은 매번 새로 센다(D22 토큰 예외의 수동 쪽).
  - 게시 뒤에만 연다(BR01 "게시 뒤에만 화면을 연다", R4 P2의 경합 없는 부분).
- **git 한도 경로**: 수집은 `withGitLimits(한도, …)` 안에서 한다. `gitTime`(`metrics.ts`)은 같은 한도를 받는 선택 인자를 둔다(기본은 지금처럼 3초). 사전 검사와 Git 공통 폴더 찾기의 git 호출도 한도 인자를 받는다.
  - T01은 기본값을 두지 않고 주입될 때만 쓴다. 값과 적용은 T08이다.
- **생성기 함수 경계**: 수집과 게시를 따로 내보낸다. 수집은 부작용이 없다(인자 `root`·`now`·`home`·`env`·`gitLimit`·토큰 집계 여부). 게시는 잠금·사전 검사·임시 파일·rename을 맡는다. T08이 순번과 비교를 그 사이에 끼울 수 있게 하려는 것이다(split-map 표 3 I-1·I-4).
- **실패**
  - 생성·게시가 실패하거나 사전 검사가 거부하면 직전 자료를 그대로 두고 열지 않는다. 결과는 stderr 경고 한 줄과 종료 1이다(K-14).
  - 실행기 시작 오류는 자료가 게시된 뒤라 종료 0이다(S-35).

### 결정

| # | 고른 안 | 버린 안 | 이유 |
|---|---|---|---|
| K-1 위치 | main의 `backlogs/dashboard/projects/data.js`(`window.PACE_PROJECTS_DATA`), 자기 제외 `.gitignore`. 백로그 대시보드 상태와 무관. worktree에서 실행해도 main에 씀 | 루트·기존 `.gitignore` 수정, 커밋용 `.gitignore`, 백로그 대시보드 전제 | Git 변경 0(D13). 기존 `.gitignore`는 고치지 않는다(`dashboard-layout.ts:130`). 백로그 대시보드 전제는 검토 F2로 철회 |
| K-2 형식·A1 | data.js. A1 관측은 T02 실측 캡처로 넘긴다 | 이 태스크에서 fetch 실측 | 결과와 무관하게 동작한다. T01에는 진입 화면이 없다 |
| K-3 계약 | 아래 표. 원문 본문 없이 도출 값만 | 원본 본문을 실음 | 8MB 상한 반복 방지. 도출 규칙 정본 한 곳 |
| K-4·K-5 도출 | 아래 "도출 규칙"(순서는 `readEvents`) | 파일 물리 순서 | 시간 통계와 같은 순서여야 S-24가 성립한다 |
| K-6 연결 | T08(규칙 A). T01은 쓰기 지점을 고치지 않는다 | T01이 표시까지 | D27 귀속(split-map "빠질 장치" 1) |
| K-7 토큰 | 수동 재생성은 매번 토큰을 센다. 자료에 토큰 집계 시각 `tokensAt`과 '없음'(`null`)을 둔다. 기록 모드 이월과 `TokenOptions` 끄기는 T08 | 수동도 이월 | D22 토큰 예외(owner 결정, 아래). 수동 쪽은 BR01 완료 기준 2 |
| K-8 동시 실행 | 수동끼리는 공유 잠금으로 직렬화하고, 순번 없이 마지막 게시가 이긴다. 순번·비교·기한은 T08 | 순번 비교를 T01에 둠 | D27 귀속. 기록 게시자가 없는 T01에서는 마지막 기록 누락 경로가 없다 |
| K-9 수동 명령 | `pace project dashboard [--no-open]`: 전체 생성 뒤 진입 HTML `backlogs/projects.html`(T02가 만들고 이름 변경 가능)을 연다. 실행기 주입은 `MainDeps.openExec`, 시계는 `MainDeps.now` | `backlog refresh` 확장 | refresh는 커밋 전 관례이고 추적 파일을 갱신한다 |
| K-10 입력 대조 | 시험으로만 채택(S-15) | 채택 안 함 | 표 밖 입력은 D21 구멍이다 |
| K-11 TASK.md | 행으로 두지 않음(읽지 않음). BR06이 읽을 때 더함 | — | D21은 읽는 원본만 대상 |
| K-12 REVIEW-LOG | 읽는다(collectDashboard가 읽음) | 집계 복제 | T-7 유지 |
| K-13 METRICS.md | 원본으로 읽어 `metricsDoc`(수정 시각·항목·값)을 싣는다. 라이브 값·토큰과 섞지 않는다 | 파싱 안 함 | 검토 F1로 합의(D1)대로 |
| K-14 실패 | 수동 명령의 생성·게시 실패와 사전 검사 거부는 stderr 경고 한 줄 + 종료 1이고, 직전 자료를 보존하며 열지 않는다. 프로젝트 하나의 수집 실패는 그 프로젝트 `error`(나머지는 생성). 계약 검사 실패면 직전 자료 보존. 원 기록 명령 쪽 판정은 T08 | 실패를 종료 0으로 | BR01 "종료 코드와 안내는 설계에서"(애매 6) |
| K-15 경로 | T01은 기록 뒤 재생성이 없으므로 `boot`·읽기 전용 명령은 재생성하지 않는다. call-hook 경로는 T08 | — | D22 |
| K-16 사전 검사 | `ensureLocalLink` 순서. ① 조상·목록 경로 링크 없음, 자료 폴더·자료 파일 자리에 Git 추적 파일·링크·폴더 없음 ② `.gitignore`는 없으면 잠금 안에서 `wx`로 만들고, 있으면 PACE 표지 내용과 같아야 함 ③ `git check-ignore -q`로 `data.js`가 그 `.gitignore`로 제외되는지 확인(②에서 만든 뒤 확인, 실패하면 이 실행이 만든 것을 되돌림) ④ 기존 `data.js`는 단일 링크 일반 파일·미추적·PACE 표지 첫 줄. 하나라도 어기면 쓰지도 지우지도 않음 | 쓴 뒤 확인, 규칙을 만들기 전에 제외 확인 | 사용자 바이트 손실 방지(F4), 첫 실행 순서(R3 F4) |
| K-17 호환 | 구판 호환 장치 없음, `version: 1`. 게시 순번은 선택 키 `seq`로 미리 예약한다(T08이 값을 채워도 계약이 바뀌지 않게) | 순번 없이 내고 T08이 계약 변경 | 알 수 없는 최상위 키 거부와 충돌하지 않게(R4 F7, D27) |
| K-18 모듈 | `dashboard-sources.ts`는 원본 표 상수만 둔다. 표시 Set은 T08이 같은 모듈이나 새 모듈에 더한다 | T01이 표시 Set까지 | 애매 7. T01은 표시를 만들지 않는다 |

### 자료 계약(`docs/DASHBOARD.md` 정본, 예시 `docs/DASHBOARD-DATA.example.json`)

| 키 | 기본/선택 | 내용 | 없거나 빈 값 |
|---|---|---|---|
| `version`·`generatedAt`·`mode`·`repo.root` | 기본 | 1, 데이터 기준 시각(열린 구간의 now), `manual`(T08이 `record`를 더함), main 절대 경로(D11) | `generatedAt` 없음 = 위반 |
| `tokensAt` | 기본 | 토큰 집계 시각(ISO) | `null` = 아직 집계하지 않음 |
| `seq` | 선택 | 게시 순번. 0 이상의 안전한 정수. 값 부여와 비교는 T08 | 키 없음 = 순번 없음(비교 없이 교체). 정수가 아니거나 음수면 계약 위반 |
| `projects[]` | 기본 | `id`·`dir`·`name`·`state`·`checkout`·`checkoutPath`·`branch` | 빈 배열 = 프로젝트 없음 |
| `.kpi` | 기본 | 열별 태스크 수, `workMs`·`durationMs`·`questionWaitMs`, 게이트 실패, 열린 질문, 출력 토큰(`tokens`에서 계산) | 토큰 '없음' = `null` |
| `.tasks[]`·`.gantt[]` | 기본 | 열·표시·`since` / `task`·`kind`(`work`·`review`·`question`·`gate_fail`)·`start`·`end` | `end: null` = 열림 |
| `.decisionMemo[]` | 기본 | PROJECT.md 결정·진행 메모 행(최근 50) | 빈 배열 = 없음 |
| `.log` | 기본 | 종류·작성자별 수, 최근 500건(`msg` 300자, 원문 그대로), `calls`, `reviews`·`reviewLedger`, `handoffs` 수, `team`(역할 토큰 제외) | 원장 없음 = `null` |
| `.backlog` | 기본 | 출처 `id`·`state`·`briefs[]`(BR 파일)·`open[]`(`## 미결`) | 출처 없음 = `null` |
| `.tokens`·`.metricsDoc` | 기본 | 홈 세션 토큰(`at`) / METRICS.md 스냅숏(`at`·`rows`) | 미집계·파일 없음 = `null` |
| `.error`·`warnings[]` | 기본 | 프로젝트 수집 실패 / 생성 경고 | 없음 = 정상 |
| `e2e`·`suggestions`·`questions` | 선택 | BR05·BR06·BR07이 채움 | 키 없음 = 기능 없음 또는 생성 실패(`warnings`로 구분). 빈 값 = 계산했고 0건 |

토큰 원천 `tokens`·`log.calls`·`metricsDoc`은 서로 더하지 않는다. 캡처 그림은 싣지 않는다(D11).

### 도출 규칙(문서 정본으로 옮김)

- **순서**: `readEvents`(`ts` 오름차순, 같은 시각은 파일 순서).
- **칸반 열**(태스크별 마지막 열 사건)
  - task_start → 진행.
  - check 통과 → 검토. gate 실패 → 진행. done 통과는 열을 바꾸지 않는다.
  - review는 `data.fail`>0이면 진행, 그 밖은 검토.
  - task_done → 완료.
  - 열 사건이 없으면 PROJECT.md 표 상태를 쓰고, 표에도 없으면 대기다. 그 밖 사건과 t 없는 사건은 열을 바꾸지 않는다.
- **표시**: 막힘 = 짝 없는 question·escalation(키별 FIFO, 짝 없는 answer 무시, T07이 requestId로 교체). 게이트 실패 = 마지막 gate 실패.
- **간트**
  - 작업·검토 = 진행·검토 열에 머문 구간.
  - 질문 대기 = question·escalation부터 짝 answer까지(합집합).
  - 게이트 실패 = 실패부터 다음 통과 gate나 task_done까지(연속 실패 합침, 길이 0이면 점 구간).
  - 경계는 [시작, 끝)이고 열린 구간은 `end: null`이다. 길이 0인 작업·검토와 끝이 시작보다 앞선 구간은 버린다. 종류가 다르면 겹칠 수 있다.

### 원본 표(`docs/DASHBOARD.md`로 옮기고 상수와 같게 둠)

"재생성 연결 지점" 칸과 행별 시험은 T08이 채운다(D21·D27).

| 행 | 원본 | 종류 | 쓰는 명령·함수 | 재생성 연결·시험 |
|---|---|---|---|---|
| log | `projects/P###_…/log.jsonl` | PACE | `recordEvents`(추가) | T08 |
| calls | `…/calls/log.jsonl`(소유·main) | PACE | `recordAgentCall`(교체) | T08 |
| project | `…/PROJECT.md` | PACE | harness 교체 5곳, 결정 표 `event-log.ts:176` | T08 |
| backlog | 출처 `BACKLOG.md`·`BR…md` | PACE | `newBacklog`·`newBrief`·`writeBacklogState`·done 루프 | T08 |
| handoffs | `…/handoffs.jsonl` | PACE | `HandoffStore.record`(추가) | T08 |
| review-ledger | 프로젝트·태스크·evidence·출처 백로그의 검토 원장·`review-records` | PACE | `appendLedger`·followups(추가) | T08 |
| team-definitions | `.pace/team/agents/*.md`, 구형 `.pace/team/*.md` | PACE | `createTeamMember`(새 파일) | T08(판독은 S-9) |
| metrics | `…/METRICS.md` | PACE | `refreshProjectMetrics`(교체) | T08(판독은 S-10) |
| e2e | `…/e2e/` | PACE(BR05) | BR03 기록 함수 | BR05 |
| outside-docs | 직접 편집: PROJECT.md, `## 미결`, `TASK-CLOSE.md`, `TEAM-MEASUREMENT.json`, `required-roles.json`, 팀 정의 | PACE 밖 | 없음 | 수동 재생성(S-16) |
| outside-git | git 커밋(`gitTime`, 낡은 캡처) | PACE 밖 | 없음 | 수동 재생성 |
| outside-tokens | 홈 세션 토큰 | PACE 밖 | 없음 | 수동 재생성(S-16·S-27) |

### 바꿀 파일

- 새로 만들기
  - `src/project/project-dashboard.ts`: 수집·도출·계약 검사·게시·수동 명령·열기 경계.
  - `src/project/dashboard-sources.ts`: 원본 표 상수, import 없음(K-18).
  - `docs/DASHBOARD-DATA.example.json`.
  - `test/project-dashboard.test.ts`, `test/project-dashboard-sources.test.ts`.
- 고치기
  - `src/cli.ts`: `project dashboard`, `MainDeps.openExec`, `MainDeps.now`(`cli.ts:195`~`:198`).
  - `src/project/dashboard.ts`: 잠금 코드를 잠금 폴더를 호출자가 정하는 공유 함수로 뗀다(R2 판 복원, R3 F5). 백로그 동작은 바꾸지 않고, 기존 `test/backlog-dashboard.test.ts`가 회귀를 확인한다. 기한 인자는 T08이 더한다.
  - `src/project/metrics.ts`: `gitTime`에 한도 선택 인자(기본은 그대로 3초). 값 적용은 T08.
- 문서·설정
  - `docs/DASHBOARD.md`: 계약·도출 규칙·원본 표·수동 재생성·열기 경계 절.
  - `docs/README.md:55`·`:125`, `docs/SECURITY.md` 새 모듈 행.
  - `.pace/test-map.json` 단위 `project-dashboard`(sources: 새 두 모듈, `dashboard.ts`. tests: 두 시험과 `test/backlog-dashboard.test.ts`). 착수 때 BL261125_01·BL261124_01과 test-map 형식을 다시 대조한다.
- 바꾸지 않는 것: `harness.ts`(`withGitLimits`는 이미 내보내져 있음), `src/boot.ts`, `src/agent/call-hook.ts`, 쓰기 지점 9개 파일(T08), `tokens.ts`(T08), `stageDashboard`, 백로그 data.js 정책.

### 보안 영향(`docs/SECURITY.md` 체크리스트)

- **민감 경로**: `docs/SECURITY.md:13`~`:26`의 경로는 바꾸지 않는다(`harness.ts`·`backlog.ts`·`team/store.ts`·`boot.ts`·`call-hook.ts` 무수정). 새 모듈은 main에 쓰고, main의 Git 공통 폴더 바로 아래에 잠금 파일을 쓰며, opener를 실행하므로 SECURITY에 행을 더한다. `src/team/`의 Git 공통 폴더 찾기 함수는 쓰지 않는다.
- **비밀**: 사건 요약·호출 지표·토큰 수만 싣는다. 소통 본문은 싣지 않는다. 절대 경로는 Git 밖 자료에만 둔다.
- **입력**: `PROJECT_DIR` 정규식으로 고른 폴더만 쓴다. git과 opener는 인자 배열로 실행하고 셸을 쓰지 않는다. `<`·U+2028·U+2029를 이스케이프한다(`dashboard.ts:183` 방식).
- **경로**: 규칙 C 목록과 K-16 사전 검사, 규칙 D 실경로 검사를 따른다.
- **권한**: 기본은 쓰지 않음과 열지 않음이다.
- **의존성**: 새 의존성이 없다.
- **오류**: 경고에 본문이 없다. 수동 명령은 실패 때 직전 자료를 두고 열지 않으며 종료 1이다.
- **되돌리기**: 자료는 Git 밖 파생물이다. 사용자·추적 파일은 덮지 않는다. 이 실행이 만든 것만 지운다. 8MB를 넘으면 쓰지 않는다.

### 결정 기록·확인 요청

- **K-7 토큰 이월**
  - owner 결정(2026-11-28): (1) 이월하고 `tokens.at` 표시. 질문 "토큰 숫자는 언제 새로 셀까요?" 답 "가끔만 세기". BACKLOG D22 토큰 예외로 기록(A-1).
  - 이월은 기록 뒤 재생성의 동작이라 T08이 구현한다. T01은 수동 쪽(매번 셈)과 계약의 `tokensAt`·'없음'을 맡는다.
- **K-1·K-13**: 자체 판단(워크트리 PM)을 철회했다 — 검토 F1·F2로 합의대로.
- **P4 "대기 상한 초과 = 생성 실패"**: 허브 판단 철회 — R3 F6·공동 시도 2. Q1~Q4로 대체했고, Q1~Q4는 D27로 T08에 옮겼다.
- **A 거짓 양성(추가·새 파일 쓰기가 원본을 바꾸기 전에 실패한 부류)**: 무해 선언과 S-12 (가)(나) 시험은 규칙 A와 함께 T08로 옮겼다.
- **D27 분할(2026-11-28)**: owner A-1 답 "BR01 둘로 나누기"로 기록 뒤 자동 갱신 장치를 T08(BR08)로 뗐다. 이 판은 새 BR01 완료 기준 9개에 맞춰 줄였고, 경계는 split-map, 관측 이동은 preservation-r4-to-split에 있다.
