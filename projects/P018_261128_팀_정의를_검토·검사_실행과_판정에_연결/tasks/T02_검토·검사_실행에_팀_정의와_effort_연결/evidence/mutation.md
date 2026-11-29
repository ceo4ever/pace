# 변형 시험 (PM, 임시 사본)

- 2026-11-29 11:45 KST. 작업본 파일을 `git ls-files` + 새 시험 파일로 임시 폴더에 복사(작업본과 대상 파일 7개 `cmp` 동일 확인), 변형 하나씩 적용 → `node --test test/agent-team-call.test.ts` → 원복. 변형 없는 사본은 4 pass · 0 fail.

| ID | 위치 | 변형 | 결과 |
|---|---|---|---|
| M1 | `src/agent/call-context.ts` `observedAgentCall` | 원장 행에 `definition`을 넣지 않음 | 3 fail(S-1·S-2·S-4) — 검출 |
| M2 | `call-context.ts` `memberRequest` | 시스템 프롬프트 없는 실행기(Codex)에 정의 본문을 붙이지 않음 | 1 fail(S-1) — 검출 |
| M3 | `src/agent/verify.ts` | verify 시도에 등급 effort를 싣지 않음 | 1 fail(S-2) — 검출 |
| M4 | `call-context.ts` `resolveCallAgent` | 팀 원본에 없는 이름을 거부하지 않고 통과 | 1 fail(S-3) — 검출 |
| M5 | `src/project/agent-calls.ts` `recordAgentCall` | PM 입력의 `definition` 주입·변경 허용 | 1 fail(S-4) — 검출 |
| M6 | `src/project/team-metrics.ts` | 지문 없는 완료 행도 참여로 셈 | 1 fail(S-4) — 검출 |
| M7 | `call-context.ts` `memberRequest` | 명시 `--effort`를 무시하고 등급 값 사용 | 1 fail(S-1) — 검출 |

## tester 1회차 반영 뒤 (2026-11-29 12:0x KST)

tester 1회차가 놓친 변형으로 지적한 부류를 시험으로 보강하고, 같은 방식(임시 사본, 변형 없는 사본 4 pass)으로 다시 확인했다. 함께 고친 구현은 하나다: 팀 채택 프로젝트에서 손상된 호출 원장이 `project stats`를 중단시키지 않게 했다. stats 호출 절과 같은 정책으로, `InputSnapshotError`만 다시 던지고 나머지는 경고로 남긴다.

| ID | 위치 | 변형 | 결과 |
|---|---|---|---|
| M8 | `call-context.ts` `resolveCallAgent` | 구성원 등급을 무시하고 항상 `high`로 계산 | 1 fail(S-1 maker `medium`) — 검출 |
| M9 | `verify.ts` | 정의 본문 뒤에 검토 프롬프트 첫 줄만 전달 | 1 fail(S-2) — 검출 |
| M10 | `verify.ts` | 같은 제공자 대체 시도에서 effort 누락 | 1 fail(S-2) — 검출 |
| M11 | `verify-cli.ts` | 구성원 확인을 검토 예산 예약 뒤로 이동 | 1 fail(S-3 TASK.md 대상) — 검출 |
| M12 | `team-metrics.ts` | 지문 있는 `interrupted` 행도 참여로 셈 | 1 fail(S-4) — 검출 |
| M13 | `team-metrics.ts` | 손상 원장 판독 오류를 다시 던짐 | 1 fail(S-4) — 검출 |
| M14 | `team-metrics.ts` | 원장 행을 센 실행에서만 남은 후보의 설명을 바꿈 | 1 fail(`agent-calls.test.ts` 고정 시험) — 검출. 첫 시도는 양쪽 실행에서 똑같이 바뀌는 변형이라 무의미했고, 원장 집계 시에만 바뀌는 변형으로 다시 했다 |

## tester 2회차·문제 해결자 반영 뒤 (2026-11-29 12:4x KST)

허브 결정(msg_d72cc504b101)에 따라 (A) 입력 전체 동일 단언, (B) 귀속 체크아웃 표, (C) 팀 지표의 병합 원장 공유를 적용했다. 문제 해결자 반환(`troubleshooter-t02.md`)이 짚은 같은 부류 — 앞뒤만 보는 입력 검사, 옵션 첫 값만 보는 검사, `대안:` 존재만 보는 검사, 존재만 보는 지문, 이름만 보는 후보 비교, 구간 시작 경계 — 도 함께 바꿨다. 시험 파일은 다시 썼다(S-1~S-6). 구현 변경은 `agent-calls.ts`의 `agentCallRoots`·`readMergedAgentCalls`(기존 병합 로직을 공유 함수로 분리)와 `team-metrics.ts`·`metrics-report.ts`의 사용처다. 변형 없는 사본은 6 pass.

| ID | 위치 | 변형 | 결과 |
|---|---|---|---|
| M15 | `verify.ts` | 정의 본문 뒤 도구 프롬프트에서 `## 묻는 것` 아래 질문·판정 형식 삭제 | 2 fail — 검출 |
| M16 | `verify.ts` | 같은 제공자 대체 시도만 도구 프롬프트 첫 줄 | 1 fail — 검출 |
| M17 | `call-context.ts` | 정의를 호출 범위 루트 대신 현재 폴더에서 읽음 | 1 fail(S-5) — 검출 |
| M18 | `call-context.ts` | 정의 본문을 두 번 붙임 | 3 fail — 검출 |
| M19 | `p-executor.ts` | `-m`을 다른 값으로 한 번 더 붙임 | 2 fail — 검출 |
| M20 | `call-context.ts` | effort 미지원 거부의 대안 명령을 비움(`대안:`만) | 1 fail(S-3) — 검출 |
| M21 | `agent-calls.ts` `readMergedAgentCalls` | 같은 ID는 첫 행만 채택(보강·충돌 검사 없음) | 1 fail(S-6 지문 충돌) — 검출 |
| M22 | `team-metrics.ts` | 조회에서도 main 원장을 읽지 않음 | 1 fail(S-6 조회) — 검출 |
| M23 | `team-metrics.ts` | 결산에서도 main 원장을 읽음 | 1 fail(S-6 METRICS.md) — 검출 |
| M24 | `agent-calls.ts` `recordAgentCall` | 지문 없는 기존 ID에 PM이 지문 추가 허용 | 1 fail(S-4) — 검출 |
| M25 | `call-context.ts` `memberSettings` | Claude 시도에도 Codex 등급 사용 | 2 fail — 검출 |
| M26 | `team-metrics.ts` | 구간 시작 경계 무시 | 1 fail(S-4 `pace-early`) — 검출 |

## tester 3회차·허브 결정(msg_891c4081d0e1) 반영 뒤 (2026-11-29 13:2x KST)

보강: S-2에 구현 후 검토 경로 1건 — 태스크 `evidence/post-review-diff.md`를 대상으로 `--call-agent` 없음·있음 각각, 실행기 입력이 구조화 도구 프롬프트 전체(질문 묶음·12항목·태스크 계약)와 같은지(있음은 `정의 본문 + 빈 줄 + 그 전체`) 단언. 기대값은 `buildVerifyPrompt`를 고정 입력(대상 범위·기준·TASK.md)으로 불러 만들고, 질문 묶음을 담았는지 별도로 확인한다. 코드 변경 없음.
변형은 임시 사본에서 `src/agent/verify.ts`의 실행기 입력 조립 한 줄만 바꿨다(스크래치패드 `mut-t02c.py`). 대상 `node --test test/agent-team-call.test.ts`.

| # | 변형 | 결과 |
|---|---|---|
| M27 | 구성원 적용 + 구현 후 단계에서만 `## 묻는 것` 아래 질문 묶음 삭제(tester 3회차 변형과 같은 식) | 검출 — S-2 "구현 후 검토 도구 프롬프트 전체(--call-agent 있음)" |
| M28 | 구성원 적용 + 구현 후 단계에서만 `## 태스크 계약` 절 삭제 | 검출 — S-2 같은 단언 |
| M29 | 구현 후 단계에서만 정의 본문 생략 | 검출 — S-2 같은 단언 |
