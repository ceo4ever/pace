# BR02 stats·METRICS 자기 학습 집계

- 상태: 대기
- 백로그: [BL261211_01_프로젝트_전_과정_로깅과_자기_학습_고리](BACKLOG.md)

<!-- 개발 업무의 예시. 형식·추적 정본: pace-project-dev의 references/workflow.md. -->

## 목적

`log.jsonl`에 쌓인 검사(`type: "check"`), 실패, 예상치, 작업자 회고(`type: "note"`)를 `pace project stats`와 `METRICS.md`에서 집계해 보여 주어, 병합 뒤 허브 PM이 로그만 보고 바로 개선 후보를 도출할 수 있게 한다([정의 2](BACKLOG.md#정의)).

## 범위

- **`type: "check"` 집계 포함** (`src/project/metrics.ts`, `src/project/metrics-report.ts`, `src/project/metrics-document.ts`):
  - 그동안 집계에서 빠져 있던 `type: "check"` 행을 별도 섹션으로 집계한다(기존 게이트 실패 카운트 의미는 보존해 과거 프로젝트 비교표가 깨지지 않게 구분).
  - 집계 항목: 검사 총 실행 횟수, 통과/실패 수, 총·평균·최대 소요 시간, 반복 실패한 대상·사유 목록.
- **학습 요약 섹션 추가 (`pace project stats [--json]` 및 `METRICS.md`)**:
  - 예상 시간/비용 대비 실제 실적 차이(예상치가 기록된 경우).
  - 프로젝트 중 기록된 작업자 회고(`type: "note"`)와 반복 실패·탈출구 결정(`type: "decision"`/`"change"`) 요약.
- **대시보드·문서 정합성** (`src/project/project-dashboard.ts`, `docs/WORK-PROCESS.md`):
  - 대시보드의 기존 게이트 집계는 깨뜨리지 않으면서 검사 요약 지표가 필요 시 노출되게 정리하고, `docs/WORK-PROCESS.md`의 "지표·대시보드는 `type: check`를 읽지 않는다" 문구를 새 계약에 맞게 갱신한다.

## 완료 기준

- `pace project stats P### [--json]`과 생성된 `METRICS.md`에 `type: "check"` 기반 검사 횟수·소요 시간·실패 이력, 예상 대비 오차, 작업자 회고(`note`) 요약이 포함된다.
- 과거 `type: "check"`나 예상치가 없는 기존 프로젝트에서 `pace project stats`가 오류 없이 기존 지표를 그대로 계산한다.
- 단위·통합 테스트와 `npm run check`가 통과한다.
