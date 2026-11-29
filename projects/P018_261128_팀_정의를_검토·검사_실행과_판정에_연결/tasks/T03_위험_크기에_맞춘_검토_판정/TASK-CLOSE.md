# T03 위험 크기에 맞춘 검토 판정 — 마감

- 태스크: [TASK.md](TASK.md) · 판정: 통과

## 목표 달성 판정

- 상위 목적 정합: 맞음. BR03 목적(검토 판정이 위험의 크기를 따라 검토 반복이 끝난다)과 owner 결정 Q1(사전 검토는 시험 검출력을 묻지 않는다, 안전 쪽 과잉 거부·닿지 않는 입력 지적은 막지 않는다, 보안·데이터 손실·비가역은 지금처럼 막는다)에 대응한다. 상위: owner가 자리를 비워도 품질을 지키며 끝까지 가고 검토·검사 반복에 시간과 토큰을 낭비하지 않는다.
- 달성: 달성(새 검토 기준). 사전 검토에서 도구가 조립하는 지시문(첫 검토·재검토·focus, 기준 유무)과 `--call-agent pace-reviewer` 정의 본문은 하위 확인 `scope`·`observable`·`reviewer`·`breadth` 넷만 묻고 tester 인계 문장을 담는다. 모든 단계의 impact 지시는 회귀 문장과 Q1의 minor 문장을 담는다. 판독(분류기)은 바꾸지 않아 옛 기록은 저장된 판정 그대로 재계산된다. 실제 실행에서 P017 T01 사전 고정 입력의 프롬프트에 검출력 질문이 없었고, 실제 사용 경로의 보안 결함은 사전·구현 후 모두 blocking이었다(`evidence/acceptance.md`).
- 독립 판단: tester 1회차는 1단계 "어긋남", 2단계 목표 "미달" — T-1 fail(설치 전 detection 차단으로 fail한 사전 기록 뒤의 재검토가 그 지적을 기존 blocking 목록에 싣고 해소를 묻는다), T-2~T-6 충족. 허브 결정(msg_c654edc0fa7e, owner 사전 위임)으로 코드를 더하지 않고 전이 효과로 수용해 아래 한계로 기록했고 tester 2회차는 돌리지 않았다. 구현 후 reviewer R1은 pass(blocking 0, should_fix 2).
- 한계: 설치 전에 detection 차단으로 fail한 사전 기록이 있는 진행 중 태스크는 다음 재검토에서 그 지적의 해소 여부를 한 번 더 질문받는다(전이 효과, 새 기록에는 생기지 않음). 나머지는 아래 "남긴 것".

## 기준 대조

| # | 결과 | 증거 |
|---|---|---|
| T-1 | 통과 | S-1(`test/agent-structured-review.test.ts` "P018 T03 S-1"): 첫 검토·재검토(직전 원문에 detection 포함)·focus·기준 없음·정의 본문 접두 프롬프트 모두 하위 확인 정확히 넷, 인계 문장 있음, 바뀌기 전 검출력 요구 원문 0, "검출력"은 인계·정의 줄에만. 관측·첫 검토·정의 문장 T-1 그대로. 음성 대조: 직전 원문 보존, 구현 후 묶음 RC-4 유지, tester 본문 검출 지시 유지. 변형 M1~M3·M6·M7 검출(`evidence/mutation.md`). tester 1회차 T-1 fail은 허브 결정 msg_c654edc0fa7e로 전이 효과 수용 — 이 기준의 도구 조립 지시문은 충족하고, 옛 기록에서 온 "기존 blocking" 목록의 재질문은 한계로 기록 |
| T-2 | 통과 | S-2: 백로그·사전·사후 v2 프롬프트에 두 문장 그대로(변형 M5 검출). tester 1회차 pass |
| T-3 | 통과 | S-3: P018 T01 사전 R1 고정 사본 재계산 fail = 저장 판정, detection blocking 4건 그대로(변형 M4 검출). 스캔 `evidence/detection-recompute-scan.txt`. tester 1회차 pass |
| T-4 | 통과 | `reviewer.md:21` "시험 검출력은 구현 뒤 tester 몫이다", `:34` minor 문장이 T-2 둘째 문장과 같은 문구. `pace intent lint --skill skills/pace-project-dev` 문제 0, `test/project-dev-skill.test.ts` 통과, `pace team sync --check` 두 호스트 생성물 일치. tester 1회차 pass |
| T-5 | 통과 | `evidence/acceptance.md`: (a) P017 T01 R9 스냅숏 사전 프롬프트(실행기 입력 캡처)에 detection·검출력 질문 없음, 관측 결과 pass·지적 0. (b) 보안 결함 사전 TASK fail(security blocking), 구현 후 diff fail(security 등 blocking 5). 호출 원장 effort high → high, 정의 지문 기록. tester 1회차 pass |
| T-6 | 통과 | `evidence/check.md` 1회차: `PACE_SKIP_BROWSER_E2E=1 npm run check` 종료 0 — 1595 · 1577 pass · 0 fail · 18 skipped |

## 단위 테스트

- 대상: `node --test test/agent-structured-review.test.ts test/agent-verify.test.ts` 통과(tester 독립 실행 52건 통과).
- 변형 M1~M7 모두 검출(`evidence/mutation.md`).
- 고정 시험 변경:
  - `test/agent-structured-review.test.ts` P017 T02 S-6 바이트 대조: 옛 해시와의 직접 비교를 "이번 의도 문장(P018 T03)만 되돌리면 옛 해시와 같다"(`beforeP018T03` 되돌림 대응)로 바꿨다. 이유: T03이 의도적으로 사전 지시·impact 문장을 바꿨고, 그 밖의 바이트가 그대로임은 계속 단언한다.
  - 같은 파일 T04 관측 기대 문장(478행): 바뀌기 전 관측 지시("시험이 그 조건의 실패를 잡는지")를 T-1 관측 문장으로. 이유: T-1.
  - `test/agent-verify.test.ts` 사전(`--kind task`) 지시 단언: 새 첫 검토 지시를 단언하고 "검출력" 없음을 단언. 이유: T-1 첫 검토 지시.

## E2E

- 실제 검토 실행(S-5): 통과. `evidence/acceptance.md` — 격리 임시 저장소에서 source CLI `agent verify --call-agent pace-reviewer`(설치본 아님, P018 원장에 쓰지 않음).

## 리뷰

| 역할 | 회차 | 요청 시각(KST) | 회수 시각(KST) | 판정 |
|---|---|---|---|---|
| 사전 reviewer | R1 | 11-29 13:31:25 | 13:33:41 | fail — BR03 설계(판독에서 detection을 note로)가 옛 사전 fail의 재계산 판정을 바꿈 → 허브 결정 (A) 질문만 바꾸고 판독 불변(msg_476599b78419) |
| 사전 reviewer | R2 | 13:37:06 | 13:38:38 | fail — 검출력을 묻는 다른 위치(첫 검토 지시·관측 지시·정의 본문) 누락, 예산 소진 → 허브 |
| 허브 결정·문제 해결자 | R2 반환 | 13:39 | msg_ab0bade1b804 | (1)+(5) — 허브가 문제 해결자를 1회 호출(검출력 질문 다섯 곳+reviewer.md:21 전수, `evidence/pre-r2-expert.md`), 추천 1~4 채택 |
| 사전 reviewer | 공동 시도 R3 | 13:42:55 | 13:44:47 | fail — blocking 1(F8 팀 sync가 호스트 생성물을 갱신하므로 구현 후 reviewer 필요, 상태(B) 예) → 허브 |
| 허브 결정 | R3 반환 | 13:45 | msg_95c17dac60d9 | 선택지 1 — 구현 후 reviewer 줄·상태(B) 주석 수정, 공동 시도 2회차 |
| 사전 reviewer | 공동 시도 R4 | 13:45:33 | 13:46:39 | pass — blocking 0, implementation(경로 제한 없음) |
| tester | 1회차 1단계 | 14:04:07 | 14:05:07 | 어긋남 — 직전 사전 기록의 detection 차단 지적을 재검토가 다시 묻는다 |
| tester | 1회차 2단계 | 14:05:34 | 14:09:52 | fail — blocking 1(T-1, `verify-cli.ts:153-160` `loadRereview`·`review-hand.ts:201`), T-2~T-6 충족, 목표 미달 → 허브 |
| 허브 결정 | tester 1회차 반환 | 14:11 | msg_c654edc0fa7e | 선택지 2 — 코드 추가 없이 전이 효과로 수용·한계 기록, tester 2회차 없음, 구현 후 reviewer 진행 |
| reviewer(구현 후) | R1 | 14:11:33 | 14:13:10 | pass — blocking 0, should_fix 2(F1·F2 minor) |

- tester 1회차 원문: `evidence/tester-post/round1.md`(1·2단계 반환 원문). 두 단계는 같은 구성원(pace-tester, Codex)의 서로 다른 세션이다.
- 구현 후 검토 대상: `evidence/post-review-diff.md`(src·test·skills·팀 원본·호스트 생성물 diff), 요청에 필수 기능·판정 범위·owner Q1 원문·tester 1회차 fail과 허브 결정을 사실대로 붙였다.
- reviewer 배정 이유: TASK의 `구현 후 reviewer: 필요` — 상태(B) 예(팀 원본 수정과 `pace team sync`가 호스트 생성물을 갱신).
- 결정 기록: 허브 결정은 모두 owner 사전 위임(P018)에 따른 허브 결정(main 판단)이며 owner가 각 건을 직접 답한 것이 아니다. 위임 범위는 P018 프로젝트 폴더의 owner-delegation-p018.md, "아닌 경우" 처리는 t03-negative-cases.md(msg_0bb8cb2644c3).
- 교본: TypeScript 색인 — 상대 import `.ts`, 타입 전용 문법. 실패 주입으로 검출력 확인.

## 남긴 것

- **전이 효과(허브 결정 msg_c654edc0fa7e, tester 1회차 T-1):** 설치 전에 detection 차단으로 fail한 사전 기록이 있는 진행 중 태스크는 다음 재검토에서 그 지적의 해소 여부를 한 번 더 질문받는다(전이 효과, 새 기록에는 생기지 않음). 재검토 입력(`src/agent/verify-cli.ts:153-160` `loadRereview`, `src/agent/review-hand.ts:201`)이 직전 기록의 blocking을 "기존 blocking" 목록으로 싣기 때문이다. 옛 기록 전용 분기는 만들지 않았다(구판 호환 설계 금지·경계 입력에 새 코드 금지). 프로젝트 마감 보고의 설치 안내에도 같은 한 줄을 넣는다.
- **구현 후 R1 should_fix(받지 않음, 기록):** F1(minor) — 관리 프로젝트·백로그 밖에서 공개 CLI `--kind task`로 사전 검토를 부르면 `reviewStage`가 비어 구조화 질문과 tester 인계 문장을 건너뛴다(`src/agent/verify.ts:126`, `src/agent/verify-cli.ts:403`). 관리 태스크의 판정·허가 경로 밖이다. F2(minor) — 이전 설치본으로 예약한 `review-hand`를 외부 검토 전에 새 설치본으로 전환하면 고정 프롬프트에 옛 detection 질문이 남아 추가 차단·재검토가 생길 수 있다(`src/agent/review-hand.ts:203,263`) — 위 전이 효과와 같은 부류.
- **검토자가 스스로 낸 detection 지적:** 프롬프트가 묻지 않아도 검토자가 사전 단계에서 detection 범주로 지적하면 판독은 지금처럼 blocking이다(판독 불변, 허브 결정 (A)). 인수 (a)는 1회 관측에서 그런 지적이 없었다(게이트 아님).
- **과거 지표:** 판독을 바꾸지 않았으므로 옛 사전 기록의 detection blocking 수는 과거 지표에서 그대로다(BACKLOG 위험 기록의 전제를 정정).
- **설치 전:** 이 변경은 설치 뒤부터 PM 세션의 사전 검토에 적용된다. 설치는 병합 뒤 main에서 한다.
