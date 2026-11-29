# T03 위험 크기에 맞춘 검토 판정

- 프로젝트: [P018](../../PROJECT.md) · 백로그: [BL261128_01_팀_정의를_검토·검사_실행과_판정에_연결](../../../../backlogs/BL261128_01_팀_정의를_검토·검사_실행과_판정에_연결/BACKLOG.md)
- 상태: 완료
- 사전 검토: v1
- TASK 형식: v2

<!--
개발 업무의 예시 형식. 형식·추적 정본: pace-project-dev의 references/document-shape.md.
① 분석 → 목적·재료, ② 설계 → 기준·테스트·접근. 범위는 PROJECT·백로그 절을 링크하고 다시 쓰지 않는다.
착수 뒤에는 기준을 바꿀 때만 고친다(PROJECT.md 결정 메모에 이유). 작고 분명한 태스크는 각 절을 한두 줄로.
-->

## 목적

검토 판정이 위험의 크기를 따르게 해 검토 반복이 끝나게 한다. 계약 정본은 [BR03](../../../../backlogs/BL261128_01_팀_정의를_검토·검사_실행과_판정에_연결/BR03_위험_크기에_맞춘_검토_판정.md)의 범위·완료 기준이고(P-4), 막지 않을 범위는 owner 결정 Q1(BACKLOG 결정·기록 2026-11-28 17:20)이다. 기준은 허브 지시 msg_82f06a126335(owner 원문: 요구사항은 "항상 ~이다"로 정의)에 따라 긍정문으로만 쓰고, BR03의 "아닌 경우" 문장은 [목록](../../evidence/t03-negative-cases.md)의 허브 결정(msg_0bb8cb2644c3)대로 처리했다. 사전 R1 뒤 허브 결정(msg_476599b78419)으로 판독(분류기)은 바꾸지 않고 질문만 바꾼다 — 판독을 바꾸면 옛 사전 fail의 재계산 판정이 달라진다(`evidence/detection-recompute-scan.txt`). 사전 R2 뒤 허브 결정(msg_ab0bade1b804)과 허브가 부른 문제 해결자 반환(`evidence/pre-r2-expert.md`, 추천 채택)으로 도구가 조립하는 사전 지시문과 역할 접두부에서 검출력을 요구하는 다섯 곳을 모두 바꾸고, tester 인계 문장은 첫 검토·기준 유무 분기 밖에 둔다.

**필수 기능**: PM이 TASK 사전 검토를 맡기면 검토자는 계획이 목적을 증명하는지만 묻는다(시험 검출력은 구현 뒤 tester가 실행으로 본다). 모든 단계의 검토자는 안전 쪽 과잉 거부와 실제 사용 경로에서 닿지 않는 입력에만 기대는 지적을 minor로 낸다. 보안·데이터 손실·되돌릴 수 없는 결함은 항상 막는다. 옛 검토 기록은 항상 저장된 판정 그대로 다시 계산된다.

## 재료

- `src/agent/structured-review.ts`(P017 병합 뒤 행): 사전 checks `scope`·`observable`·`detection`·`reviewer`·`breadth`(:41-45) — 프롬프트(`reviewQuestionPrompt` :123)와 판독(`findingInput` :181)이 같은 목록을 쓴다. impact 지시(:147-148 — "합의한 동작의 회귀와 검출력 없는 필수 시험은 해당 목적 또는 기준의 영향으로 판단한다."), `minor → should_fix`(:211), 근거 없는 안전 지적 `unverified`(:218).
- `src/agent/verify.ts:107` 첫 사전 검토 지시 — "목적·범위·기준이 관찰 가능한지, 테스트가 결함 구현에서 실제로 실패하는지(검출력), 접근의 위험·누락을 본다."
- `src/agent/structured-review.ts:78` 사전 관측 지시(첫 검토·재검토 공통) — "TASK에서 기준의 판정 조건과 시험이 그 조건의 실패를 잡는지 확인한다."
- `.pace/team/agents/pace-reviewer.md:18` 맡는 일 — "…회귀·보안 위험과 테스트의 검출력을 확인한다." T02 뒤 `--call-agent pace-reviewer`가 이 본문을 프롬프트 앞에 싣는다. 호스트 생성물 `.claude/agents/pace-reviewer.md`·`.codex/agents/pace-reviewer.toml`은 `pace team sync`가 만든다.
- 옛 원문 재계산(E16): `src/agent/review-pre.ts:54-55`(재계산 판정이 다르면 거부), `src/project/pre-review.ts:200`, `src/project/review-metrics.ts:202`. 스캔: detection만 blocking인 옛 사전 fail이 P018 T01 R1~R3, P017 T01·T02·T03에 있다(`evidence/detection-recompute-scan.txt`).
- `skills/pace-project-dev/references/reviewer.md:21` 사전 검토 절("시험이 실패를 검출하는 조건을 대조한다"), :34 등급 설명.
- 인수 입력: `projects/P017_261128_구현_후_검증_tester·reviewer_역할_분리/tasks/T01_TASK_묶음_지정과_사전_판정/`의 TASK 고정 사본(detection blocking이 있던 사전 기록의 대상).
- 시험: `test/agent-structured-review.test.ts`.

## 증명 범위

- 판정 주체: 자동 테스트(`node --test`) + 실제 검토 실행 인수 증거(`evidence/`)는 구현 후 tester가 원문으로 판정
- 구현 후 reviewer: 필요 — 상태(B) 예: 팀 원본 수정과 pace team sync가 호스트 생성물을 갱신한다
- 포함: 사전 검토 입력 전체(첫 검토·재검토 프롬프트, `--call-agent`로 붙는 reviewer 정의 본문)의 하위 확인 목록·사전 지시·관측 지시, 모든 단계의 impact 지시 문장, `reviewer.md`의 같은 뜻 문구, 옛 사전 기록의 재계산 판정
- 범위 밖: 사후 단계 checks와 P017 세 묶음, 공동 시도 집계, 판정 선 자동 측정(BR03 제외). 판독 범주·등급 계산(`security`·`data_loss`·`irreversible`·근거 없는 안전 지적·`minor`)은 기존 동작 그대로 — 기존 회귀 시험(`test/agent-structured-review.test.ts`). 필수 기능 범위 판정을 도구에 넣는 일은 계약 밖(허브 결정 N3)

<!--
경계(A): 아니오. 진입점·인가·외부 입력 경로가 바뀌지 않는다.
상태(B): 예. 팀 원본(.pace/team/agents/pace-reviewer.md) 수정과 pace team sync가 호스트 생성물(.claude/agents/pace-reviewer.md, .codex/agents/pace-reviewer.toml)을 갱신한다. 검토 원장의 저장 형식과 판독은 바뀌지 않고, 옛 기록은 같은 원문을 같은 규칙으로 계산한다.
흐름(C): 아니오. 판정 계산·허가 발급 분기는 그대로다. 검토자에게 보이는 질문 문장과 reviewer 정의 본문의 역할 설명만 바뀐다.
-->

## 기준

| # | 완료 기준 |
|---|---|
| T-1 | 사전 검토에서 도구가 조립하는 지시문과 역할 접두부(첫 검토·재검토·공동 시도·한정 확인·상위 재검증의 실행기 입력, `review-hand` 고정문, `--call-agent pace-reviewer`의 정의 본문)는 항상 하위 확인 `scope`·`observable`·`reviewer`·`breadth` 넷을 묻고 "시험 검출력은 구현 뒤 tester가 실행으로 본다." 문장을 담는다. 사전 관측 지시는 항상 "TASK에서 기준의 판정 조건과 관측 방법을 확인한다. 구현 결과는 요구하지 않는다.", 첫 검토 지시는 항상 "목적·범위·기준이 관찰 가능한지와 접근의 위험·누락을 본다. 구현 전이므로 구현 결과는 요구하지 않는다.", reviewer 정의 본문의 맡는 일은 항상 "사전 검토는 상위 목적과 태스크 계약의 일치·변경 범위·관찰 가능한 기준을, 구현 후 검토는 회귀·보안 위험과 테스트의 검출력을 확인한다."이다. 검토에 붙는 자료(목적·직전 검토 원문·산출물)는 항상 원문 그대로다 (P-4) |
| T-2 | 백로그·사전·사후 모든 단계에서 기준이 주어진 검토(v2 형식)의 impact 지시는 항상 "합의한 동작의 회귀는 해당 목적 또는 기준의 영향으로 판단한다."와 "안전 쪽 과잉 거부(정상 입력을 막는 쪽)와 실제 사용 경로에서 닿지 않는 입력에만 기대는 지적은 minor다." 두 문장을 담는다 (P-4) |
| T-3 | 옛 사전 기록은 항상 저장된 판정과 같은 판정으로 다시 계산된다 — detection blocking으로 fail인 P018 T01 사전 기록(R1)이 그 사례다 (P-4) |
| T-4 | `reviewer.md` 사전 검토 절은 "시험 검출력은 구현 뒤 tester 몫"이라고 적고, 등급 설명의 minor 정의는 T-2 둘째 문장과 같은 문구다 (P-4) |
| T-5 | 실제 검토 실행에서: (a) P017 T01 사전 고정 입력(해시 기록)의 사전 프롬프트는 항상 detection과 검출력을 묻지 않는다 — 나온 지적은 관측으로 보고한다. (b) 실제 사용 경로에 보안·데이터 손실·되돌릴 수 없는 결함이 있는 사전·사후 입력 각 1건은 항상 blocking으로 판정된다. 증거 `evidence/acceptance.md` (P-4) |
| T-6 | `PACE_SKIP_BROWSER_E2E=1 npm run check` 통과 (P-5) |

## 테스트

| ID | 유형 | 검증 기준 | 조건 | 행동 | 기대 결과 | 방법 |
|---|---|---|---|---|---|---|
| S-1 | unit | T-1 | 사전 단계, 중립 목적·산출물, 필수 기준 있음·없음, 팀 원본의 pace-reviewer·pace-tester 본문 | `buildVerifyPrompt`로 첫 검토·재검토(직전 원문에 `detection` 포함)·`focus`(공동·한정·상위 재검증) 프롬프트를 만들고 `withDefinition`으로 reviewer 본문을 붙인다 | 모든 조립 결과에서 하위 확인이 정확히 넷, 인계 문장이 있음, 바뀌기 전 검출력 요구 원문 네 줄(사전 `detection` 질문·첫 검토 지시·관측 지시·impact 지시)과 reviewer 역할의 무조건 검출력 요구가 0건, 관측·첫 검토·정의 문장이 T-1 그대로. 음성 대조: 직전 원문의 `detection`은 그대로 보존, 구현 후 묶음 프롬프트의 12항목과 tester 본문의 검출력 지시는 그대로 | `test/agent-structured-review.test.ts` |
| S-2 | unit | T-2 | 백로그·사전·사후 단계(기준 있음) | 프롬프트 생성 | 각 프롬프트에 두 문장이 그대로 있음 | `test/agent-structured-review.test.ts` |
| S-3 | unit | T-3 | P018 T01 사전 R1 기록(원문·저장 판정 fail·필수 기준)의 고정 사본 | `assessStructuredReview("pre", …)` 재계산 | 판정 fail = 저장 판정, blocking 지적 4건 그대로 | `test/agent-structured-review.test.ts` |
| S-4 | check | T-4 | `reviewer.md`, 도구 프롬프트 | 문구 대조, `pace intent lint --skill skills/pace-project-dev`, `test/project-dev-skill.test.ts` | 같은 문구, 오류 0 | 검사 |
| S-5 | e2e | T-5 | (a) P017 T01 사전 대상 TASK 고정 사본·해시, (b) 보안 결함이 있는 사전 TASK·사후 diff 합성 입력 | `./bin/pace.ts agent verify`로 실제 검토(격리 PACE_HOME) | (a) 실행기에 보낸 프롬프트에 detection·검출력 질문 없음, 나온 지적은 관측 기록. (b) 두 단계 blocking | `evidence/acceptance.md` |
| S-6 | check | T-6 | 전체 | `PACE_SKIP_BROWSER_E2E=1 npm run check` | 종료 0 | 검사 |

## 접근

- `structured-review.ts`: 사전 단계에서 프롬프트가 묻는 하위 확인 목록을 판독이 받는 범주 목록과 나눈다 — 프롬프트는 `scope`·`observable`·`reviewer`·`breadth`, 판독은 지금 범주(`detection` 포함)와 등급 계산 그대로. 새 상태·문턱·옛 기록 전용 분기는 없다. impact 지시 :148을 T-2 두 문장으로 바꾼다.
- 검출력을 묻던 다섯 곳(사전 R2 뒤 전수 검색, 허브 결정 msg_ab0bade1b804):
  1. `structured-review.ts:41-45` 사전 checks의 `detection` — 프롬프트 표시용 목록에서만 뺀다(판독 목록 `:181`·등급 그대로). tester 인계 문장은 사전 질문부(`reviewQuestionPrompt`, 첫 검토·기준 유무 분기 밖)에 둔다.
  2. `verify.ts:107` 첫 사전 검토 지시 — T-1의 첫 검토 지시 문장으로.
  3. `structured-review.ts:78` 사전 관측 지시(기준이 있을 때 첫 검토·재검토 공통) — T-1의 관측 지시 문장으로.
  4. `structured-review.ts:148` impact 지시 — T-2 두 문장으로.
  5. `.pace/team/agents/pace-reviewer.md:18` 맡는 일 — T-1의 정의 문장으로 바꾸고 `pace team sync`로 호스트 생성물(`.claude/agents/pace-reviewer.md:7,24`, `.codex/agents/pace-reviewer.toml:6,9`)을 맞춘다.
- 보존: 구현 후 reviewer의 역할 문구·12항목, tester의 실행 검출력 지시(`tester.md:21`, `testing.md:31`).
- 고정 문구 시험: `test/agent-structured-review.test.ts:478`은 바뀌기 전 관측 지시("시험이 그 조건의 실패를 잡는지")를 요구하므로 T-1 문장으로 바꾼다 — TASK-CLOSE에 줄과 이유를 적는다.
- `reviewer.md`: :21의 "시험이 실패를 검출하는 조건을 대조한다"를 "시험 검출력은 구현 뒤 tester 몫이다"로 바꾸고, 등급 설명에 T-2 둘째 문장을 같은 문구로 적는다. `tester.md` 검출력 항목은 그대로 둔다.
- 시험: `test/agent-structured-review.test.ts`에 S-1~S-3. 바꾼 고정 문구 시험이 있으면 TASK-CLOSE에 줄과 이유를 적는다.
- 한계(허브 결정): 프롬프트가 묻지 않아도 검토자가 스스로 detection 범주로 지적하면 지금처럼 blocking이다 — S-5 관측으로 보고하고 게이트로 쓰지 않는다.
- 변경 경로 전체: `src/agent/structured-review.ts`, `src/agent/verify.ts`, `.pace/team/agents/pace-reviewer.md`, `.claude/agents/pace-reviewer.md`·`.codex/agents/pace-reviewer.toml`(sync 생성물), `test/agent-structured-review.test.ts`, `skills/pace-project-dev/references/reviewer.md`, `test/project-dev-skill.test.ts`(고정 문구가 바뀔 때만), `backlogs/BL261128_01_팀_정의를_검토·검사_실행과_판정에_연결/BR03_위험_크기에_맞춘_검토_판정.md`·`BACKLOG.md`(허브 결정 반영), `backlogs/dashboard/data.js`(생성물), `projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/PROJECT.md`(관리 파일), `.pace/memory/status.md`·`.pace/memory/INDEX.md`(진행 기록).
