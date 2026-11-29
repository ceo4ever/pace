# T01 워크트리 안 검사는 알리기만

- 프로젝트: [P019](../../PROJECT.md) · 백로그: [BL261129_03_최소_하네스_실험_준비](../../../../backlogs/BL261129_03_최소_하네스_실험_준비/BACKLOG.md)
- 상태: 완료
- 사전 검토: v1
- TASK 형식: v2

<!--
개발 업무의 예시 형식. 형식·추적 정본: pace-project-dev의 references/document-shape.md.
① 분석 → 목적·재료, ② 설계 → 기준·테스트·접근. 범위는 PROJECT·백로그 절을 링크하고 다시 쓰지 않는다.
착수 뒤에는 기준을 바꿀 때만 고친다(PROJECT.md 결정 메모에 이유). 작고 분명한 태스크는 각 절을 한두 줄로.
-->

## 목적

워크트리 안에서 도구가 일을 멈추지 않게 하고, main으로 들어가는 문은 그대로 지킨다. 계약은 [BR01](../../../../backlogs/BL261129_03_최소_하네스_실험_준비/BR01_워크트리_안_검사는_알리기만.md)이고 프로젝트 기준 P-1·P-2·P-5다.

## 재료

- 막는 곳(확인: 코드 읽음): `checkTaskRaw`(`src/project/harness.ts:1354`)의 지적 — 마감 문서·판정·기준 대조·절·증거·사전 검토(`src/project/pre-review.ts:239` `reviewIssues`)·허가 범위·해시. 이를 쓰는 경계: `checkTask`(:2237, 커밋 훅은 `PACE_COMMIT_CHECK=1`로 같은 함수), `doneTaskRaw`(:1071 `if (!report.ok) return report`), `finishProjectRaw`(:1625 태스크 재검사·PROJECT-CLOSE 형식·정본 반영·브레인 행·브레인 lint). CLI는 `report.ok`로 종료 코드를 정한다(`src/cli.ts:759-776`).
- 문: `finishProjectRaw`는 rebase(팀 경로는 앞쪽, 옛 경로는 6단계) 뒤 `기계 검사`만 돌린다(:1840 부근). 전체 테스트는 도구가 어디서도 돌리지 않는다 — 태스크 완료 때 PM이 돌리는 절차다.
- 사건 기록: `observed`→`emitMetric`→`recordMetric`(`src/project/metrics.ts:32`)이 `gate` 사건을 쓴다. 메시지에는 임의 원문을 넣지 않고 분류(`failureReason`)만 넣는다.
- 커밋 훅은 지금도 로그를 쓰지 않는다(`docs`·`commands.md`). commit-msg 안에서 `log.jsonl`을 쓰면 방금 만든 커밋 뒤 작업본이 더러워지고, 그 기록을 다시 태그 커밋하면 훅이 또 기록해 끝나지 않는다.

## 증명 범위

- 판정 주체: 자동 테스트(`node --test`) + 임시 저장소 실행 증거(`evidence/`)를 tester가 원문으로 판정
- 구현 후 reviewer: 필요 — 흐름(C) 예: 게이트의 통과/실패 분기와 finish 단계 순서(전체 테스트를 rebase 앞으로)가 바뀐다
- 포함: `check`·`done`·커밋 훅의 판정과 출력, `finish`의 태스크 재검사·PROJECT-CLOSE 형식·정본 반영·브레인 행·브레인 lint의 판정, `finish`의 전체 테스트·기계 검사 위치, 알림의 `gate` 사건 기록
- 범위 밖: `pace agent verify`의 검토 예산·사전 검토 형식 거부 — `pace project` 명령이 아니고, 소진 뒤 공동 시도·상위 검토·owner 결정 흐름과 얽혀 있어 PM 판단으로 이번에 바꾸지 않는다(남긴 것으로 허브에 넘김). 팀 측정 v1의 회고·영수증 검증 — 기록 무결성이라 그대로(PM 결정, 검토 F2). 경로 안전 거부(안전하지 않은 경로·일반 파일 아님·숨긴 추적 상태) — 보안이라 계속 막는다(검토 F6). 비밀 노출·보안 검사·상태·태스크 커밋·브리프 상태 일치·커밋 안 한 변경 — 문과 기록이라 그대로(기존 회귀 시험)

<!--
경계(A): 아니오 — 새 진입점·인가·외부 전송 없음.
상태(B): 예 — log.jsonl에 gate 사건의 알림 수·분류를 쓴다(기존 형식 안).
흐름(C): 예 — check·done·finish의 통과/실패 분기, finish 단계 순서.
-->

## 기준

| # | 완료 기준 |
|---|---|
| T-1 | `pace project check`·`done`과 태그 커밋은 절차·형식 지적이 있어도 항상 종료 0으로 끝나고, 지적은 항상 출력에 알림으로 보인다. `check`·`done`의 알림은 항상 그 명령의 `gate` 사건에 수와 분류로 남는다. 경로 안전 거부는 알림이 아니라 지금처럼 막는다(커밋 훅은 위 재료의 이유로 기록하지 않고, 같은 지적은 `check`·`done`·`finish`의 사건에 남는다) (P-1) |
| T-2 | `finish`는 태스크·PROJECT-CLOSE의 형식 지적, 정본 반영·브레인 행·브레인 lint 지적으로 항상 실패하지 않고 그 지적을 알림으로 출력하고 `finish` 사건에 수와 분류로 남긴다 (P-1) |
| T-3 | `finish`는 main을 반영하기 전에 항상 `검사`를 한 번 돌리고, 실패하면 항상 막아 `병합 대기`가 되지 않는다(그래서 `merge`가 거부한다). 반영 뒤에는 `기계 검사`만 돌고, 선언이 없으면 반영 뒤 검사는 생략한다. main 직접 마감도 `검사`를 한 번 돈다 (P-2) |
| T-4 | 비밀이 든 파일이 있는 프로젝트는 항상 `finish`에서 막혀 main에 들어가지 못한다 (P-2) |
| T-5 | 검사 코드와 테스트는 지우지 않고, 바뀐 판정은 기존 테스트의 기대값을 실패→알림으로 바꿔 지킨다. `PACE_SKIP_BROWSER_E2E=1 npm run check` 통과 (P-5) |

## 테스트

| ID | 유형 | 검증 기준 | 조건 | 행동 | 기대 결과 | 방법 |
|---|---|---|---|---|---|---|
| S-1 | unit | T-1 | TASK-CLOSE 없는 태스크, 판정 미통과·절 빈칸·증거 없음, 사전 검토 기록 깨짐 | `check`·`done` CLI 실행 | 종료 0, 출력에 기존 지적 문구가 알림으로, `log.jsonl` gate 사건에 알림 수와 분류(`contract` 등). 경로 안전 거부 사례는 종료 1 | `test/project-harness.test.ts` 기존 시험의 기대값 변경 |
| S-2 | unit | T-1 | 형식 빠진 태스크 | 태그 커밋(`(P001/T01)`) | 커밋 생성, 훅 출력에 알림 | `test/project-harness.test.ts` |
| S-3 | unit | T-2 | PROJECT-CLOSE 없음·요약 빠짐, 정본 미반영, 브레인 행 빠짐 | `finish` | 병합 대기로 끝나고 출력에 알림, `finish` 사건에 알림 수·분류 | `test/project-harness.test.ts` |
| S-4 | unit | T-3 | `검사`가 실패하는 선언 | `finish` | 실패, 상태 그대로, rebase 전에 멈춤 | `test/project-harness.test.ts` |
| S-5 | unit | T-3 | `검사`·`기계 검사`가 각자 표지 파일을 남기는 선언, main이 앞섬 / 기계 검사 미선언 / main 직접 마감 | `finish` | 검사가 rebase 전 HEAD에서 1회, 기계 검사가 rebase 뒤 1회 / 검사 1회만 / 검사 1회 | `test/project-harness.test.ts` |
| S-6 | unit | T-4 | 프로젝트 폴더에 비밀 | `finish` | 실패(기존 시험 유지) | `test/project-harness.test.ts` |
| S-7 | e2e | T-1~T-4 | 임시 `PACE_HOME`·임시 저장소, `./bin/pace.ts` | 형식 빠진 태스크로 check·done·커밋 → 테스트 실패 변경으로 finish·merge → 비밀 파일로 finish·merge | 앞은 성공+알림, 뒤 둘은 main 불변 | `evidence/e2e.md` |
| S-8 | check | T-5 | 변경 diff | 삭제된 검사 함수·테스트 없음 확인, 전체 검사 | 삭제 0, 통과 | `git diff --stat`·`npm run check` |

## 접근

`checkTaskRaw`는 그대로 두고 공개 경계에서 지적을 `notices`로 옮긴다(`Report`에 `notices`). `observed`가 알림 수·분류를 기존 `gate` 사건의 `msg`·`data`에 싣는다. `finish`는 형식 지적을 `notices`로 모으고, main 반영(팀 경로·옛 경로의 rebase) 직전에 `검사`를 돌린 뒤 반영 뒤에 `기계 검사`를 돈다. 문서는 전체 검사 위치 문장만 고친다.
