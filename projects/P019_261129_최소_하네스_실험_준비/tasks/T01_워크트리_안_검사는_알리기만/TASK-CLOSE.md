# T01 워크트리 안 검사는 알리기만 — 마감

- 태스크: [TASK.md](TASK.md) · 판정: 통과

## 목표 달성 판정

달성. 목표("워크트리 안에서 도구가 일을 멈추지 않게 하고 문은 그대로 지킨다")에 대한 판정이다. check·done·태그 커밋·finish의 절차·형식 지적은 알림으로 바뀌었고, 출력과 gate 사건에 수·분류가 남는다. 문에서는 전체 테스트가 main 반영과 모든 마감 커밋 전에 돌며, 비밀 노출·보안 검사·경로 안전은 그대로 막는다. 근거는 tester의 임시 저장소 실행 두 번(`evidence/e2e.md`)과 사후 검토, 전체 검사다.

한계(허브 결정): 사전 검토 1회가 fail이었고, 보안 지적만 반영해 진행했다(`evidence/hub-decision-pre-review.md`). tester 재확인 뒤 남은 회귀 둘(숨긴 추적 상태, 허가 경로의 링크 변경)은 허브 결정대로 재확인 없이 고쳤다. 새 시험 2개와 변이 확인으로 검증했다.

## 기준 대조

| # | 결과 | 증거 |
|---|---|---|
| T-1 | 통과 | `evidence/e2e.md` S-7(1), 재확인 절 앞단 경로 안전 표, 새 시험 "형식 지적이 있어도 …" 2건 |
| T-2 | 통과 | `evidence/e2e.md` T-2 행, 재확인의 마감 알림 6건 |
| T-3 | 통과 | `evidence/e2e.md` 재확인 "마감 순서와 인덱스 보존"(검사 1회 반영 전·기계 검사 1회 반영 뒤·미선언은 알림 — 허브 결정) |
| T-4 | 통과 | `evidence/e2e.md` S-7(3): 비밀 파일 finish·merge 1, main 불변 |
| T-5 | 통과 | 검사·테스트 삭제 없음(`evidence/post-review-diff.md` 대조), 아래 단위 테스트 |

## 단위 테스트

- `node --test --test-name-pattern="허가 범위" test/project-harness.test.ts` — 7 통과 0 실패. 새 시험 2건은 수정을 되돌리면 2 실패(변이 확인)
- 구현자 회차 2: `node --test test/project-harness.test.ts test/project-metrics.test.ts test/team-metrics.test.ts test/agent-structured-review.test.ts test/project-dev-skill.test.ts` 382 통과, `PACE_SKIP_BROWSER_E2E=1 npm run check` 1609건 중 1591 통과 0 실패 18 건너뜀
- 마지막 수정 뒤 전체 검사: 아래 커밋 전 실행 결과를 PROJECT 로그에 남긴다

## E2E

- S-7 통과: 임시 `PACE_HOME`·저장소에서 `./bin/pace.ts`로 실행. 형식 누락 check·done·태그 커밋 성공과 알림, 검사 실패 finish·merge 거부와 main 불변, 비밀 finish·merge 거부와 main 불변 — `evidence/e2e.md`

## 리뷰

| 역할 | 회차 | 요청 시각 | 회수 시각 | 판정 |
|---|---|---|---|---|
| reviewer(사전, codex) | 1 | 2026-11-29T09:07:42Z | 2026-11-29T09:10:25Z | fail blocking 6 — F6(보안)·F3~F5 반영, F1·F2 범위 밖(로그) |
| tester(codex) | 1 | 2026-11-29T09:51:05Z | 2026-11-29T09:59:32Z | fail — 링크 입력 3건, 검사 미선언 |
| reviewer(사후, codex) | 1 | 2026-11-29T09:51:05Z | 2026-11-29T09:55:38Z | fail blocking 6 should_fix 2 — 보안·데이터 손실 부류 반영, F4·F5 남김(이유는 로그) |
| tester(codex) | 2 | 2026-11-29T10:22:03Z | 2026-11-29T10:32:04Z | fail(시간 초과 전 증거 기록) — 회귀 2건은 허브 결정으로 수정, 기존 동작 2건은 아래 남긴 것 |

교본: 해당 없음 — 주변 코드(harness.ts·pre-review.ts)의 기존 방식을 따랐다.

## 남긴 것

- 범위 밖(기존 동작, 허브 결정): finish 검사 중 `skip-worktree`로 숨긴 작업본 변경은 지문에 잡히지 않는다 — T01 전 비팀 finish는 인덱스를 아예 보지 않았고, 일부러 추적 상태를 숨길 때만 닿는다.
- 범위 밖(기존 동작, 허브 결정): 보안 검사 명령이 실행 중 프로젝트 폴더에 비밀 파일을 만들면 마감 후보에 들어간다 — T01 전과 같고, 검사 명령 스스로 비밀을 만들 때만 닿는다.
- 미반영: F4(실패 검사 출력 꼬리가 CLI에 붙음 — 기존 검사와 같은 터미널 출력), F5(마감 커밋 실패 때 알림이 실패 사건에서 빠짐).
- 범위 밖(PM 결정): `pace agent verify`의 검토 예산 소진(종료 16)은 그대로 막는다 — 허브가 다음 백로그에서 판단.
- 팀 측정 v1 회고·영수증 검증은 그대로 막는다(기록 무결성).
- T02·T03가 알 것: 시작 지시와 팀장 행은 `harness.ts`를 고친다 — T01 커밋 뒤 진행.
