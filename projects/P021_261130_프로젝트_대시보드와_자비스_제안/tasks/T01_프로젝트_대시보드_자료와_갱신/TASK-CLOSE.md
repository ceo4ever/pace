# T01 프로젝트 대시보드 자료와 갱신 — 마감

- 태스크: [TASK.md](TASK.md) · 판정: 통과

## 기준 대조

| # | 결과 | 증거 |
|---|---|---|
| T-1 | 통과 | 임시 main의 완료 프로젝트와 linked worktree의 진행 프로젝트를 함께 선택하고, 고정 기준 시각의 `project stats --json`과 자료의 지표를 대조했다. 태스크·질문 대기·게이트 알림·메모는 사건으로 도출했다. |
| T-2 | 통과 | 수동 CLI가 토큰을 새로 세고 파일 URL을 열었다. 수동보다 늦은 자동 생성본의 자료와 이전 수동 집계의 토큰이 함께 유지됐다. 프로세스 종료 뒤 다음 자동·수동 요청이 게시에 성공했다. |
| T-3 | 통과 | 새 자료 쓰기 실패를 주입한 후보와 기준판의 종료 코드·출력·기록·커밋·Git 상태를 대조했다. 실패는 새 경고만 남겼다. 공용 HTML 사본의 바이트가 원본과 같다. |

## 단위 테스트

- `npm run typecheck` 종료 0. `node --test test/project-dashboard.test.ts test/project-metrics.test.ts test/project-tokens.test.ts` 25개 통과. SIGKILL 뒤 잠금 복구와 이름 있는 파이프의 조기 거부를 포함한다.
- `node --test --test-concurrency=2 test/backlog-dashboard.test.ts test/project-harness.test.ts` 126개 통과. 기존 백로그와 프로젝트 마감·병합 경로를 대조했다.

## E2E

임시 저장소·PACE_HOME에서 CLI와 파일 열기 인자를 관측했다. 독립 테스터 결과는 `evidence/tester.md`, PM 재검증은 `evidence/recheck.md` 참조. SC01 렌더링은 T02에서 확인한다.

## 리뷰

사전·사후 reviewer 원문은 `evidence/reviewer.md` 참조. 착수 재시도, 토큰 전체 이월, 원자 게시, 잠금 회수와 특수 파일 선검사를 반영했다. 허브 결정대로 선행 명령의 변경이 이미 확정된 시각의 동률은 기준 시각 비교로 처리한다. 보관본의 조회는 `pace project list`와 같은 범위다.

## 남긴 것

첫 Git 커밋 전에는 프로젝트를 등록할 수 없다. 수집 중 사건 로그가 바뀌거나 시스템 시계가 역행할 때의 동작은 [DASHBOARD](../../../../docs/DASHBOARD.md)에 적었다. Windows 기본 브라우저 실기는 미실행이다.
