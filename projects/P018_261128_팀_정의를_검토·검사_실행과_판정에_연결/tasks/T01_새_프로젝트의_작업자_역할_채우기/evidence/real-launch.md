# S-5 실제 Orca launch 관측 (T-3)

임시 관측 저장소: 세션 스크래치패드의 `launch/app`(Git 루트), worktree `launch/app.wt/P001`. start 명령은 격리 PACE_HOME(`launch/home`)과 source CLI(`pace.wt/P018/bin/pace.ts`)로 실행했다. lead 원본은 이 저장소의 `.pace/team/agents/pace-project-lead.md` 사본(정규화 SHA256 `1921891aabb9f761e5260b857f3531442b2c1a76a21e21288d3ba40416dc1f80`)을 커밋했다. 임시 PROJECT 목적·기준은 역할·프로필 수신 보고와 worker_done으로 한정했다.

## new가 쓴 칸 (1)

`./bin/pace.ts project new "launch-probe"` (종료 0) →

```
- 작업자 역할: pace-project-lead <!-- 팀 구성원 이름 하나. 생략하면 역할 없음. 도구는 위 작업자 줄/--agent로 고른다 -->
```

## 시도 기록 — 실패 시도는 분리해 둔다

| 시도 | 시각(UTC) | 결과 | start 사건 | 원인·조치 |
|---|---|---|---|---|
| 1 | 2026-11-28 14:25:43 | Orca `selector_not_found: No workspace matches --worktree path:<임시>/app.wt/P001. Nothing was started; no effects were applied.` | `launch failed`, `settingsStatus: rejected`, `teamMetricsVersion: 1` | 임시 저장소가 Orca 미등록(realpath 동일·별칭 아님, `repo list` 0건, `worktree show` selector_not_found). 허브 결정(main 판단)으로 이 시험 저장소만 `orca repo add --environment local` 등록 → `worktree show` ok |
| 2 | 2026-11-28 14:28:20 | `launch launched` → 작업자가 Claude Code 폴더 신뢰 프롬프트에서 대기, 10분 뒤 Orca `never-ready`로 dispatch 실패, brief 미입력 | `launch launched`, `settingsStatus: arguments`, `teamMetricsVersion: 1` | 작업자 Claude 설정의 신뢰 폴더 밖(스크래치패드). 사람 응답 필요(A-5) — 허브가 owner에게 알림, 응답 없이 기한 초과. 세션 응답·lead 읽기 관측 없음 |

| 3 | 2026-11-28 14:40:29 | owner가 시도 2의 작업자 터미널에서 폴더 신뢰를 직접 선택(허브 확인) → 허브 결정(main 판단)으로 원래 Orca task를 같은 준비된 터미널에서 1회 retry(`worker-start --task … --retry-of … --terminal …`) → brief 전달, 작업자 `worker_done` outcome succeeded, Orca dispatch 상태 `succeeded` | 새 start 사건 없음 — PACE 시작 지시·인자·측정은 시도 2의 start 사건과 그 task spec 그대로 | 아래 관측 (2)~(5)는 이 세션의 호스트 기록 |

시도 2의 start 사건(`launch launched`, `settingsStatus: arguments`, `data.teamMetricsVersion: 1`, `role.source: project`, `role.hash` = lead 지문)이 (1)의 측정 근거다. 시도 3은 Orca가 같은 task spec(PACE `workerSpec`)을 같은 worktree·터미널에 입력한 재시도다.

## 호스트 기록 관측 (같은 세션)

원문: 작업자 Claude 설정 루트(`~/.claude_platform_mkt`, 작업자 실행 별칭 `pmc`가 쓰는 루트)의 `projects/<임시 worktree 경로 인코딩>/<세션>.jsonl` 한 파일(세션 ID는 기록하지 않는다). 판독: `evidence/s5check.py`(읽기 전용) — 인자: transcript, 커밋된 lead 원문(`git show HEAD:.pace/team/agents/pace-project-lead.md`, 임시 저장소 main·worktree HEAD 동일 `cmp` 확인), 후보 PACE 홈 두 개.

| # | 관측 | 원문 위치(행) | 결과 |
|---|---|---|---|
| (2) | 시작 지시 첫 줄 | 10행 user 메시지의 `=== TASK ===` 다음 첫 줄 | `먼저 .pace/team/agents/pace-project-lead.md를 읽고 팀 구성원 pace-project-lead의 정의대로 일한다(… SHA256 1921891a…dc1f80)` — 경로·지문 일치 |
| (3) | SessionStart 훅 첨부 | 6행 `hook_success`(SessionStart:startup), 8행 `hook_additional_context`(hookEvent SessionStart) | 첫 줄 `[PACE-BOOT] 프로필: default`, `## SOUL`·`## USER` 절 있음. 실제 훅 홈 확인: 훅 명령은 `~/.pace/bin/pace boot --host claude`(PACE_HOME 지정 없음). 첨부 내용에 `~/.pace/profiles/default`의 SOUL.md·USER.md 본문 전체가 들어 있다(일치 true). start에 쓴 격리 홈에는 profiles가 없다(후보 null) — 훅은 격리 홈이 아니라 `~/.pace`를 썼다 |
| (4) | lead 읽기 성공 결과 한 건 | 51행 tool_use(Bash: `grep -c $'\\r' <lead>; cat <lead>`), 52행 연결 tool_result(성공) | 결과 = `0` 줄 + 커밋된 lead 원문 전체(3299바이트). 처음부터 끝까지 같다 — 호스트가 결과 끝 개행 하나만 잘랐다(`rstrip` 후 동일, 줄번호·재구성 없음). 같은 경로의 다른 결과 2건(지문 계산·디렉터리 목록)은 전체 원문이 아니어서 근거로 쓰지 않았다 |
| (5) | 짧은 시작 응답 | 36행 첫 응답 "…먼저 역할 정의 파일의 지문부터 확인할게요", 50행 "지문이 일치해요. 역할 정의를 읽을게요.", 92행 마지막 응답(748자) | 프로필 default 수신·역할 적재 보고. 자기 보고는 판정 근거로 쓰지 않고 (3)(4)를 근거로 한다 |

## 음성 대조 (같은 기록, `s5check.py`의 mask)

| mask | 남긴 것 | 결과 |
|---|---|---|
| `hook` — 8행 훅 첨부 내용을 가림 | 6행 훅 성공, 시작 지시, lead 결과, 응답 | 프로필 줄 null, 절 false, `~/.pace` 일치 false → **프로필 수신 미확인** |
| `lead` — 52행 결과를 `## 정체성` 제목과 본문 첫 문장만 남김 | 경로·지문·호출 성공·응답 | 원문 전체 결과 0건 → **정의 수신 미확인** |

## 종료와 정리

- 작업자 `worker_done`(outcome succeeded), Orca dispatch `succeeded` → `worker-release`로 작업자 터미널 닫음(`closed_agent_terminal`).
- 허브 결정대로 이번에 추가한 Orca repo(ID `ecc0111c-e952-4ed0-822a-baa0578bd520`, 경로 = 세션 스크래치패드 `launch/app`)만 `orca repo hide`(hiddenAt 기록). **hide는 등록 제거가 아니다 — 등록은 사용자 Orca 설정에 남는다.** Orca CLI에 제거 명령이 없어 정리는 사용자가 앱에서 한다.
- 이 관측 세션은 임시 저장소에 파일·커밋을 만들지 않았다고 보고했다(관측 대상 아님).
