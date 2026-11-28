# BL261125_04 사전 검토 기준 재정의

- 상태: 대기
- 작성: 2026-11-25
- 프로젝트 기준 경로: projects/

<!-- 개발 업무의 예시 형식. 형식·추적 정본: pace-project-dev의 references/document-shape.md. -->

## 목표

구현 전 TASK 사전 검토가 **"맞는 일을 맞는 기준으로 하려는가"**만 막고, 구현 세부는 구현 후 tester·reviewer에게 넘기게 한다. 사전 검토가 구현 세부 지적으로 수렴하지 못해 구현이 멈추는 일을 없앤다.

- **owner 원문(2026-11-25, fin-link)**: "T02의 사전검토 기준이 문제가 있는 것 같어. 사전 검토는 구현에서 고려할 것을 검토를 하는 것이 아니야" → 새 기준 제안 "승인".
- **owner 원문(2026-11-29)**: "backlogs/BL261125_04_사전_검토_기준_재정의 pace-troubleshooter가 검토하고, 문제 없으면 프로젝트 진행해줘." → 검토 결과 보고 뒤 두 질문에 "추천대로 해줘"([owner 결정](evidence/owner-decision-2026-11-29-pre-review-scope.md)).
- **결과**: 사전 검토의 blocking이 목적·기준·시험 연결·안전 기준·구조 위험에만 남는다. 성공은 회차 수가 아니라 **사전 검토의 구현 세부 blocking 0**으로 본다.
- **비용**: 시험 검출력 부족과 기제 수준의 결함 일부가 구현 뒤 tester·reviewer 단계에서 드러난다(owner 결정 1이 받은 위험). 데이터 손실·되돌릴 수 없는 영향은 예외로 사전에서 계속 막는다(owner 결정 2).
- **위험**: 사전에서 내려간 지적이 구현 후 단계에 닿지 않으면 아무도 보지 않는다. 판정 코드를 바꾸면 기존 검토 기록의 재계산이 어긋나 진행 중 태스크와 다른 저장소의 사전 검토 기록 생성이 막힌다.
- **상위 목적**: owner가 자리를 비워도 품질을 지키며 프로젝트가 끝까지 가고, 검토 반복에 시간과 토큰을 낭비하지 않는다([BL261128_01 목표](../BL261128_01_팀_정의를_검토·검사_실행과_판정에_연결/BACKLOG.md#목표)와 같은 축).

## 재료 — 처음 원인과 지금 위치

2026-11-25에 적은 원인 1~5를 main `a635632`에서 다시 대조했다. fin-link 근거(E1)는 **구조화 판정(2026-11-26 `78d9423`·`48a94a3`) 이전 근거**다. 당시 검토 원문에는 `pace-review` 블록과 필수 기준이 없었고, purpose에 기준을 넣는 그 경로로는 지금 main에서 pass가 나오지 않는다(E12).

| 처음 원인(2026-11-25) | 지금 | 근거 |
|---|---|---|
| 1. task 프롬프트의 "테스트가 결함 구현에서 실제로 실패하는지(검출력)" | 첫 검토 분기에만 남아 있다. 재검토에서 검출력을 묻게 만든 실제 자리는 구조화 질문의 `detection`과 기준 관측 문장이다 | E3·E8 |
| 2. "접근의 위험·누락"과 열린 질문 "빠진 것은?" | "빠진 것은?"은 단계가 없는 검토에만 나온다. 프로젝트 태스크는 구조화 질문을 받는다 | E4 |
| 3. `reviewer.md`의 "계획 단계의 경계 사례는 구현 후 검토와 테스트에서 잡는다"가 검토자 프롬프트에 없다 | **해소됨(`d4159d8`)** — 그 문장은 P013/T08에서 지워졌고 지금 저장소 어디에도 없다 | E5 |
| 4. 재검토의 "바뀐 줄이 만든 새 결함" | 그대로다. 기본 재검토·v2 규칙·기준 재관측·한정 확인 문구 네 자리에 있다 | E6 |
| 5. blocking 정의가 "적힌 증명 범위로 목적·기준을 증명할 수 없을 때"뿐 | 그대로다 | E7 |

## 근거 대조

main `a635632`(2026-11-29)에서 직접 확인했다. 상태는 확인·낡음(갱신값 병기)·미확인이다. 2026-11-29 [착수 전 검토](evidence/troubleshooter-review-2026-11-29.md)의 파일:줄은 모두 다시 열어 보았고, 검토 보고에 없던 자리는 "추가"로 표시했다.

| # | 사실 | 상태 | 확인 위치 |
|---|---|---|---|
| E1 | fin-link P032 T02 원장은 R1~R20 fail, 새 기준을 purpose에 넣은 R21~R23 fail, R24 pass(모두 24회)다. R21~R23의 blocking은 사업장 범위·위탁운영 선택 칸의 업무 결정과 "서로 다른 기준이 남았다"(옛 문장 미삭제)뿐이고 구현 세부 blocking은 0이다. 원장 행에 `structured_stage`가 없다. 2026-11-25 17:00 행의 "v26~v29", "v5~v25"는 TASK 판 번호이고 원장 회차로는 R21~R24, R1~R20이다 | 확인(번호 체계 갱신) | fin-link `projects/P032_…/tasks/T02_…/REVIEW-LOG.jsonl`, `review-records/R21~R24.json`(읽기 전용) |
| E2 | 구조화 판정은 2026-11-26에 들어왔다 | 확인 | `git log` `78d9423`(단계별 질문·구조화 판정), `48a94a3`(영향·필수 증거 상태) |
| E3 | 원인 1의 검출력 문장은 `verify.ts:54`가 아니라 `:104`에 있고, 사전 검토의 첫 검토 분기(`kind` task, 재검토 아님)에만 붙는다 | 낡음 → `:104` | `src/agent/verify.ts:100-105` |
| E4 | "빠진 것은?"은 `reviewStage`가 없을 때만 나온다. 프로젝트 태스크의 사전 검토는 `structured-review.ts`의 질문과 하위 확인을 받는다 | 낡음 → `:124` | `src/agent/verify.ts:123-126`, `src/agent/structured-review.ts:38-47` |
| E5 | 원인 3 문장은 `d4159d8`에서 `reviewer.md`에서 지워졌다. 지금 `skills/`·`src/`·`docs/`에 없다 | 확인(해소) | `git show d4159d8 -- skills/pace-project-dev/references/reviewer.md`, `grep -rn '계획 단계의 경계 사례'` 0건 |
| E6 | 재검토 "새 결함" 문구: 기본 재검토 판정 범위, v2 증명 범위 규칙의 재검토 적용, 기준 재관측, 한정 확인 focus | 낡음 → 네 자리 | `src/agent/verify.ts:97`·`:132-134`, `src/agent/structured-review.ts:160`, `src/agent/verify-cli.ts:385-389` |
| E7 | blocking 정의는 v2 TASK 규칙의 "적힌 증명 범위로 목적·기준을 증명할 수 없을 때"이고, 안전 목록(보안·데이터·되돌리기 어려운 행동)은 다음 줄에 있다 | 확인 | `src/agent/verify.ts:129`·`:130` |
| E8 | 검출력을 묻는 구조화 자리: 사전 질문, `detection` 하위 확인, 사전 기준 관측("시험이 그 조건의 실패를 잡는지"), 공통 impact 지시("검출력 없는 필수 시험은 … 기준의 영향") | 확인 | `src/agent/structured-review.ts:39`·`:43`·`:78`·`:148` |
| E9 | pass는 유효 blocking 0, 모든 필수 기준이 `present`(사전), 증거 문제 없음이 함께 필요하다 | 확인 | `src/agent/structured-review.ts:291-292`·`:320-322` |
| E10 | `implementation`·`design`·`other`는 질문 밖이라 항상 note다. `handoff: "implementation_review"`는 사전 `implementation`에만 붙고 이를 읽는 코드가 없다 | 확인 | `src/agent/structured-review.ts:73`·`:204-208`, `grep -rn handoff src/` |
| E11 | P019 T01 사전 검토 R1~R6: 지적 46건(12·8·10·7·5·4), 도구 인정 blocking 34건(6·7·10·5·3·3). 그중 `detection` 19건(3·3·4·3·3·3), `scope` 13건, `observable` 2건이다. 질문 밖 `design` note가 9건이다. 매 회차 필수 기준 1~4개가 `absent`다 | 확인 | P019 worktree `…/T01_대시보드_데이터_생성/review-records/R1~R6.json`을 현재 `assessStructuredReview`로 다시 계산(2026-11-29 07:45) |
| E12 | R1~R6 변형 재계산: `detection` blocking을 should_fix로 내리면 R5·R6은 unknown(기준 absent가 남음), 기준을 모두 present로 하면 R5·R6은 pass(허가 블록 요건 제외), R1~R4는 scope blocking이 남아 fail, `detection` 키를 판독에서 지우면 6건 모두 판독 불가 | 확인 | [evidence/replay-p019-t01.ts](evidence/replay-p019-t01.ts) 2026-11-29 재실행 |
| E13 | 같은 안전 부류가 category로 갈린다: R2 F5·R3 F5는 `scope`+`data_loss`라 blocking, R1 F4·R4 F3·R5 F3·R6 F3은 `design`+`data_loss`라 note다 | 확인 | E11과 같은 재계산 |
| E14 | 저장된 원문을 현재 규칙으로 다시 계산하는 자리. 판정이 원장과 다르면 `verify-cli.ts:156`과 `review-pre.ts:55`가 거부한다 | 확인(검토 보고 목록에 `verify-cli.ts:108`·`:200`·`:445`, `review-hand.ts:266` 추가) | `src/agent/verify-cli.ts:108`·`:153-156`·`:200`·`:445`, `src/agent/review-pre.ts:54-55`, `src/project/pre-review.ts:233-234`·`:280-281`, `src/project/review-metrics.ts:202`, `src/agent/review-followup.ts:256`·`:333`·`:520`·`:554`, `src/agent/review-hand.ts:266` |
| E15 | main의 구조화 검토 기록은 pre 28건(fail 19·pass 9), post 묶음 4건, 그 밖 post 17건, backlog 28건이다. 지금 코드로 다시 계산한 판정은 모두 원장과 같다(불일치 0). P019 pre 6건도 같다 | 확인(추가) | `projects/**`·`backlogs/**`·P019의 `review-records/R*.json` 전체 재계산 |
| E16 | `detection` blocking만으로 fail인 pre 기록이 main에 12건(P017 T01·T02·T03, P014 T01·T02), P019에 2건(R5·R6)이다. 판독에서 `detection`을 내리면 이 기록들의 판정이 fail에서 바뀐다. pre 기록 가운데 질문 밖 category에 `data_loss`·`security` 영향을 단 blocking 원문은 P019 R1·R4·R5·R6에만 있고 모두 fail 기록이다(post·backlog 기록은 이 집계를 하지 않았다) | 확인(추가) | E15와 같은 재계산(pre 기록의 지적별 category·impact 집계) |
| E29 | 재계산 결과의 쓰임: 판정이 다르면 기준점 재검토(`verify-cli.ts:156`)와 사전 기록 생성(`review-pre.ts:55`)은 거부하고, 검토 측정(`review-metrics.ts:202-203`)은 그 기록을 측정에서 뺀다(거부 아님). 유효 blocking 목록은 수정 확인 대상 지적(`review-followup.ts:333`)과 반복 실패 이력(`:520`)에 쓰인다 | 확인(추가) | `src/agent/verify-cli.ts:153-156`, `src/agent/review-pre.ts:54-55`, `src/project/review-metrics.ts:202-203`, `src/agent/review-followup.ts:326-340`·`:515-521` |
| E30 | 구조화 사전 검토는 대상 경로가 `…/projects/P###_…/tasks/T##_…/TASK.md`일 때만 열린다. 그 밖의 경로는 단계 없는 옛 질문으로 검토된다 | 확인(추가) | `src/agent/review-budget.ts:32-46`·`:49-69` |
| E17 | 구현 후 묶음 규칙은 기록의 필수 항목이 `POST_BUNDLE_ITEMS`와 개수·순서까지 같을 때만 적용된다. 13번째 항목을 더하면 기존 묶음 기록 4건이 묶음 판독에서 빠져 판정이 바뀐다 | 확인(코드 판독, 실행은 미확인) | `src/agent/structured-review.ts:8-26`·`:69-71`·`:279` |
| E18 | 구판 호환 장치(별도 경로·표지·이중 판독)를 만들지 않는다. 이미 커밋된 기록은 한 번 이전하거나 판독만 허용한다 | 확인(추가, 2026-11-29 `193313a`) | `AGENTS.md:14` |
| E19 | 이미 반영된 것: "접근은 핵심 한두 줄"(TASK 템플릿 주석은 "바꿀 파일·인터페이스를 몇 줄로"), 구현 방식 의견은 질문 밖 note, should_fix는 pass 전 계약 문장에 반영하지 않음과 같은 절이 두 번 연속 blocking이면 덧붙이기 전에 줄이거나 지우는 안, "TASK에 적히지 않은 위험을 예측해 '예'로 만들지 않는다" | 확인 | `skills/pace-project-dev/references/task-steps.md:5`, `templates/project/TASK.md:53`, `references/reviewer.md:21`, `references/decision-rights.md:25`, `src/agent/verify.ts:71` |
| E20 | 검출력을 사전 검토 몫으로 적은 문서: "시험이 실패를 검출하는 조건"(사전 절), 팀 원본 "테스트의 검출력"(생성물 `.claude/agents/pace-reviewer.md`·`.codex/agents/pace-reviewer.toml`) | 확인 | `references/reviewer.md:21`, `.pace/team/agents/pace-reviewer.md:18` |
| E21 | 내려간 지적을 받는 곳: tester의 기준 충족성·검출력, 흐름 RC-1~4, 사전 reviewer 사실 질문(삭제·영속 쓰기가 있으면 `필요`) | 확인 | `references/tester.md:20-21`, `src/agent/structured-review.ts:17-20`, `src/agent/verify.ts:54-73`(`:58`·`:59`·`:71`) |
| E22 | 구멍: 구현 후 12항목에 "소유하지 않은 기존 파일의 삭제·덮어쓰기"를 직접 묻는 항목이 없다(가까운 것은 RB-2 소급 변경, RC-3 부분 실패 잔여물). 구현 후 reviewer는 TASK와 diff만 받고, 사전 기록에서는 허가 범위 안 TASK 수정만 넘어간다 | 확인 | `src/agent/structured-review.ts:14`·`:19`, `src/agent/verify.ts:83-91`, `src/agent/verify-cli.ts:400-404`, `src/project/pre-review.ts:159-165` |
| E23 | 회차 한도는 단계마다 2다. fin-link도 새 기준에서 3회 fail 뒤 pass였다 | 확인 | `src/agent/review-budget.ts:9`, E1 |
| E24 | 지금 문구를 고정한 시험 | 확인(검토 보고 목록에 `:710-711` 추가) | `test/agent-verify.test.ts:112`, `test/agent-structured-review.test.ts:19`·`:478`·`:710-711`, `test/helpers.ts:192-201`(`[3]`=`verify.ts:97`, `[5]`=`structured-review.ts:160`), `test/project-dev-skill.test.ts:128` |
| E25 | 민감 경로: `src/agent/structured-review.ts`·`verify.ts`·`verify-cli.ts`는 민감 경로 표와 적용 범위 밖이다. `src/project/pre-review.ts`는 `src/project/**`라 민감 경로다 | 확인 | `docs/SECURITY.md:12-25`, `docs/README.md:109` |
| E26 | 설치본은 main 병합 뒤 `bash scripts/install.sh`로만 바뀐다. `docs/README.md` 변경 기록 줄은 릴리즈 커밋에서 쓴다 | 확인 | `AGENTS.md`(명령·꼭 지킬 것), `docs/RELEASE.md:5`·`:22-33` |
| E27 | P019 T01은 `upper_recheck`이고 공동 시도 2회를 썼으며 증거 공백은 T-1·T-3·T-5다. 계약 지문 변경과 에스컬레이션 진행은 보지 않았다 | 확인(일부 미확인) | P019 worktree `…/T01_…/REVIEW-ESCALATION-pre.json`(`action`·`joint_attempts`·`evidence_action`) |
| E28 | P018은 PROJECT.md 상태가 진행(2026-11-28 23:02 착수 기록)이고 T01~T03은 대기다. 로컬 worktree·`project/P018` 브랜치와 origin 브랜치가 없어 실제 진행 위치는 모른다. main의 `structured-review.ts`에는 BL261128_01 BR03 변경이 없다 | 확인(진행 위치 미확인) | `projects/P018_…/PROJECT.md:3`·결정 메모, `git worktree list`, `git ls-remote origin`, `src/agent/structured-review.ts:43`·`:148` |

## 확정된 결정

정의는 이 절 한 곳에 둔다. BR은 번호(D-n)로 참조한다.

| # | 결정 | 근거·결정 주체 |
|---|---|---|
| D1 | 사전 검토의 blocking 사유는 다섯 기준뿐이다. ① 목표가 프로젝트 목적·합의 결정과 맞는가(빠진 범위·넘친 범위) ② 기준(T-n)이 참/거짓으로 판정 가능한가 ③ 기준마다 시험이 하나 이상 연결돼 있는가(계층이 적절한가) ④ 필수 안전의 **기준**이 빠지지 않았는가 — 안전은 보안·개인정보·권한·데이터 범위·확정 데이터·**데이터 손실·되돌리기 어려운 행동**이다 ⑤ 목적·기준·안전을 지킬 수 없게 하는 구조인가 | ①~④는 2026-11-25 owner 승인 문구, ④의 목록 일반화와 ⑤의 한정은 허브 반영(착수 전 검토 B4). ⑤의 원래 문구 "설계상 큰 구조 위험이나 더 나은 구조가 있는가"는 열린 질문이라 원인 2와 같은 꼴이다. P017이 넣은 구현 후 reviewer 판단·기준 넓힘 확인은 유지한다(E21) |
| D2 | blocking이 아닌 것(should_fix·note, 구현 후 검토·테스트가 코드로 확인): 정규식·형식·경계값, 판정 순서·오류 코드·잠금 순서 같은 구현 방식, "결함 구현도 통과할 수 있다"류 검출력 보강, 화면 규칙의 서버 재현 세부 | 2026-11-25 owner 승인 문구 |
| D3 | 사전 단계의 기준 상태 `present`는 "참/거짓으로 판정할 수 있는 기준이고 시험이 하나 이상 연결돼 있다"를 뜻한다. 시험의 검출력이 충분한지는 구현 후 tester가 실제 코드로 확인한다. 검출력 부족을 이유로 `absent`를 내지 않는다 | owner 결정 1(2026-11-29, A-3) |
| D4 | 안전 경계 규칙: 안전 **기준**이 빠졌으면 ④로 blocking이다. 안전 기준이 이미 있는 뒤의 기제 논박은 구현 후로 넘긴다. 단, 영향이 `data_loss`·`irreversible`이고 TASK에 적힌 경로로 재현되는 지적은 사전에서 blocking이다. 같은 안전 부류는 category 선택(`scope`·`design` 등)으로 blocking과 note로 갈리지 않는다(E13). 보안 영향의 기제 논박은 [미결 Q2](#미결) | owner 결정 2(2026-11-29, A-3), 착수 전 검토 B4 |
| D5 | 재검토와 한정 확인(수정 확인·상위 검토 한정 재검증)은 직전 blocking 해소 여부만 본다. 바뀐 줄의 새 지적은 명백한 목적·안전 위반(D1①·④, D4 예외, Q2 결과에 따라 보안)일 때만 blocking이다. 구현 후 묶음 점검의 "매번 12항목 전체"는 바꾸지 않는다 | 2026-11-25 owner 승인 문구("명백한 목적·안전 위반일 때만"), E6 |
| D6 | 다섯 기준의 자리: ①은 `scope`·impact `goal`, ②·③은 `observable`·impact `criterion`, ④·⑤는 **질문 안 category**에 둔다. 질문 밖 `design`은 항상 note라 쓸 수 없다(E10). 키는 추가만 하고 기존 키(`scope`·`observable`·`detection`·`reviewer`·`breadth`)는 판독에서 지우지 않는다(E12). ④·⑤의 키 이름과 `detection`을 프롬프트 목록에서 뺄지는 [BR01](BR01_사전_검토_질문과_기준_상태_재정의.md) 설계에서 정한다 | 착수 전 검토 B2 |
| D7 | 기존 구조화 검토 기록을 새 코드로 다시 계산한 판정은 원장 판정과 같아야 한다. 대상은 이 저장소의 구조화 검토 기록 전체(pre·post·backlog, E15)와 P019 T01 R1~R6 사본이다. 판정 강등을 판독 코드에 넣으면 E16의 14건이 바뀐다. 판정은 같아도 유효 blocking 목록이 바뀌면 진행 중 단위의 수정 확인 대상과 이력이 바뀐다(E29). 그래서 목록을 바꾸는 판독 변경은 바뀌는 기록과 영향을 적고 허브가 수용할 때만 넣는다(BR01 설계 1). 방식은 BR 설계에서 정하되 `AGENTS.md:14`의 구판 호환 장치 금지(E18)를 따른다 | 착수 전 검토 B3 |
| D8 | 사전에서 blocking이 아닌 것으로 넘긴 지적(D2, D4의 기제 논박)은 구현 후 tester·reviewer 입력에 닿는다. 경로는 [BR02](BR02_문서·템플릿·역할_정렬과_인계_경로.md) 설계에서 정한다 | 착수 전 검토 B5 |
| D9 | 구현 후 reviewer 점검이 "소유하지 않은 기존 파일의 삭제·덮어쓰기"를 묻는다. 기존 항목 문구를 넓힐지, 항목을 더할지는 BR02 설계에서 정한다(E17) | owner 결정 2(2026-11-29) |
| D10 | 성공 지표는 회차 수가 아니라 사전 검토의 구현 세부 blocking 0이다. 회차 한도(2)와 상위 검토 경로는 바꾸지 않는다 | 착수 전 검토 should_fix, E23 |
| D11 | 이미 반영된 항목(접근을 짧게, 덧붙이기 대신 절 다시 쓰기, should_fix 비반영)은 새로 쓰지 않고 확인만 한다(E19) | 착수 전 검토 should_fix |
| D12 | 화면 산출물은 없다. 도구 프롬프트·판정과 문서 변경이라 화면 ID·Canvas가 필요 없다 | 허브 판단(backlog-format 화면 산출물 규칙) |

## 범위

| 바꿀 곳 | 내용 | BR |
|---|---|---|
| `src/agent/structured-review.ts` 사전 질문·하위 확인·기준 관측·impact 지시·재검토 문장(`:39`·`:41-45`·`:78`·`:148`·`:160`), 필요하면 판독(`:177-221`) | D1·D3·D4·D5·D6, D7 안에서만 | BR01 |
| `src/agent/verify.ts` 첫 검토 분기·재검토 판정 범위·v2 blocking 정의·안전 목록·재검토 적용(`:97`·`:104`·`:129-130`·`:134`) | D1·D4·D5 | BR01 |
| `src/agent/verify-cli.ts` 한정 확인 focus 문구(`:385-389`, 사전만) | D5 | BR01 |
| 시험: 고정 문구(E24) 갱신, 새 단위 시험, P019 R1~R6 재판독 fixture(사본·해시), 기존 기록 재계산 | D7 | BR01 |
| `skills/pace-project-dev/references/reviewer.md` 구현 전 TASK 검토 절·관점·반복 실패의 재검토 범위, `task-steps.md` 2·4단계, `tester.md` 넘길 것 | D1~D5·D8 정렬 | BR02 |
| `templates/project/TASK.md` 접근 주석, `decision-rights.md:25` | D11 확인만 | BR02 |
| `.pace/team/agents/pace-reviewer.md:18`과 `pace team sync`(호스트 생성물) | 검출력 문구를 구현 후 tester 몫으로 정렬 | BR02 |
| `src/agent/structured-review.ts` 구현 후 묶음 항목(`:8-21`), 사전 → 구현 후 인계 경로 | D8·D9 | BR02 |
| 병합 뒤 허브 절차(태스크 완료 기준 아님): main에서 `bash scripts/install.sh` 재설치, 릴리즈 때 `docs/README.md` 변경 기록 줄(`docs/RELEASE.md` 절차) | E26 | 허브 |

### 범위 밖·후속

- 구현 후 tester·reviewer 판정 기준 자체는 D9 말고 그대로 둔다.
- 백로그 단계 질문과 모든 단계 공통 minor 정의는 [BL261128_01 BR03](../BL261128_01_팀_정의를_검토·검사_실행과_판정에_연결/BR03_위험_크기에_맞춘_검토_판정.md) 범위다. 사전 단계 겹침은 [미결 Q1](#미결)로 정한다.
- 판정 코드로 강제하는 규칙 판 구분은 BR01 인수 실행에서 구현 세부 blocking이 다시 나오면 후속으로 다룬다(E18 제약 때문에 허브 결정 필요).
- 병합·재설치 뒤 실제 태스크 1~2개 운영 관측(회차·지적 부류)은 허브 후속 todo로 둔다. 설치 전에는 관측할 수 없어 태스크 완료 기준에 넣지 않는다.
- fin-link 저장소는 읽기만 한다.

## 미결

| # | 질문 | 결정 주체 | 선택지·추천 |
|---|---|---|---|
| Q1 | BL261128_01 BR03(P018 T03)과의 순서·중복. 두 BR이 같은 줄(`structured-review.ts:43`·`:148`, `reviewer.md` 사전 절, 같은 시험)을 고친다. 사전 검토가 검출력을 묻지 않는다는 결정은 owner Q1(2026-11-28)로 이미 있다. BR03 (가)의 "detection을 판독에서 note로"는 D7과 충돌한다. E16의 14건의 판정이 fail에서 바뀐다. 진행 중인 P019 T01은 R6 기준점 재검토와 사전 기록 생성이 거부된다(E29). 완료 프로젝트 12건은 거부되지 않고 검토 측정에서 빠진다. BL261128_01의 위험 문장 "판정이 완화되는 쪽이라 finish를 막지는 않는다"는 완료 프로젝트에는 맞지만, 진행 중 단위의 거부는 다루지 않는다 | 허브(BL261128_01 완료 기준을 바꾸면 A-1 판정) | (1) **추천**: 이 백로그 BR01이 사전 단계 검출력 처리까지 맡고, BR03은 모든 단계 impact 문구만 남긴다. 이유: P019 T01 재개가 이 백로그에 걸려 있고, P018 T03은 대기이며, 같은 줄을 두 번 고치지 않는다. (2) P018 T03을 먼저 병합하고 이 백로그를 그 위에서 시작한다. 이 경우 BR03 설계에 재계산 불변을 넣도록 P018 PM에 전달해야 한다. (3) 동시 진행 — 같은 줄 충돌이라 비추천 |
| Q2 | 보안 영향의 기제 논박을 사전에서 막는가. owner 결정 2는 데이터 손실·되돌릴 수 없는 영향만 말한다. owner Q1(2026-11-28)은 "보안·데이터 손실·되돌릴 수 없는 변경은 지금처럼 막는다"이다. P019 표본에는 R1 F5·R2 F6·R3 F9가 보안 기제 지적이다 | 허브(A-3에 해당하면 owner) | (1) **추천**: 보안도 D4 예외와 같은 조건(TASK에 적힌 경로로 재현)이면 사전 blocking. owner Q1과 맞고 보안 결함은 되돌리기 어렵다. (2) owner 결정 2 문구대로 데이터 손실·되돌릴 수 없음만. 보안 기제 논박은 구현 후 RA-1~4가 받는다 |
| Q3 | P019 T01(upper_recheck slot 2)에 새 기준을 적용하는 절차 | 허브 확인 | 병합·재설치 뒤 재개가 기본이다. T01 에스컬레이션 상태를 허브가 확인해 정한다(E27) |

## 가정

- P019 R1~R6은 미병합 worktree 기록이라 fixture로는 사본을 쓰고 원본 해시를 함께 적는다. 원본은 읽기만 한다.
- 새 문구로 검토자가 실제로 `present`를 주는지는 아직 실행하지 않았다. BR01 인수 실행에서 관측한다.
- E11의 경계 부류 20건(scope 11·design 9) 분류는 착수 전 검토자 한 사람의 읽기다.
- 다른 저장소(fin-link 등)의 구조화 검토 기록은 재계산하지 않았다. D7의 대상은 이 저장소와 P019다.

## 백로그 간 점검

| 대상 | 관계 | 근거 | 조치 |
|---|---|---|---|
| BL261128_01 / P018 BR03 | 같은 파일·같은 줄, 결정 중복, 판독 강등이 D7과 충돌 | E16·E28, BR03 범위 (가)·(나). BR03의 행 번호(`:18-22`·`:104-105`·`:161`)는 P017 병합 전 기준이라 지금은 `:41-45`·`:148`·`:211`이다 | 미결 Q1. 이 백로그는 BL261128_01을 고치지 않는다 |
| BL261128_01 / P018 BR02 | 같은 파일(`verify*.ts`, `reviewer.md`·`tester.md`·`task-steps.md`), 다른 줄(구성원 정의·effort) | P018 PROJECT.md 바꿀 정본 목록 | 나중에 병합하는 쪽이 인용 행을 다시 대조한다 |
| BL261127_02 / P019 | T01이 표본이자 새 기준 적용 대상. P019는 `src/agent`를 바꾸지 않는다(`main...project/P019` diff 없음) | E11·E27 | 미결 Q3. R1~R6은 사본으로만 쓴다 |
| BL261127_01 / P017(완료, 원격 병합) | 구현 후 12항목·사전 reviewer·breadth 확인·`POST_REMOVED_SENTENCES`를 넣었다 | `src/agent/structured-review.ts:8-26`·`:44-45`, `test/helpers.ts:192-201` | 유지한다. D9는 E17의 호환 제약을 따르고 고정 시험을 함께 고친다 |
| BL261124_04 / P013(완료) | 구조화 판정·예산의 출처 | E2 | 완료 백로그는 고치지 않는다 |
| BL261128_02, BL261125_03 | 마감·병합 하네스, 검사 범위 — 같은 파일 없음 | 각 BACKLOG 바꿀 곳(`harness.ts`, 검사 선언) | 순서 제약 없음 |

## BR 분량 비교

| BR | 코드·문서 경로 | 민감 경로 | 완료 기준 | 새 도구·시험 | 판단 |
|---|---|---|---|---|---|
| BR01 | `src/agent` 3개 + 시험 3~4개 + fixture | 0(`src/project/**`를 고치지 않는 조건) | 7 | 재판독 fixture, 기존 기록 재계산, 인수 실행 1회 | 한 태스크 분량 |
| BR02 | 문서 4~5개 + 팀 원본 1개(생성물 2개) + `structured-review.ts` 묶음 항목·인계 경로 코드 | 0(같은 조건) | 6 | 인계 경로 시험, 고정 문구 시험, 운영 대조 1회 | 한 태스크 분량. 다만 BR01과 같은 파일이라 BR01 뒤에 둔다 |

대안(허브 선택): D9의 묶음 항목 코드를 BR01로 옮기면 BR02는 문서·인계 경로만 남고 같은 파일 순서 제약이 줄어든다. 기본은 위임대로 BR02에 둔다. 어느 BR이든 `src/project/pre-review.ts`를 고쳐야 하면 민감 경로라 멈추고 분할을 요청한다.

## 진행 현황

| 브리프 | 상태 | 선행 | 프로젝트 | 비고 |
|---|---|---|---|---|
| [BR01 사전 검토 질문과 기준 상태 재정의](BR01_사전_검토_질문과_기준_상태_재정의.md) | 대기 | 미결 Q1·Q2 | — | 코드(`src/agent`, 민감 경로 아님) |
| [BR02 문서·템플릿·역할 정렬과 인계 경로](BR02_문서·템플릿·역할_정렬과_인계_경로.md) | 대기 | BR01 | — | 문서·팀 원본 + 묶음 항목·인계 코드 |

## 결정·기록

<!-- 작성일시는 로컬 시각 YYYY-MM-DD HH:mm(프로젝트 결정·진행 메모와 같은 형식), 아래에 한 줄씩 덧붙인다. 끝난 백로그에는 브리프를 덧붙이지 않는다. 새 묶음은 새 백로그로 만든다. -->

| 작성일시 | 내용 |
|---|---|
| 2026-11-25 14:00 | (사용자, fin-link) "T02의 사전검토 기준이 문제가 있는 것 같어. 사전 검토는 구현에서 고려할 것을 검토를 하는 것이 아니야" → 새 기준 제안 "승인" |
| 2026-11-25 17:00 | 근거(fin-link P032 T02): 새 기준을 purpose에 넣은 뒤 v26~v29 4회 — 지적은 업무 결정 2건(요청 가능 사업장 → 위탁운영여부, 공통 선택 칸 포함 여부)과 작성자의 옛 문장 미삭제 2건뿐, 구현 세부 blocking 0. v29 pass. 기존 기준 v5~v25는 21회 연속 fail(세부 · 자기 모순). 남은 약점: 작성자가 지적 반영 때 옛 문장을 지우지 않아 자기 모순 → 재검토 fail이 2회 — TASK를 덧대지 말고 해당 절을 다시 쓰라는 안내 필요 |
| 2026-11-29 07:58 | (기록, 2026-11-29 00:36의 일) 번호 이관: BL261125_02 → BL261125_04. 같은 접두(BL261125_01·02)를 쓰는 완료 백로그가 있어 앞부분 지정이 모호했다. 다른 백로그의 참조는 `babfd00`에서 고쳤다. 내용 변경 없음 |
| 2026-11-29 07:58 | (기록) **owner 결정(A-3, 2026-11-29)**, 지시 원문 "backlogs/BL261125_04_사전_검토_기준_재정의 pace-troubleshooter가 검토하고, 문제 없으면 프로젝트 진행해줘." → 두 질문에 "추천대로 해줘". 질문 1: 기준 `present`의 뜻을 낮춘다(D3). 질문 2: 데이터 손실·되돌릴 수 없는 영향이고 TASK에 적힌 경로로 재현되는 지적은 사전에서 막고, 구현 후 검토 항목에 "소유하지 않은 기존 파일의 삭제·덮어쓰기"를 더한다(D4·D9). 원문: [evidence/owner-decision-2026-11-29-pre-review-scope.md](evidence/owner-decision-2026-11-29-pre-review-scope.md) |
| 2026-11-29 07:58 | (기록) 2026-11-29 착수 전 문제 해결자 검토 판정 "수정 뒤 착수"(blocking B1~B5, should_fix 5건): [evidence/troubleshooter-review-2026-11-29.md](evidence/troubleshooter-review-2026-11-29.md) |
| 2026-11-29 07:58 | 기획자 최신화(독립 검토 전). 원인 1~5를 목표에서 재료 절로 옮기고 원인 3을 해소됨(`d4159d8`)으로 정정했다. fin-link 근거가 구조화 판정 이전 것임을 밝혔다. 2026-11-25의 "착수 조건·검증"(fin-link v5~v24 표본 대조)은 구조화 기록인 P019 R1~R6 재판독으로 바꿨다. fin-link 기록은 구조화 블록이 없어 회귀 fixture로 쓸 수 없기 때문이다. 근거 E1~E30을 main `a635632`에서 대조했다. B1~B5를 범위·D1~D9에 반영하고 BR01·BR02를 만들었다. 검토 보고와 다르게 둔 곳: 기존 기록 호환의 "규칙 판 구분"은 `AGENTS.md:14`에 걸려 허브 결정이 필요하다(D7). 12항목 보강은 13번째 항목이면 기존 묶음 기록 판정이 바뀐다(D9·E17). 재설치·변경 기록 줄·설치 뒤 운영 관측은 병합 전에 관측할 수 없어 태스크 완료 기준에서 빼고 허브 절차·후속으로 옮겼다. 새로 찾은 것: P018 BR03과의 같은 줄 변경·판독 충돌(Q1), 보안 기제 지적의 단계(Q2) |
| 2026-11-29 09:25 | **착수 보류와 표본 위치 변경**(허브 기록). ① 미결 Q1: BL261128_01 BR03(P018 T03)은 다른 맥북에서 진행 중이라 같은 줄을 여기서 먼저 고치지 않는다 — owner "이 세션에서 할 수 있는 것만"(2026-11-29). P018 병합 뒤 겹치지 않는 남은 범위(present 재정의 D3, 재검토 규칙 D5, 경계 규칙 D4, 인계 경로 D8, 묶음 보강 D9, 재계산 불변 D7)로 다시 본다. BR03의 '판독에서 detection을 note로'는 기존 기록 14건의 재계산 판정을 바꾼다(E16) — P018 쪽이 확인할 것. ② P019는 owner 지시로 제거됐다. 표본 R1~R6과 진단 원문은 `backlogs/BL261127_02_프로젝트_대시보드와_E2E_시나리오_뷰어/evidence/p019-t01/`에 있다(본문의 `pace.wt/P019` 경로는 그 위치로 읽는다). 미결 Q3(P019 T01 적용 절차)은 대상이 없어졌다. ③ 독립 검토는 아직 받지 않았다 — 착수 전에 받는다 |
