# P030 codex p 방식 세션 이어 가기

- 상태: 완료
- 규모: 작은 프로젝트(태스크 없음)
- 출처: 대화 2026-12-12
- 브랜치: `project/P030` · worktree: `../pace.wt/P030/`
- 작업자:
- 작업자 역할: pace-project-lead <!-- 팀 구성원 이름 하나. 생략하면 역할 없음. 도구는 위 작업자 줄/--agent로 고른다 -->
- 시작: 2026-12-12

## 목적

`pace agent run --agent codex --mode p --resume <세션 ID>`가 앞 대화를 이어 가고, 결과 JSON의 `session_id`를 다음 호출에 쓸 수 있게 한다. 다른 저장소(sns-hub의 글 대화 기능)가 대체 에이전트 codex로 넘어가도 매번 글과 대화 전체를 다시 넣지 않게 돕는다.

## 재료

- owner 요청(대화 2026-12-12): 바라는 것·확인이 필요한 것(이어 받은 세션의 읽기 전용 실측)·범위 밖(codex ACP).
- `codex exec resume --help`(codex-cli 0.171.0) — `resume`에는 `--sandbox`·`-C`가 없다.
- [실측 기록](evidence/codex-resume-실측.md)
- 브레인: `.pace/brain/pages/synthesis/pace-agent-호출-함정-실측.md`

## 기준

| # | 완료 정의 | 확인 방법 |
|---|---|---|
| P-1 | codex/p 이어가기는 pace agent가 만든 세션을 같은 cwd·접근에서 이어 가고 결과에 다음 호출용 `session_id`가 있다 | `test/agent-p.test.ts` 이어가기 시험 + 임시 `PACE_HOME` 실제 호출 |
| P-2 | 이어 받은 읽기 전용 턴은 항상 sandbox `read-only`가 확인된 것만 성공한다 — 값이 없거나 다르면 `read_only_unenforceable`, 실측 없는 Windows는 실행 전 거부 | 실제 codex 실측(쓰기 시도 차단·파일 없음) + 시험 |
| P-3 | 세션 ID는 UUID 모양만 argv에 실린다 | 시험 |
| P-4 | 전체 검사 통과 | `pace project finish` |

## 넘지 않을 선

- codex ACP의 읽기 전용 문제는 다루지 않는다.
- 체인(`--chain`)의 이어가기는 이번에 하지 않는다 — 세션 ID가 에이전트별이라 단계별 ID를 받는 설계가 따로 필요하다(메모리 idea로 발의).
- 실측하지 않은 조합을 읽기 전용으로 통과시키지 않는다.

## 태스크

| T | 이름 | 상태 | 커밋 |
|---|---|---|---|

## 결정·진행 메모

| 작성일시 | 내용 |
|---|---|
| 2026-12-12 08:22 | 정의 작성 |
| 2026-12-12 08:24 | (main 판단) codex/p 호출에서 --ephemeral을 뺀다 — ephemeral 세션은 이어지지 않는다(실측). 모든 codex/p 호출의 대화 기록이 CODEX_HOME sessions에 남는다(claude -p와 같음) |
| 2026-12-12 08:24 | (main 판단) 체인(--chain) 이어가기는 범위 밖 — 세션 ID가 에이전트별이라 단계별 ID 설계가 필요, 메모리 idea로 발의. Windows 이어가기 읽기 전용은 실측 전이라 실행 전 거부, BL261129_04 확인 목록에 추가 |

