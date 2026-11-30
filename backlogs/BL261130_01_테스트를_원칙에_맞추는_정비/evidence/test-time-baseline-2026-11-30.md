# 전체 테스트 시간 기준 측정 (2026-11-30)

허브가 착수 전에 잰 값이다. 전후 비교의 "전"으로 쓴다. 따를 의무는 없다.

- 대상: main `61bb74a`, 운영 PC(macOS, 10코어), 1회 실행
- 명령: `PACE_SKIP_BROWSER_E2E=1 node scripts/test.ts --test-reporter=junit --test-reporter-destination=<파일>` (타입 검사 제외)
- 결과: 통과(실패 0, 건너뜀 18), 벽시계 612초, 시험 시간 합 1,980초, 파일 113개, 최상위 시험 1,547개
- 한계: 한 번만 쟀고, 같은 시각에 다른 에이전트 한 개가 문서 작업을 하고 있었다. 파일별 시간은 그 파일의 최상위 시험 시간을 더한 값이라 프로세스 기동·import 시간은 빠져 있다.

## 읽는 법

파일끼리는 병렬로, 한 파일 안의 시험은 차례로 돈다. 그래서 벽시계 시간은 가장 오래 걸리는 파일 하나보다 짧아질 수 없다. 이번 측정에서 가장 긴 파일이 522초, 벽시계가 612초다.

## 파일별 (상위 12)

| 파일 | 시험 시간 합 | 최상위 시험 | 누적 비중 |
|---|---|---|---|
| `team-metrics.test.ts` (선행 제거 대상) | 521.8초 | 180 | 26% |
| `project-harness.test.ts` (BR03) | 448.6초 | 109 | 49% |
| `project-role.test.ts` | 145.0초 | 69 | 56% |
| `agent-calls.test.ts` | 74.4초 | 15 | 60% |
| `changed-test.test.ts` | 72.5초 | 26 | 64% |
| `boot.test.ts` | 49.4초 | 28 | 66% |
| `adopt-opal.test.ts` | 49.1초 | 59 | 69% |
| `team.test.ts` | 48.9초 | 23 | 71% |
| `dashboard-init.test.ts` | 46.6초 | 33 | 74% |
| `agent-team-call.test.ts` | 39.5초 | 7 | 76% |
| `memory.test.ts` | 37.1초 | 29 | 77% |
| `test-runner.test.ts` | 28.4초 | 18 | 79% |

## 묶음별

| 묶음 | 시험 시간 합 | 비고 |
|---|---|---|
| 선행 제거 대상 여섯 파일(`team-metrics`, `team-verify`, `pre-review`, `agent-review-pre`, `agent-review-followup`, `project-review-metrics`) | 545초 | 거의 전부 `team-metrics` |
| 문서 문구를 읽는 파일 가운데 확인한 여덟 개(`rules`, `project-dev-skill`, `intent`, `intent-plan`, `scout-ideas`, `adopt-opal-docs`, `project-init-skill`, `canvas-skills`) | 15초 | 지워도 실행 시간은 거의 줄지 않는다. 줄어드는 것은 문서를 고칠 때 따라 깨지는 일이다 |
| 5초 넘는 시험 87개 | 748초 | 시험 시간 합의 38% |
| 50ms 미만 시험 555개 | 4초 | 수는 많지만 시간은 들지 않는다 |
