# T02 역할 메모리 실제 전달

후보 `09a277f0ad2f49b50ecbb08e973d2855868759d2`. 임시 저장소와 임시 PACE_HOME을 썼다. 모든 표식은 테스트용이며 호출 지시에는 제목만 주었다. 하위 에이전트가 소스 파일을 열지 않고 받은 지시에서 답하도록 했다.

| 경로 | 실제 실행과 관측 |
|---|---|
| 역할 메모리 작성 | `pace memory add --role pace-backlog-planner --name '역할 전달 표식' --description '느티나무청동열쇠'` 및 두 호스트 동기화 성공 |
| 역할 지정 프로젝트 시작 | 작업본 CLI `project start P021 --no-launch --role pace-backlog-planner --agent codex` 종료 0. 수동 실행 지시에 같은 요약 포함 |
| PACE 직접 호출 | 작업본 CLI `agent run --agent codex --mode p --call-scope P021 --call-agent pace-backlog-planner` 종료 0. 답 `느티나무청동열쇠` |
| Claude 자체 호출 | 승인된 계정의 `claude -p --tools Agent`로 역할을 부름. 호스트의 Agent 실행과 답 `느티나무청동열쇠` 확인 |
| Codex 자체 호출 | 지속 Codex CLI의 `multi_agent_v2`와 임시 실행 인자 `agents.pace-backlog-planner.config_file`로 생성된 역할 파일을 지정. native `wait` 완료와 답 `느티나무청동열쇠` 확인. 기존 P020 워크트리에서는 실행 인자에 역할 파일을 지정하지 않고 `pace-implementer`의 초기 역할 기억을 실제로 반환받음 |
| 이미 생성물이 있는 저장소에서 갱신 | `memory update`로 같은 항목을 `단풍나무은빛창문`으로 갱신. `team sync --check --json`은 두 생성물 차이로 비정상 종료. `team sync` 뒤 차이 0개. 새 Claude·Codex 네이티브 세션 모두 갱신한 값 반환 |

임시 저장소의 Codex는 역할 정의를 명시하지 않았을 때 그 이름을 인식하지 못했다. 실행 인자로 기존에 생성된 파일을 지정했으며 사용자 신뢰 설정은 바꾸지 않았다. P020의 실제 자동 적재는 별도로 확인했다.
