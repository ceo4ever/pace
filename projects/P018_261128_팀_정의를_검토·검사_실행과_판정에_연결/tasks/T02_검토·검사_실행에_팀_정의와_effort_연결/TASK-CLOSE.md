# T02 검토·검사 실행에 팀 정의와 effort 연결 — 마감

- 태스크: [TASK.md](TASK.md) · 판정: 통과

## 목표 달성 판정

- 상위 목적 정합: 맞음. BR02 목적(검토·검사·상위 검토가 팀이 정한 역할과 effort로 실행되고 호출 원장이 그 사실을 보이게 한다)과 백로그 목표(만들어 둔 팀을 실제 검토·검사에서 쓰게 한다)에 대응한다. 독립 tester의 1단계 목표 대조는 1~3회차 모두 "맞음"이었다(`evidence/tester-post/round1.md`~`round3.md`).
- 달성: 달성. `--call-agent <구성원>`이 라벨에서 적용으로 바뀌었다. run·verify가 팀 원본의 정의 본문과 등급 model·effort를 싣고, 원장 행에 적재한 정의의 지문이 남으며, 팀 지표는 지문 있는 완료 호출만 사용으로 센다. 격리 임시 저장소의 실제 호출 2회(verify·tester run)에서 effort 요청 high → 실제(host) high, 지문이 원본 직접 계산값과 같았고, 팀 지표가 두 역할을 사용으로, 지문 없는 라벨 행의 구성원은 미사용 후보로 남겼다(`evidence/real-calls.md`).
- 독립 판단: tester 3회차(태스크 상한)는 목표 달성 "달성", T-1·T-3~T-7 충족, T-2 fail(구현 후 검토 프롬프트 경로의 시험 검출력). 허브 결정(msg_891c4081d0e1)으로 코드 변경 없이 시험 1건을 보강하고 tester 재실행 없이 진행했다. 구현 후 reviewer는 R1 fail → R2 fail(예산 소진) → 공동 시도 R3 fail로, 남은 blocking F5·F7·F8(문서 안내 정합 — 보안·데이터 손실·비가역 아님)을 허브가 상한에서 수용했다(owner 사전 위임에 따른 허브 결정, `review-note --request-waiver`·`--decision`).
- 한계: 아래 "남긴 것".

## 기준 대조

| # | 결과 | 증거 |
|---|---|---|
| T-1 | 통과 | S-1(`test/agent-team-call.test.ts`), S-5(정의는 호출이 귀속되는 체크아웃에서 읽음 — main에서 범위 지정·`--cwd` 태스크·worktree 루트·백로그 각 쪽, 범위 없는 팀 이름 거부, main에만 있는 구성원 거부): Codex stdin이 정의 본문으로 시작·사용자 입력이 뒤, `-m`·`model_reasoning_effort`가 등급 값, `--ignore-user-config`·`--sandbox read-only` 유지. Claude는 `--append-system-prompt-file` 내용 = 본문, `--model`·`--effort` 등급. 명시 `--effort low`·`--model`이 해당 필드만 이김. 원장 `agent`·`effort.requested`·`definition`(정규화 SHA256 직접 계산값) |
| T-2 | 통과 | tester 3회차 fail 뒤 허브 결정(msg_891c4081d0e1)으로 시험 1건 보강. S-2: 일반 verify는 도구 프롬프트 전체와 동일, `--call-agent`는 `정의 본문 + 빈 줄 + 그 전체`와 동일. 구현 후 검토(`evidence/post-review-diff.md`)도 구조화 프롬프트(질문 묶음·12항목·태스크 계약) 전체 동일 — 있음·없음 둘 다(변형 M27~M29 검출). verify Codex 인자 `-m <codex high>`·`model_reasoning_effort="high"`·`--ignore-user-config`, stdin이 reviewer 본문으로 시작하고 "너는 독립 검토자다"가 뒤. `--model`은 model만 이김. 같은 제공자 대체(실패한 Claude 교차 시도 + Codex 대체) 둘 다 본문·등급 포함, 두 행 모두 지문 |
| T-3 | 통과 | S-3: 팀에 없는 `claude`, 손상 원본, 손상 등급 설정, `--system-prompt-file`·ACP(codex-acp, effort 미지원)·`--chain` 조합(대안 명령 문구), verify의 없는 이름 — 모두 `invalid_request`, 실행기 호출 0, 원장 없음, verify는 REVIEW-LOG·검토 기록 없음. BR02 필수 회귀: `--call-agent` 없는 run·verify는 기존 인자·프롬프트, 원장 행에 지문 없음 |
| T-4 | 통과 | S-4·S-6: `--call-file`의 지문 새로 넣기·바꾸기 거부(원장 불변), 같은 값 반복은 보존. 채택 프로젝트에서 지문 있는 완료 행의 구성원은 `unusedRoleCandidates`·`requiredRoleNonParticipation`에서 빠지고, 라벨 행·실패 행·구간 밖 행의 구성원은 남음. 미채택 프로젝트는 지문 행만으로 `team` 없음(기존 `agent-calls.test.ts` "verify 대체 2행" 시험의 첫 stats). S-6: 조회는 stats 호출 절과 같은 병합 원장(소유 worktree + main, 같은 ID 한 번)으로 main에서 부른 호출을 참여로 셈, `stats --write`(결산)는 결산 체크아웃 원장만, 같은 ID의 지문 충돌은 판독 불가 + 경고·원장 참여 0 |
| T-5 | 통과 | `evidence/real-calls.md`: verify·tester run 각 1회, effort high → high(host), 지문 일치, 팀 지표 사용 집계·라벨 행 비집계, 지문 위조 입력 거부 |
| T-6 | 통과 | `grep -n "system-prompt-file\|--effort medium" docs/TEAM.md` 결과 없음, `pace team sync --check` "팀 6명 · 두 호스트 생성물 일치", `intent check`(PROJECT.md·BACKLOG.md·BR02) 문제 0, `intent lint --skill skills/pace-project-dev` 문제 0, `intent index --check` 최신. 구현 후 검토 반영으로 스킬·문서의 호출 안내 9곳을 "프로젝트·태스크 범위의 호출은 항상 그 소유 worktree를 실행 위치로", tester 두 단계 호출, 구현 후 reviewer `--call-agent`로 정렬한 뒤에도 같은 검사를 다시 통과했다(`evidence/hub-decision-post-r2.md`). `test/project-dev-skill.test.ts`는 바꾸지 않았다 |
| T-7 | 통과 | `evidence/check.md` 4회차: 종료 0 — 1592 · 1574 pass · 0 fail · 18 skipped(3회차 dashboard-init 1건 실패는 단독 3회·4회차에서 재현 안 됨) |

## 단위 테스트

- 대상: `node --test test/agent-team-call.test.ts` 6/6(S-1~S-6). 마지막 수정 회차는 지시대로 대상 시험 + `pace test changed`(전체 검사로 전환, 통과)만 돌렸다.
- 변형 M1~M29 모두 검출(`evidence/mutation.md` — tester 1·2·3회차 반영 절별).
- 고정 시험 변경(`test/agent-calls.test.ts`):
  - fixture에 `pace-reviewer`·`pace-backlog-planner` 원본을 추가했다. 이유: 이제 `--call-agent`가 팀 원본에 없는 이름을 실행 전에 거부한다(T-3). 기존 시험 3건이 원본 없이 이름을 라벨로 썼다.
  - "verify 대체 2행, 참조·측정 일치, 기존 집계와 독립"의 마지막 비교: 원장을 치운 stats와 원장 있는 stats의 `team` 전체 동일 단언을, `unusedRoleCandidates`만 따로(원장 있음 `[pace-backlog-planner]`, 없음 `[pace-backlog-planner, pace-reviewer]`) 단언한 뒤 나머지 동일로 바꿨다. 이유: T-4가 의도적으로 지문 있는 완료 호출을 참여로 세게 했다. 사건 수·검토 원장 독립 단언은 그대로다.

## E2E

- 실제 호출(S-5): 통과. `evidence/real-calls.md`. 설치본은 새 원장 필드를 읽지 못하므로 P018 원장이 아니라 격리 임시 저장소에서 source CLI로 했다(허브 결정).
- effort `none` 관측(BR02 첫 기준, 판정 없음): `evidence/effort-none-probe.md`, 허브 보고 완료.

## 리뷰

| 역할 | 회차 | 요청 시각(KST) | 회수 시각(KST) | 판정 |
|---|---|---|---|---|
| 사전 reviewer | R1 | 11-29 11:03:21 | 11:04:19 | fail — blocking 2(F1 T-2 등급 model 미요구, F2 T-3에 기존 경로 회귀 포함) → TASK 수정 |
| 사전 reviewer | R2 | 11:04:54 | 11:05:52 | pass — blocking 0, implementation(경로 제한 없음) |
| tester | 1 | 11:44:38 | 11:52:45 | fail — blocking 4 should_fix 1(검출력 부족, 손상 원장 stats 중단) |
| tester | 2 | 12:06:48 | 12:14:14 | fail — blocking 3, T-2 same_class → 허브 (A)(B)(C) |
| 문제 해결자(워크트리 PM) | T-2 같은 부류 진단 | 12:15:23 | 12:18:48 | 같은 부류 추가 목록·(A)(B)(C) 평가 → 함께 반영 |
| tester | 3 | 12:51:48 | 13:00:59 | fail — blocking 1, T-2 same_class(구현 후 검토 구조화 프롬프트 경로 비교 없음), 회차 상한 → 허브 |
| 허브 결정 | tester 3회차 반환 | 13:01 | msg_891c4081d0e1 | 선택지 1 — 시험 1건 보강(코드 0), tester 재실행 없음 |
| reviewer(구현 후) | 첫 시도 | 13:13:25 | 13:13:25 | 미실행 — `--call-scope`는 verify 옵션이 아님(사용 오류, 호출로 세지 않음) |
| reviewer(구현 후) | R1 | 13:13:45 | 13:16:17 | fail — blocking 2(F1·F2 스킬 tester 호출 안내) should_fix 2(F3·F4) → 허브 |
| 허브 결정 | R1 반환 | 13:16 | msg_3b95a3ea660a | 선택지 1(새 정의 원칙) — 스킬 두 곳 '항상 소유 worktree에서'·두 단계 호출 순서 |
| reviewer(구현 후) | R2 | 13:19:34 | 13:21:44 | fail — R1 F1·F2 해소, 새 blocking 2(F5 TEAM.md 문제 해결자 호출 실행 위치 — F1과 같은 부류, F6 구현 후 배정 --call-agent 안내 없음) should_fix 2, 예산 소진 → 허브 |
| 허브 결정 | R2 반환 | 13:2x | msg_df8a5b70df4a | 선택지 1 — 호출 안내 통일(문서 9곳)·F6, 한정 확인 1회, 전문가 호출 없음(문서 지적·부류 원인 확인됨, 비용) |
| reviewer(구현 후) | 공동 시도 R3(확인 1회) | 13:25:25 | 13:27:27 | fail — F6 해소, blocking 3(F5 지속: TEAM.md:187 예시 실행 위치, 새 F7 AGENT-CALL.md:41 `--cwd`+상대 `--target`의 main 사본 판독, 새 F8 tools.md:7 호스트 기능 우선 표와 충돌) should_fix 2 → 허브 |
| 허브 결정 | 공동 R3 반환 | 13:28 | msg_6a29d8c187a4 | 선택지 1 — 남은 blocking 수용·한계 기록 후 마감, TEAM.md 180·187행 예시 일치만 수정 |

- 구현 후 R1 첫 시도는 `--call-scope`를 verify에 줘 사용 오류로 실행되지 않았다(호출로 세지 않음).
- 확인 경로: 허브 결정의 `review-note --confirm F5`는 도구가 거부했다("일반·공동 예산과 최신 지적 ID·원래 위치 및 수정 지문을 대조한다" — `canConfirm`은 공동 시도 2회 뒤에만 연다). 같은 확인 1회를 공동 시도 1회(`--joint`)로 하고 허브에 알렸다.
- 남은 blocking 수용 기록: `evidence/hub-decision-post-accept.md`(대상 해시 `4cdf84d1…`), `evidence/waiver-request-post.json`(F5·F7·F8 각 A-3과 이유), `review-note --request-waiver skip` → `--decision --by user` — owner 사전 위임(P018)에 따른 허브 결정이며 owner가 이 건을 직접 답한 것이 아니다.
- 문제 해결자 호출: tester 2회차 same_class 뒤 워크트리 PM이 1회(`evidence/troubleshooter-t02.md`). 구현 후 예산 소진(R2) 뒤 전문가 호출은 허브 판단으로 생략했다 — 지적이 문서 문장에 한정되고 PM이 부류 원인을 짚었다(비용).
- reviewer 배정 이유: TASK의 `구현 후 reviewer: 필요`. 호출 진입점의 새 거부 분기, 영속 호출 원장의 형식·쓰기 규칙 변경, 팀 지표 판정 변경.
- 결정 기록: 허브 결정(main 판단, owner 사전 위임) — BR02 밖 선택 4건(PROJECT.md 결정 메모 11:20, msg_5b2c53449c8e). owner 위임 범위 확정은 P018 프로젝트 폴더의 owner-delegation-p018.md.
- 교본: TypeScript 색인 — 상대 import `.ts`, 타입 전용 문법. 실패 주입으로 검출력 확인.

## 남긴 것

- **구현 후 R1·R2 should_fix(받지 않음, 허브 결정):** F3 — effort를 지원하지 않는 p 실행기가 verify에 주입되면 검토 예산 예약 행이 남은 채 실행 전 거부된다(`src/agent/verify-cli.ts:353`, 기본 Claude·Codex p는 effort 지원이라 일반 경로에서 닿지 않음). F4 — 실행기가 입력을 stderr로 되돌리고 실패하면 붙인 정의 본문이 호출자 오류 출력에 실린다(`src/agent/p-executor.ts:213`, minor, 권한 밖 전달 경로 미확인).
- **수용한 blocking F5·F7 — 후속 "호출 범위가 실행 위치와 대상을 정한다(도구)":** 문서는 "프로젝트·태스크 범위의 호출은 항상 그 소유 worktree를 실행 위치로 부른다"로 통일했고 TEAM.md 예시에 `--cwd "$owner_worktree"`를 넣었다. 그래도 main에서 부를 때 실행 cwd·상대 `--target`이 호출 위치를 따르는 불일치(F5 예시 실행 위치, F7 `--cwd`+상대 `--target`의 main 사본 판독)는 문서로 닫히지 않음이 두 회차로 확인됐다. 도구가 호출 범위에서 실행 위치와 대상을 스스로 정하는 후속으로만 닫는다 — 프로젝트 issue `호출-범위가-실행-위치와-대상을-정한다`.
- **수용한 blocking F8 — 후속 "호스트 기능 선택 표와 팀 구성원 호출의 우선순위 정리":** `tools.md:7` 선택 표와 `goal-review.md:36`은 호스트 기능을 앞세우고, 이번 안내는 팀 tester를 PACE 호출 두 번으로 부른다. 프로젝트 issue `호스트-기능-표와-팀-구성원-호출-우선순위`.
- **한정 확인 경로 대체:** 허브 결정의 `review-note --confirm`은 도구가 공동 시도 2회 뒤에만 열어(`canConfirm`) 거부됐다. 같은 확인 1회를 공동 시도 1회(`review-note --joint`)로 했다.

- **tester 3회차 T-2 fail 뒤 재실행 없음:** 태스크당 tester 상한(3회, 허브 지시 msg_8cdb697ef10a)에 닿아 허브 결정(msg_891c4081d0e1)으로 구현 후 검토 프롬프트 경로의 전체 입력 동일 시험 1건만 보강했다(코드 변경 0). 보강 시험의 검출력은 PM 변형 M27~M29로만 확인했고 독립 tester는 다시 보지 않았다. 구현 후 reviewer가 그 diff를 포함해 검토했다.
- **팀 지표의 main 호출(결산):** 조회는 main 원장까지 합쳐 세지만, 마감·`stats --write`는 결산 체크아웃 원장만 읽는다. main에서 부른 호출이 결산 원장에 없으면 마감 지표의 참여로 잡히지 않는다(`docs/TEAM-METRICS.md`, 허브 결정 (C)).
- **전체 검사 3회차의 간헐 실패:** `test/dashboard-init.test.ts` 1건(형제 저장소 `.git` 스냅숏 차이)은 T02와 무관한 코드이고 단독 3회·4회차에서 재현되지 않았다.

- **설치본과 원장 형식:** 새 원장 필드 `definition`은 설치 전까지 설치본이 읽지 못한다. 새 source CLI로 지문 행을 쓴 원장을 설치본으로 읽으면 판독 오류다. 그래서 P018 원장에는 설치본으로만 기록했고, 이 태스크의 tester 호출도 설치본(라벨 동작)으로 했다. 병합·설치(P017 D5 조건) 뒤부터 지문이 남는다.
- **P017 남은 일:** 설치 전 최종 설치 후보 + base 트리 재생은 병합 뒤 main에서 허브가 한다.
- **main native 호출:** 원장 밖이라 사용·미사용 근거가 아니다(G4 축소, `docs/TEAM-METRICS.md`에 적음). 허브 상위 검토는 문서대로 직접 p 한 줄로 부르면 원장에 남는다.
- **effort `none`:** 요청 없을 때 머리글 `none`이 추론 없음인지 기본값 표시인지는 판정하지 않았다(E3 미확인 유지). `--call-agent`를 쓰면 의도한 effort가 명시된다.
