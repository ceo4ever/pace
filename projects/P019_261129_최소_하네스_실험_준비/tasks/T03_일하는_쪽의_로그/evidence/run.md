# T03 실제 실행 — P019 자신 (S-2)

이 프로젝트에서 팀장(워크트리 PM, `pace-project-lead`로 start)이 구현자(`pace-implementer`)를 Claude native 하위 에이전트로 부르고, tester·reviewer를 `pace agent`로 불렀다. 마지막에 바뀐 소스 CLI로 `./bin/pace.ts project done P019 T03`을 실행하고, 그 전후의 `calls/log.jsonl`, `./bin/pace.ts project stats P019`, 사건 로그를 대조했다.

## done 전 (2026-11-29, 커밋 39479bf 위 작업본)

`calls/log.jsonl` 28행:

| 경로 | 역할 | 상태 | 시간 | 행 |
|---|---|---|---|---|
| native | pace-implementer | unknown | 비어 있음 | 15 |
| native | pace-reviewer | unknown | 비어 있음 | 1 |
| native | pace-tester | unknown | 비어 있음 | 1 |
| p | pace-tester | completed | 있음 | 3 |
| p | pace-tester | interrupted | 있음 | 1 |
| verify | pace-reviewer | completed | 있음 | 7 |
| manual | 팀장 | — | — | 0 |

팀장 행이 없고, native 17행은 모두 시간·토큰이 비어 있다. 읽기 전용으로 미리 돌린 시험에서는 17행 모두 같은 ID의 호스트 기록 구간을 찾았다.

## done 실행

`./bin/pace.ts project done P019 T03` → 종료 코드 0, "P019 T03 완료", 경고 없음.

## done 뒤 — 호출 로그

`calls/log.jsonl` 29행. 팀장 행이 1행 늘었고, native 17행은 시간·출력 토큰이 모두 채워졌다. 상태는 훅만 정하므로 unknown으로 남는다.

| 경로 | 역할 | 상태 | 시간·출력 토큰 | 행 |
|---|---|---|---|---|
| manual | pace-project-lead | completed | 있음 | 1 |
| native | pace-implementer | unknown | 있음 | 15 |
| native | pace-reviewer | unknown | 있음 | 1 |
| native | pace-tester | unknown | 있음 | 1 |
| p·verify | (변화 없음) | | | 11 |

팀장 행(원문 그대로, 세션 원문 없음): `task: "T03"`, `agent: "pace-project-lead"`, `route: "manual"`, `at: 2026-11-29T10:33:05.599Z`(T03 시작), `duration_ms: 6698698`(시작→첫 done, tool), 입력 576·출력 210814(stats의 T03 Claude Code 값, tool), 요청 model `claude-opus-5-5`·effort `high`(start 사건), `definition` 없음.

## done 뒤 — stats 역할별 집계 (`./bin/pace.ts project stats P019`, "에이전트 호출 기록")

| 에이전트 | 실행기 | 시도 | 시간(ms) | 입력 토큰 | 출력 토큰 |
|---|---|---|---|---|---|
| pace-implementer | claude | 15 | 4455991 | 392 | 151840 |
| pace-project-lead | claude | 1 | 6698698 | 576 | 210814 |
| pace-reviewer | codex | 7 | 1577064 | 미확인 7건 | 미확인 7건 (호스트 총 821204) |
| pace-tester | codex | 4 | 1842587 | 미확인 4건 | 미확인 4건 (호스트 총 387869) |
| pace-reviewer | claude | 1 | 51901 | 8 | 5402 |
| pace-tester | claude | 1 | 79584 | 16 | 8614 |

팀장과 구현자가 같은 표에 나타난다(T-2). 마지막 두 행은 T02 한 장 실행의 하위 에이전트가 cwd 때문에 P019로 들어온 것이다(T02 남긴 것).

## 같은 실행의 note 사건 (T-3)

`log.jsonl`의 T03 `note`(`--by agent`)에 역할 이름을 앞에 붙인 글이 있다.
- 11:37·11:52: `pace-implementer` — 구현 후. T03 구현자 native 호출(11:21·11:49) 뒤다.
- 12:04: `pace-tester`, `pace-reviewer` — tester·사후 검토 회수 뒤다.

## 관측

- 팀 지표 절("역할별 신고 관측"·참여)은 정의 지문(`definition`)이 있는 `completed` 행만 참여로 센다. 그래서 팀장 행과 native 구현자 행은 거기서 여전히 unconfirmed다. 팀장 참여는 역할 start 기록으로 센다. native 행에 정의 지문을 다는 일은 T03 밖이다(기존 경계, docs/TEAM-METRICS.md).
- 팀장 토큰 210814는 T03 구간의 작업자 세션 전체 값이다. 같은 세션이 부른 구현자 native 토큰(T03 두 호출)과 겹치므로 더하지 않는다.
