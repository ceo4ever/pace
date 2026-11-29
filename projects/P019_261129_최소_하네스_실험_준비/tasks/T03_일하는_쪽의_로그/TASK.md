# T03 일하는 쪽의 로그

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

팀이 배우려면 일한 쪽의 로그가 있어야 한다. 계약은 [BR03](../../../../backlogs/BL261129_03_최소_하네스_실험_준비/BR03_일하는_쪽의_로그.md), 프로젝트 기준 P-4다.

## 재료

- 원인(확인): P018 `calls/log.jsonl` 50행은 모두 `pace agent` 경로이고 native 0행이다. 팀장은 Orca 작업자 세션 자체라 `log.jsonl`의 역할 `start` 사건에만 있고, 구현자는 불린 적이 없다(P018 팀장이 직접 구현).
- 구현자는 이미 남는다(확인): 이 프로젝트에서 팀장이 `pace-implementer`를 native 서브에이전트로 부르자 기존 호스트 훅(`src/agent/call-hook.ts`)이 P019 `calls/log.jsonl`에 T01·T02 행을 남겼다.
- 빈 곳: 팀장 행. 태스크별 시간은 `task_start`→`done` 사건, 작업자 토큰은 `pace project stats`의 태스크별 값(`src/project/tokens.ts`)으로 이미 잰다. 호출 행 형식은 `src/project/agent-calls.ts`(경로 `manual` 등 기존 값).
- 에이전트의 말: 기존 `note` 사건(`pace project log … --type note --by agent`). T02가 역할 원본에 "끝날 때 몇 줄"을 넣었다.

## 증명 범위

- 판정 주체: 자동 테스트 + 실제 실행 기록(`evidence/`)을 tester가 판정
- 구현 후 reviewer: 필요 — 상태(B) 예: `calls/log.jsonl`에 새 행을 쓴다
- 포함: `pace project done`이 팀장 역할 행을 호출 로그에 쓰고 native 행의 시간·토큰을 호스트 하위 에이전트 기록으로 채우는 경로, `stats`의 역할별 집계에 그 행들이 보이는 것
- 범위 밖: 병렬 태스크(동시에 둘 이상 진행)에서 태스크가 비는 native 행의 귀속(호스트가 태스크를 모른다 — 한계로 기록), 새 로그 형식·대화 원문 보관(BR03 제외), 호스트 훅의 기존 native 기록(기존 회귀 시험), 실험 프로젝트에서의 관측(허브 보고). 호출 행 쓰기 실패는 경고로 알리고 done을 막지 않는다 — 같은 태스크의 done 재실행이 같은 ID로 다시 쓴다(검토 F1)

## 기준

| # | 완료 기준 |
|---|---|
| T-1 | 역할로 시작한 프로젝트에서 `pace project done`은 항상 그 태스크의 팀장 행을 호출 로그에 남긴다: 역할 이름, 태스크, 걸린 시간(태스크 시작→완료), 작업자 토큰(stats와 같은 값, 모르면 미확인) (P-4) |
| T-2 | 팀장과 구현자가 일한 실제 실행 뒤 호출 로그에 두 역할의 행이 있고 `pace project stats`의 역할별 집계에 둘 다 나타난다. `done`은 같은 worktree의 Claude native 호출 행 중 시간·토큰이 비어 있는 행을 호스트의 하위 에이전트 기록(세션·에이전트·프롬프트 ID로 같은 행을 찾는다)에서 채운다 — 기록을 찾지 못한 행은 미확인으로 남는다 (P-4) |
| T-3 | 일한 에이전트가 남긴 글이 그 실행의 사건 로그에 `note`로 있다 (P-4) |
| T-4 | `PACE_SKIP_BROWSER_E2E=1 npm run check` 통과 (P-5) |

## 테스트

| ID | 유형 | 검증 기준 | 조건 | 행동 | 기대 결과 | 방법 |
|---|---|---|---|---|---|---|
| S-1 | unit | T-1 | 역할 start 사건이 있는 프로젝트 / 없는 프로젝트, 시작 10초·첫 done 30초·재실행 40초, 토큰 샘플 있음·없음 | `done` 두 번 | 있으면 팀장 행 하나: agent=역할 이름, task, duration_ms=첫 done까지, 토큰은 stats 태스크 값과 같고 샘플 없으면 미확인. 재실행 뒤에도 같은 한 행. 없으면 행 없음 | `test/project-harness.test.ts` |
| S-2 | e2e | T-2·T-3 | 이 프로젝트(P019) 자신 — 구현자는 native 호출, 팀장 행은 바뀐 소스 CLI(`./bin/pace.ts project done P019 T03`) | 그 실행 뒤 `./bin/pace.ts project stats P019`·`calls/log.jsonl`·`log.jsonl` | 같은 태스크에 팀장·구현자 행과 역할별 집계, 그 태스크의 구현자 호출 뒤에 그 구현자가 돌려준 말을 역할 이름을 앞에 붙여 남긴 `note` 사건(호출 행 시각·태스크로 연결) | `evidence/run.md` |
| S-3 | check | T-4 | | 전체 검사 | 통과 | `PACE_SKIP_BROWSER_E2E=1 npm run check` |

## 접근

`doneTaskRaw`가 성공할 때 시작 사건의 역할과 기존 측정으로 호출 행 하나를 기존 `recordAgentCall`로 쓴다(같은 태스크는 같은 ID라 재실행해도 한 행). 새 경로·형식 없음.
