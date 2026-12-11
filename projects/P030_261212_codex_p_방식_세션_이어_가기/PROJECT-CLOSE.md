# P030 codex p 방식 세션 이어 가기 — 마감

- 프로젝트: [PROJECT.md](PROJECT.md) · 마감: 2026-12-12

## 기준 대조

| # | 결과 | 증거 |
|---|---|---|
| P-1 | 통과 | `test/agent-p.test.ts` "codex exec 이어가기" — 미등록 ID·접근 전환 거부, `exec … resume <ID> -` 인자 순서, 같은 `session_id`. 실제 호출(임시 `PACE_HOME`, codex-cli 0.171.0): 이어 받은 턴이 앞 턴의 낱말을 답하고 같은 `session_id`를 냈다 — [실측 기록](evidence/codex-resume-실측.md) |
| P-2 | 통과(macOS) | 실제 codex에서 이어 받은 읽기 전용 턴의 `touch`가 막히고 파일이 없다(읽기 전용·쓰기로 만든 세션 모두). 시험: sandbox 값이 다르거나 없으면 `read_only_unenforceable`. Windows는 `enforcement: null`로 실행 전 거부(코드 확인, 실기 미실행) |
| P-3 | 통과 | 시험 — `--last` 같은 값은 `codexP.build`가 `invalid_request` |
| P-4 | 마감 검사 결과로 판정 | `pace project finish P030` gate 사건 |

독립 검토는 하지 않았다(작성자 단독, 실측과 시험으로 확인).

## 보안

- 읽기 전용 근거: 이어 받은 턴에도 `--sandbox read-only`를 exec 자리에 다시 주고, 실행 뒤 머리글 sandbox 값을 대조한다. 값이 없으면 실패다. 샌드박스는 세션에서 물려받지 않으므로 쓰기로 만든 세션의 권한이 넘어오지 않는다(실측 W1~W3). 접근 권한이 다른 이어가기는 기존 `session_mismatch`가 먼저 막는다.
- 바뀐 것: codex/p 호출이 `--ephemeral`을 쓰지 않아 모든 codex/p 호출(검토 호출 포함)의 프롬프트·답이 `CODEX_HOME`의 `sessions/`에 남는다(claude -p와 같은 상태). 허브 결정(사건 로그).
- 마감 검사 결과: 마감 gate 사건 참조.

## 남은 일

- 체인(`--chain`) 이어가기: 프로젝트 메모리 idea `체인에서-세션-이어-가기`.
- Windows 이어가기 읽기 전용 실측: BL261129_04 확인 목록. 그때까지 Windows는 거부.
- 설치본 반영(`bash scripts/install.sh`)과 푸시는 owner 결정. sns-hub는 재설치 뒤 쓸 수 있다.
- 한계: 실측은 codex-cli 0.171.0 한 버전. 다른 Codex 계정(`CODEX_HOME`)으로 만든 세션은 `agent_failed`(no rollout found)로 끝난다. `-m`을 함께 준 실제 이어가기는 돌리지 않았다(인자 위치만 시험).

## 회고

- 예상과 달랐던 것: `resume` 서브커맨드에 `--sandbox`·`-C`가 없어 막힐 줄 알았지만 exec 자리 옵션이 그대로 적용됐다. 대신 `--ephemeral`이 이어가기를 막아 기존 호출의 기록 정책이 바뀌었다.
- 다음에 바꿀 것: 외부 CLI 기능을 더할 때는 코드 전에 실측 표부터 만든다 — 이번에 설계(옵션 위치·ephemeral 제거·ID 유지)가 전부 실측에서 나왔다.

## 정본 반영

| 정본 | 반영 |
|---|---|
| [docs/AGENT-CALL.md](../../docs/AGENT-CALL.md) | 반영 — Codex `-p` 이어가기 |
| 브레인 | 반영 — [pace agent 호출 함정](../../.pace/brain/pages/synthesis/pace-agent-호출-함정-실측.md) 8번 |
| [BL261129_04](../../backlogs/BL261129_04_Windows_PC_실측_묶음/BACKLOG.md) | 반영 — 확인 목록 1행 |

## 지표

[지표 집계](METRICS.md) · [사건 로그](log.jsonl)
