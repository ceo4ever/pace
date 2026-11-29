**HANDOFF: P018 허브 PM | 기존 P001의 selector를 확인한 뒤 `start --launch` 1회 | `worker-start` 거절 원문과 PACE 호출부**

PM이 제공한 원문상 실패 지점은 **Orca가 `path:<temp>/app.wt/P001`을 workspace로 찾는 단계**다. 작업자는 시작되지 않았고 프로필 훅과 lead 수신은 아직 미검증이다. PACE는 `worker-start`에 `path:${worktree}`를 전달한다. 이번 읽기 전용 `orca repo list --json`은 샌드박스에서 `runtime_access_denied (EPERM)`로 막혀, 등록 누락과 P009형 경로 별칭 중 어느 쪽인지는 미확정이다. [PACE 호출부](/Volumes/Data/AiStudio/workspace/pace/src/project/harness.ts:751)

1. **먼저 읽기 전용으로 구분한다.** 호출 PM의 같은 Orca 환경에서 `repo list`와 해당 repo의 `worktree list`를 보고, `worktree show`로 실패한 `path:`, `realpath`의 `path:`, 목록의 `id:`를 대조한다. 원래 경로만 실패하고 실경로·ID가 같은 P001을 가리키면 별칭이다. 이때는 PACE가 실경로를 전달하도록 시험 저장소의 물리 경로에서 실행한다. repo가 이미 있고 P001만 안 보이면 worktree 발견 문제로 좁히고 재등록·재시작은 보류한다.
2. **시험 repo 자체가 없을 때만 등록한다.** 임시 Git 저장소 루트 하나를 `repo add`한 뒤 PACE가 보낼 `path:`로 P001이 조회되는지 확인한다. 같은 격리 `PACE_HOME`과 source CLI로 기존 `project start P001 --agent claude --launch`를 한 번 실행한다. 조회가 여전히 실패하면 그 응답과 목록을 보존하고 멈춘다.
3. **같은 세션에서 검증한다.** 거절된 첫 시도는 작업자 0건이라는 음성 대조로 둔다. 재시도에서는 새 dispatch 한 건을 Claude 세션에 연결하고, 그 세션의 훅 출력에서 시험 프로필을, 수신 기록에서 기대한 lead 원문을 대조한다. 실제 작업자 종료를 확인한 뒤 이번에 추가한 repo만 `hide`하고, CLI로 삭제할 수 없어 남은 등록 ID와 경로를 보고한다.