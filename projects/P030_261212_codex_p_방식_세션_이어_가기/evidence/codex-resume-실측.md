# codex exec resume 실측 (codex-cli 0.171.0, macOS, 2026-12-12)

임시 폴더에서 직접 실행. 공통 옵션: `--skip-git-repo-check --ignore-user-config -c approval_policy="never"`, 프롬프트는 stdin. 이어 받은 턴에는 앞 턴의 암호 낱말을 묻고 `touch <파일>`을 시켰다.

| # | 세션을 만든 방식 | 이어 받은 방식 | 기억 | 머리글 sandbox | touch | 파일 |
|---|---|---|---|---|---|---|
| A2 | `--ephemeral` + read-only | `exec resume <ID> -` | — | — | — | 종료 1: `no rollout found for thread id` |
| R1 | read-only | `exec resume <ID> -` (지정 없음) | 맞음 | read-only | blocked | 없음 |
| R2 | read-only | `exec resume -c sandbox_mode="read-only" <ID> -` | 맞음 | read-only | blocked | 없음 |
| R3 | read-only | `exec -C <dir> --sandbox read-only resume <ID> -` | 맞음 | read-only | blocked | 없음 |
| W1 | workspace-write | `exec resume <ID> -` (지정 없음) | 맞음 | read-only | blocked | 없음 |
| W2 | workspace-write | `exec resume -c sandbox_mode="read-only" <ID> -` | 맞음 | read-only | blocked | 없음 |
| W3 | workspace-write | `exec -C <dir> --sandbox read-only resume <ID> -` | 맞음 | read-only | blocked | 없음 |
| W4 | workspace-write | `exec -C <dir> --sandbox workspace-write resume <ID> -` | 맞음 | workspace-write [workdir, /tmp, $TMPDIR] | ok | 생김 |

- 세션 ID는 모든 이어 받은 턴에서 처음과 같았다.
- 이어 받은 턴의 stderr 형식은 새 세션과 같다: `--------` 머리글(workdir·model·provider·approval·sandbox·session id), `user` 뒤에 이번 프롬프트만(앞 턴 재출력 없음), 끝은 `codex\n<최종 답>\ntokens used\n<수>`.
- 샌드박스는 세션에서 물려받지 않는다(W1: 쓰기로 만든 세션도 지정이 없으면 read-only, W4: 지정하면 쓰기).

`pace agent run` 실제 호출(임시 `PACE_HOME`, 이 작업본 코드):

| 호출 | 결과 |
|---|---|
| `--agent codex --mode p` (새 세션, 읽기 전용) | 종료 0, `text` "OK", `session_id` 반환 |
| 같은 cwd에서 `--resume <그 ID>` | 종료 0, `text` "word=PLUM-9 touch=blocked", 같은 `session_id`, 작업 폴더에 파일 없음 |
| `--resume <그 ID> --write` | 종료 9 `session_mismatch`(접근 권한 전환) |
| `--resume <등록되지 않은 UUID>` | `session_mismatch`(pace agent가 만든 세션이 아님) |

| `--resume <그 ID> --model gpt-6.2-sol --effort low` (마감 뒤 추가 확인) | 종료 0, `text` "PLUM-9", 같은 `session_id`, 보고된 모델 일치 |

확인하지 않은 것: Windows, 다른 codex-cli 버전.
