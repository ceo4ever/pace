# T01 새 프로젝트의 작업자 역할 채우기 — 마감

- 태스크: [TASK.md](TASK.md) · 판정: 통과

## 목표 달성 판정

- 상위 목적 정합: 맞음. 이 태스크는 owner Q2(새 프로젝트의 작업자 역할 칸을 팀 lead로 채워, 워크트리 PM이 제우스 프로필에 lead 정의를 더해 실행되고 팀 측정이 켜지게)와 BR01 목적에 대응한다. 독립 tester의 1단계 목표 대조는 12회 모두 "맞음"이었다(`evidence/tester-post/round1.md`~`round12.md`).
- 달성: 달성. `--no-lazy-fetch`를 지원하는 Git에서 `pace project new`가 커밋된 단일 lead를 칸에 쓰고, `start`가 그 값을 `role.source: project`로 선택한다(S-1). 그 칸으로 실제 Orca를 launch한 세션의 호스트 기록에서 두 가지를 직접 대조했다. SessionStart 훅이 제우스 프로필을 첨부했고, 커밋된 lead 원문 전체가 수신됐다. start 사건에는 `teamMetricsVersion: 1`이 남았다(`evidence/real-launch.md`, `evidence/s5check.py`). tester 8~12회차가 기존 transcript로 독립 재대조했고, `hook`·`lead` 마스크는 각각 미확인으로 바뀌었다.
- 독립 판단: tester 12회차 판정 pass, 목표 달성 "달성". 구현 후 reviewer 한정 확인 R3는 pass(blocking 0). 수정한 계약(해시 `18901c11…`)의 사전 reviewer R7은 pass(blocking 0)이고 implementation 허가 8경로를 냈다. 번복 없음.
- 한계: 아래 "남은 것"에 정리했다. 실제 launch는 1회, 구형 Git은 모사로만 확인했다. 구형 Git 빈칸(owner A-1)은 이제 T-2 계약 문장에 들어 있다.

## 기준 대조

| # | 결과 | 증거 |
|---|---|---|
| T-1 | 통과 | `--no-lazy-fetch` 지원 Git 기준. S-1 11건 — resources.md 공존, 작업본에서만 지운 lead, 폴더로 바뀐 maker, CRLF 작은 lead, `eol=lf`+`autocrlf=true` 큰 lead, 전각 유사 폴더, `ident`, main 전용 상대 속성 파일, 부분 클론 로컬 정상, 비구성원 파일 4,000개, 번호 할당 전 탐색. 결과는 모두 종료 0, `pm <!-- … -->`, start `role.source: project`. 경계 2건: 체크아웃 전용 크기 증가는 start가 거부, 로컬 replace는 new·start·checkout이 같은 보기. 채움 시험은 T-1 전제대로 `git --no-lazy-fetch --version` 종료 0인 Git에서만 실행한다(`fillsOnly`) |
| T-2 | 통과 | S-2 22건 — 계약 사례(lead 0·2, 팀 없음, 형식 오류, 두 위치 중복, 링크, maker 손상, 미커밋 lead, 작업본에서만 lead로 바꾼 maker), 폴더·파일 형식 손상, 대소문자·확장자·호환 별칭, HEAD 이동 혼합, 부분 클론 blob·tree 누락(실측 Git 2.55.0과 환경 차단을 무시하는 Git 모사). 부분 클론 사례는 upload-pack 시작 0건으로 외부 접근이 없음을 확인했다. 미지원 Git 모사(부분 클론·일반 저장소, owner A-1)는 래퍼가 옵션 거부 전부터 인자를 기록하고, new 동안 `ls-tree`·`cat-file` 0건(roleReads 빈 배열)·upload-pack 0건. 결과는 모두 종료 0·빈칸 |
| T-3 | 통과 | S-3 가짜 Orca: spec 첫 줄에 lead 경로·지문, `--model claude-opus-5-5 --effort high`, `teamMetricsVersion: 1`, `hasTeamContract` 참. S-5 실제 launch: `evidence/real-launch.md` 관측 (1)~(5)와 음성 대조. 기대 프로필 식별(R7 F1 보완, PM 읽기 전용 관측 2026-11-29): 훅 홈 `~/.pace`의 profiles에는 `default` 하나만 있고 그 SOUL.md 제목이 `# 제우스`라 다른 프로필이 첨부될 후보가 없다. launch 당시의 옵션 확인 종료 코드는 기록하지 않았다(아래 남은 것) |
| T-4 | 통과 | S-4: cursor는 지원 Git에서 new가 채운 칸으로 실행한다. cursor는 worktree·브랜치·Orca 호출 전에 거부되고, `ok: false` 감사 행 1건만 남는다(역할·측정 없음, `hasTeamContract` 거짓). 기존 빈칸 PROJECT는 BR01:26 필수 회귀로 S-4에 남아 옵션 지원과 무관하게 실행하며, 역할·측정이 없다 |
| T-5 | 통과 | `evidence/check.md` 16회차: `PACE_SKIP_BROWSER_E2E=1 npm run check` 종료 0 — tests 1586 · pass 1568 · fail 0 · skipped 18 |

## 단위 테스트

- `node --test --test-name-pattern "P018 T01" test/project-role.test.ts` — 38/38 통과. 부분 클론·셈 시험은 POSIX 전용이다. 채움을 기대하는 시험은 PATH의 Git이 `--no-lazy-fetch`를 알 때만 실행된다(구형 호스트 모사에서 16 통과·21 건너뜀·실패 0).
- 전체: `PACE_SKIP_BROWSER_E2E=1 npm run check` 16회차 종료 0(1586 · 1568 pass · 0 fail · 18 skipped). 앞선 회차에서 T01과 무관한 간헐 실패가 두 번 있었다(daemon "이미 실행 중", changed-test 시간 민감). 단독 재실행에서는 통과했고 `evidence/check.md`에 기록했다.
- 변형 시험(임시 사본)은 `evidence/mutation.md`에 있다. 현재 코드에 대한 변형 M1~M10, M15, M20, M23~M27은 모두 검출됐다. 삭제된 설계에 대한 변형 M11b~M14, M16~M19, M21, M22는 폐기했다고 표기했다.

## E2E

- S-5 실제 Orca launch(Claude 작업자 1회): 통과. 근거는 `evidence/real-launch.md`(시도 1~3, 실패 시도 분리)와 `evidence/s5check.py`(transcript 대조·마스크 음성 대조)다. 세션 원문 ID와 프로필 본문은 증거에 남기지 않았다.

## 리뷰

| 역할 | 회차 | 요청 시각(KST) | 회수 시각(KST) | 판정 |
|---|---|---|---|---|
| 사전 reviewer | R1 | 11-28 23:07:52 | 23:09:33 | fail — blocking 4 → TASK 수정 |
| 사전 reviewer | R2 | 11-28 23:10:27 | 23:11:57 | fail — F4 재발, 예산 2/2 소진 → 허브 |
| 사전 reviewer | 공동1 R3 | 11-28 23:17:13 | 23:18:18 | fail — F5 |
| 사전 reviewer | 공동2 R4 | 11-28 23:20:48 | 23:21:44 | pass — blocking 0 |
| 사전 reviewer | 범위 재검토 시도 | 11-29 08:17:49 | 08:17:50 | 미실행 — 종료 16 `budget_exhausted` |
| 사전 reviewer | 재개 1회 R5 | 11-29 08:26:05 | 08:27:10 | fail — blocking 3 → owner 결정으로 TASK 3줄 되돌림, PRE-REVIEW waiver |
| 문제 해결자(허브) | 마감 게이트 차단 진단 | 09:03:34 | — | check 범위 오류(R4 probe+빈 paths 계승) → 위임 재개 (a) |
| 사전 reviewer | 위임 재개 1 R6 | 09:08:03 | 09:09:56 | fail — blocking 2(F1 TASK:64 차단 전 판독, F2 T-4 첫 문장 = R5 F3 재발), 허가 없음 → 허브 |
| 문제 해결자(허브) | R6 원인 진단 | 10:43:27 | — | 원인 층 계약 설계 → TASK 9개 행 교체안 |
| 사전 reviewer | 위임 재개 2 R7 | 10:46:31 | 10:48:19 | pass — blocking 0, should_fix F1(S-5 기대 프로필 식별), implementation 8경로 |
| tester | 1 | 11-28 23:49:26 | 11-29 00:02:13 | fail |
| tester | 2 | 00:11:52 | 00:15:33 | fail |
| tester | 3 | 00:38:10 | 00:41:59 | fail |
| tester | 4 | 03:19:05 | 03:22:52 | fail |
| tester | 5 | 03:36:51 | 03:44:02 | fail → 조기 문제 해결자 |
| tester | 6 | 04:00:16 | 04:09:21 | fail |
| tester | 7 | 04:25:52 | 04:30:15 | fail → 허브: 예측 설계 중단 |
| tester | 8 | 05:03:30 / 재시도 05:07:15 | 05:07:01(agent_failed) / 05:15:42 | fail — 구형 Git 부분 클론 지연 가져오기 |
| tester | 9 | 07:22:47 | 07:30:53 | pass |
| tester | 10 | 07:47:20 | 07:51:40 | fail — replace 불일치·구형 분기 경합(같은 부류) → 허브·owner A-1 |
| tester | 11 | 08:18:22 | 08:23:16 | fail — 목록 1MiB 초과 빈칸 → 허브(Q1) |
| tester | 12 | 08:38:03 | 08:42:43 | pass — should_fix: 목록 8MiB 초과 빈칸 |
| reviewer(구현 후) | R1 | 07:31:50 | 07:33:44 | fail — blocking 3(F1 GIT_CONFIG, F2 replace, F3 HEAD 혼합) + should_fix F4 |
| reviewer(구현 후) | R2 | 08:42:55 | 08:45:05 | fail — blocking 2(F5·F6 new 경합), should_fix F7, 예산 2/2 소진 → 허브 |
| reviewer(구현 후) | 한정 확인 R3 | 08:57:20 | 08:59:04 | pass — blocking 0, should_fix F7 |

- 구현 후 R1의 첫 요청(07:31:30)은 대상 형식(순수 diff 아님) 때문에 거부됐다. 호출로 세지 않았다.
- R2 뒤 확인 경로: `review-note --joint`는 도구가 거부했다("현재 예산과 판정에서 공동 검토를 열 수 없다"). 그래서 F5 수정 확인(`--confirm F5`, focused_check) → `verify` R3 pass로 진행했다.
- 문제 해결자 호출:
  - 조기 1회: 워크트리 PM이 tester 5회차 same_class 신호로 불렀다(`evidence/troubleshooter-early.md`).
  - owner 요청 1회: 허브가 실행했다(tester 8회차 지적, `evidence/lazy-fetch-expert.md`·`lazy-fetch-receipt.json`). 원본 result.json은 보존하지 않았다.
  - 구현 후 소진 인계의 허브 전문가 호출은 실행되지 않았다. 허브 누락이다. 허브가 worktree·main 코드 대조로 직접 진단했고, 한정 확인 R3가 pass했다.
  - 호출 원장 `calls/log.jsonl` 행에 receipt ref를 연결했다.
- 결정 기록(근거 파일은 `evidence/`):
  - 허브 결정(main 판단):
    - 커밋 원본만 판독하고 미래 worktree 설정 예측은 계약 밖으로 둔다.
    - 지연 가져오기 차단을 채택했다(`lazy-fetch-expert.md`).
    - replace 차단을 되돌렸다(`owner-decision-old-git.md`).
    - 목록 버퍼 8MiB와 지원 Git 시험 조건을 정했다.
  - owner 결정:
    - A-1: 미지원 Git은 빈칸(`owner-decision-old-git.md`).
    - A-3: 생략 → 재개 1회로 대체(`owner-decision-a3-scope-review.md`, `owner-decision-a3-resume.md`).
    - A-1·A-3: R5 뒤 TASK 3줄 되돌림과 waiver(`owner-decision-revert-contract.md`). 아래 R6 뒤 허브 결정으로 대체됐다. 그 waiver는 `b26df1ed…` 해시에만 걸리며 지금은 비활성 보존이다.
  - owner 사전 위임(P018)에 따른 허브 결정: R2 뒤 역할 탐색을 번호 할당 앞으로 옮기고, 기존 경합을 issue로 발의하고, 한정 확인 경로를 택했다(`hub-decision-post-r2.md`, 위임 원문은 P018 프로젝트 폴더의 owner-delegation-p018.md).
  - owner 사전 위임(P018)에 따른 허브 결정(추가 검토 2회 사용):
    - 마감 게이트 차단 뒤, R4 판본 그대로 사전 검토 1회를 재개했다(`hub-decision-pre-gate.md`, `pre-gate-expert.md`). 결과는 R6 fail이다.
    - R6 뒤에는 전문가 교체안대로 TASK 9개 행(45·46·48·55~59·64)을 교체하고 마지막 1회를 재개했다(`hub-decision-pre-r6.md`, `pre-r6-expert.md`). owner 확인 원문은 그 파일에 있다. 결과는 R7 pass다.
- reviewer 배정 이유: TASK의 `구현 후 reviewer: 필요`. 민감 경로(`harness.ts` new)가 영속 PROJECT 필드를 새로 쓰고, 그 값이 start 역할 선택과 팀 측정으로 이어진다.
- 특수 기능:
  - Orca 실제 launch: S-5 호스트 기록 관측에 필요했다.
  - 독립 tester: `pace agent run --mode p`(Codex).
  - reviewer: `pace agent verify`(원장 연속성).
- 교본: TypeScript·verification 색인.
  - 상대 import에 `.ts`를 붙이고 타입 전용 문법만 썼다.
  - 버그는 RED 시험부터 썼다(tester 2회차 결함).
  - 실패 주입(변형 시험)으로 검출력을 확인했다.

## 남긴 것

- **구형 Git(`--no-lazy-fetch` 미지원)에서는 자동 채움이 없다.** owner A-1에 따라 역할 객체를 읽지 않고 빈칸으로 두며, new는 종료 0이다. 이 예외는 R6 뒤 허브 결정으로 T-2·S-2 계약 문장에 들어갔다(R7 pass). R5 지적 F1·F2는 그 교체로 반영됐다. F3(T-4 첫 문장)은 BR01:26 필수 회귀로 S-4에 옮겼다.
- **S-5 한계(R7 F1, should_fix):** launch 당시의 옵션 확인 종료 코드는 기록하지 않았고 소급해 적지 않는다. 현재 호스트 Git(2.55.0)은 종료 0이다. 기대 프로필은 PM이 읽기 전용으로 식별했다(기준 대조 T-3). 다음 실제 launch 증거에는 두 값을 함께 남긴다.
- **로컬 `git replace`는 계약 밖이다.** new·start·checkout이 같은 Git 보기를 쓴다(경계 시험).
- **R7-b(계약 밖, 동작 유지):** 커밋된 lead가 64KiB 안이어도 새 worktree의 체크아웃 변환으로 64KiB를 넘을 수 있다(예: main 전용 상대 `core.attributesFile`의 `eol=lf`+`core.autocrlf=true`, 또는 `.gitattributes` `eol=crlf`). 그러면 new는 lead를 채우고, 첫 start는 worktree 생성 뒤 크기 오류(종료 1)로 작업자 실행 전에 멈춘다. 복구하려면 PROJECT.md의 `- 작업자 역할:` 값을 비우거나 lead 원본을 줄여 커밋한 뒤 start를 다시 실행한다.
- **should_fix(owner Q1, 안전 쪽):**
  - F7: lead가 채워진 PROJECT.md가 64KiB를 넘으면 첫 start가 worktree 생성 전에 거부된다. 역할 칸을 비우면 진행된다.
  - 비구성원 파일 약 32,000개로 팀 목록이 8MiB를 넘으면 빈칸이 된다.
- **기존 결함 issue 발의:** `project-new-번호-할당과-쓰기-경합`(R2 F5·F6). 동시 `new`가 같은 번호를 받거나, 같은 경로의 문서를 덮어쓸 수 있다(데이터 손실). main에도 있는 결함이다. 이 diff는 역할 탐색을 번호 할당 앞으로 옮겨 그 구간을 늘리지 않는다.
- **확인 한계:** 실제 launch는 Claude 1회다. 구형 Git은 PATH 셈 모사로만 확인했다(바이너리 실측 없음). 부분 클론·셈 시험은 POSIX 전용이다.
- **Orca 시험 repo(`launch/app`):** 숨김 처리했으나 등록이 남아 있다. Orca에 제거 명령이 없어 사용자가 앱에서 지워야 한다.
- **T02 참고:** TEAM.md·WORK-PROCESS.md의 new 채움 문서 정렬은 T02 범위(BR02)다. 구형 Git에서 채움이 없다는 사실도 그 문서에 적는다.
