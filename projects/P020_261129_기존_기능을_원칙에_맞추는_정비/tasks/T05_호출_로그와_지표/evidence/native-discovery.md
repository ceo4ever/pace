# Codex 자체 역할 호출의 관측

설치된 Codex CLI 0.171.0에서 기존 계정과 P020의 native `pace-implementer`를 사용했다. 동작 확인 지시에는 무해한 표식만 주었다. 정리한 결과에는 대화 본문이나 세션 식별자를 싣지 않았다.

| 실행 | 결과 |
|---|---|
| 격리 작업자의 Codex CLI | DNS 실패로 원격 모델 턴 시작 전 종료. 부모 `SessionStart`·`UserPromptSubmit`·`SessionEnd`는 관측 |
| 로컬 Codex 호스트의 자체 역할 호출 | `pace-implementer`가 지정된 표식을 돌려주고 종료. 기존 PACE 원장에서 대응하는 native 행 없음 |
| `codex --enable multi_agent_v2 exec --ephemeral --json --sandbox read-only` | 부모 턴은 종료 0. 하위 호출은 부모 rollout을 찾을 수 없어 실패 |
| `codex --enable multi_agent_v2 exec --json --sandbox read-only` | 종료 0. `wait` 협업 사건 뒤 하위 역할의 종료 응답을 받음 |

지속 세션의 로컬 기존 기록에는 부모와 자식의 `session_meta`가 있다. 자식 `source.subagent.thread_spawn`에서 `agent_role=pace-implementer`와 `parent_thread_id`를 관측했다. 자식의 `task_started`, `token_count`, `task_complete`는 각각 1건이었다. 부모에도 별도 토큰 이벤트가 있었다. 완료 이벤트는 시각과 소요 시간을, 토큰 이벤트는 사용량 정보를 갖고 있다.

직접 수집·기록은 아직 구현 전이다. 격리 저장소에서 기존 `recordAgentCall`에 합성 시작을 쓴 뒤 `pace project done`을 실행하고 같은 ID의 종료를 두 번 넣었을 때 시작·태스크가 유지되면서 기존 한 행의 상태·시간·토큰이 갱신되는 점은 확인했다. BR05의 짧은 수명, 마지막 태스크 완료보다 늦는 종료, 병렬 귀속은 구현 뒤 다시 실제로 확인한다.


## 연결 뒤 실제 Codex

임시 P001에서 Codex CLI 0.171.0 지속 native 호출을 새로 열었다. 첫 자식 턴이 중단되고 같은 루트에서 후속 턴이 시작됐다. 시작 시점의 T01을 실제 `project done P001 T01`로 닫은 뒤 호스트 완료가 들어왔으며 두 사건의 시각으로 순서를 대조했다.

기존 `agent call-hook --host codex`에 실제 로컬 롤아웃과 맞는 SubagentStart·SubagentStop·Stop·SessionEnd를 전달했다. T01에 중단 행 1건과 완료 행 1건이 기록됐다. 완료 행은 호스트 실행 24,436ms와 총 토큰 43,333을 담았다. 마지막 훅들을 반복한 뒤 원장은 바이트가 같은 두 행을 유지했다. 두 턴 연결 근거는 같은 자식의 root/parent 턴으로 제한했다.

Codex의 격리 임시 저장소 설정은 자동 훅 신뢰 대상이 아니어서 자동 실행은 관측하지 못했다. 훅 명령에 실제 메타데이터를 입력한 실행과 별도로, 자동 설치 설정·등록은 기존 설치 테스트로 확인한다. main 재설치 뒤 실제 자동 훅은 허브 실측에 인계한다. 임시 실행은 `/tmp/pace-p020.5MobP3fg/t05-late-second/observed.json`에 결과를 남겼다.
