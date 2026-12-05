# P028 Windows Codex 쓰기 호출 샌드박스 거부를 성공으로 기록하는 문제 수정

- 상태: 완료
- 규모: 작은 프로젝트(태스크 없음)
- 출처: 대화 2026-12-05
- 브랜치: `project/P028` · worktree: `../pace.wt/P028/`
- 작업자: claude
- 작업자 역할: pace-project-lead <!-- 팀 구성원 이름 하나. 생략하면 역할 없음. 도구는 위 작업자 줄/--agent로 고른다 -->
- 시작: 2026-12-05

## 목적

Windows에서 `pace agent run --agent codex --mode p --write`가 실제로 명령을 실행하고, Codex가 샌드박스 거부로 아무 일도 못 했을 때는 호출 원장에 성공(completed)으로 남지 않게 한다. 다른 저장소 허브(fin-link P098)가 builder 두 건을 30초 만에 "completed"로 기록받고 구현이 시작되지 않은 사고의 재발을 막는다 — 호출 결과를 믿고 다음 단계로 넘어가는 허브가 거짓 성공에 속지 않게 한다.

## 재료

- 요청: fin-link 허브가 owner 지시(2026-12-05)로 보낸 수정 요청(Orca 조정 메시지). 재현 환경 PACE 0.1.8, codex-cli 0.172.0, Windows 11.
- 증상(요청자 실측, 허브는 재실행하지 않음): 쓰기 호출의 최종 답이 `exec_command failed: CreateProcess { message: "UnsupportedOperation(\"windows unelevated restricted-token sandbox cannot enforce split writable root sets directly; refusing to run unsandboxed\")" }`인데 is_error false · stop_reason completed. 같은 codex exec 인자에서 `windows.sandbox="elevated"`만 바꾸면 정상, read-only는 unelevated에서도 정상. 메인 저장소·git worktree 동일.
- 원인(허브가 코드에서 확인): `src/agent/p-executor.ts`의 `codexWindowsSandbox()`가 win32에서 접근 모드와 무관하게 `windows.sandbox="unelevated"`를 붙이고, `codexP.build`가 `--ignore-user-config`와 함께 쓰기 호출에도 넣는다. `codexP.parse`는 끝 표지만 맞으면 isError false · completed를 돌려준다.
- 기존 결정: unelevated는 read-only에서 셸이 "blocked by policy"로 막히는 것을 풀려고 넣었다(codex-cli 0.168.0 실측 2026-11-16, 같은 파일 주석 · `test/agent-p.test.ts` 255행 부근).
- 적용 문서: `docs/AGENT-CALL.md`(`src/agent/**`), 브레인 `pace-agent-호출-함정-실측`.
- 모르는 것: elevated 샌드박스가 준비(관리자 1회 설정)되지 않은 PC에서 쓰기 호출이 어떻게 실패하는지 — 이 PC는 사용자 설정이 elevated라 준비된 것으로 보인다 [추정]. ACP 경로(codex-acp)에 같은 문제가 있는지.

- 브레인: `.pacerainpagessynthesispace-agent-호출-함정-실측.md` — codex exec 읽기 전용 강제·호출 함정 실측

## 기준

| # | 완료 정의 | 확인 방법 |
|---|---|---|
| P-1 | Windows에서 Codex `-p` 쓰기 호출은 항상 작업 폴더 안에 실제로 파일을 쓴다 | 이 PC에서 임시 PACE_HOME·임시 git 저장소로 `pace agent run --agent codex --mode p --write`를 실제 실행해 지시한 파일이 생겼는지 본다(실기 1회, 명령·결과를 PROJECT-CLOSE에) + 인자 구성 단위 시험 |
| P-2 | Windows에서 Codex 읽기 전용 호출은 항상 파일을 읽을 수 있고 쓰지 못한다(기존 보장 유지) | 기존 시험 통과 + 이 PC에서 읽기 전용 실기 1회: 읽기 성공, 쓰기 지시는 파일이 안 생김 |
| P-3 | Codex가 샌드박스 거부로 명령을 실행하지 못한 호출은 항상 실패로 판정되어 원장에 completed로 남지 않는다 | 요청의 오류 원문을 최종 답으로 주는 가짜 codex로 단위 시험: 오류로 끝나고 원장 기록이 성공이 아님 |
| P-4 | 정상 답에 오류 문구가 인용만 된 호출은 항상 성공으로 남는다(과차단 없음). 한계(허브 결정 2026-12-05): 이 호출의 실행 구간에 다른 Codex 호출이 낸 거부 로그 줄이 출력·답에 실린 경우는 거짓 실패가 될 수 있다 | 오류 문구를 본문 중간에 인용한 정상 답 단위 시험 |
| P-5 | 검사는 항상 통과한다 | `pace test changed`, 마감 때 전체 검사 — Orca 안에서는 PACE_SKIP_BROWSER_E2E=1 |

## 넘지 않을 선

- 읽기 전용 호출의 쓰기 차단을 약하게 만들지 않는다. 쓰기 호출이라도 샌드박스 없이(danger-full-access·bypass) 돌리는 길을 만들지 않는다 — elevated로도 안 되면 실패로 알린다.
- `--ignore-user-config`를 풀지 않는다(사용자 auto_review가 쓰기를 승인하는 것을 막는 장치).
- 실패 판정은 Codex 최종 답 전체가 거부 오류인 경우처럼 좁게 잡는다 — "쓰기 요청인데 명령이 하나도 실행되지 않으면 실패" 같은 넓은 추론 판정은 정상 답(편집 불필요 판단)을 실패로 만들 수 있으니, 넣으려면 근거와 함께 허브에 올린다.
- 범위는 Codex `-p` 실행기와 그 시험·문서(`docs/AGENT-CALL.md`·브레인)다. ACP 경로는 같은 문제가 실기로 확인될 때만 포함하고, 아니면 PROJECT-CLOSE 남은 일에 적는다.
- 구판 호환 장치를 만들지 않는다. 실기 검증은 임시 PACE_HOME·임시 저장소에서만 한다. 설치(`scripts/install.*`)·푸시는 하지 않는다.

## 태스크

| T | 이름 | 상태 | 커밋 |
|---|---|---|---|

## 결정·진행 메모

| 작성일시 | 내용 |
|---|---|
| 2026-12-05 18:17 | 정의 작성. 작업자를 claude로 정함 — 이 PC에서 Codex 쓰기 호출이 바로 이 결함으로 동작하지 않는다(허브 판단) |
| 2026-12-05 18:42 | (자체 판단) 쓰기 호출은 windows.sandbox=elevated, 읽기 전용은 unelevated 유지 — 실측(0.172.0): unelevated 쓰기는 split writable root sets 거부, elevated는 작업 폴더·TEMP 쓰기 성공·.git·밖 거부. unelevated에서 tmp 루트를 빼는 안은 TEMP 쓰기가 막혀 시험을 돌리는 쓰기 작업에 불리해 버림 |
| 2026-12-05 18:42 | (자체 판단) 거부 판정 근거를 codex가 낸 오류 두 모양으로 한정: 최종 답 전체가 거부 오류, 또는 이번 실행 시각 안의 router ERROR 로그 줄. 실측에서 최종 답은 자연어였고 거부 원문은 stderr에만 있었으며, 명령 출력·프롬프트·답 인용도 stderr 줄 머리에 실려 시각으로 인용을 가름. 바이너리에서만 본 setup 문구는 넣지 않음 |
| 2026-12-05 18:42 | (자체 판단) PAdapter.parse에 실행 시각(run) 인자 추가 — 실행기가 시작·종료 시각을 넘겨 codex 거부 로그 줄의 시각을 대조 |
| 2026-12-05 19:06 | (자체 판단) 검토 지적 1은 최종 답 판정을 오류 한 건 한 줄 모양으로 좁혀 고침. 지적 2는 시각 창 여유를 없애 프롬프트·직전 실행 인용을 막고, 실행 중 병렬 호출 로그 인용은 한계로 기록(거짓 실패 방향, 확실한 해법 exec --json은 범위 밖) — P-4 축소라 허브에 올림 |
| 2026-12-05 19:13 | (자체 판단) 테스터 지적 2(오류 두 줄 최종 답 누락)는 비어 있지 않은 줄이 모두 오류 한 건이면 거부로, 지적 3(초 단위 시각 판정이 우연)은 소수 초 필수로 고침 |
| 2026-12-05 19:13 | (자체 판단) 같은 부류 재지적(실행 중 생생한 거부 줄 인용, 검토자 2·테스터 4): 한계를 기록하고 끝내기로 정함 — 텍스트 stderr로 가를 신호가 없고, 오판은 거짓 실패 방향, 확실한 해법은 exec --json 전환(범위 밖). P-4 '항상'의 축소라 허브 결정 필요 |
| 2026-12-05 19:16 | (자체 판단) 재검토 1은 오류 본문을 따옴표 없는 한 줄로 좁혀 고침. 2는 같은 부류 세 번째라 건별 수정을 멈추고 한계 문구를 실제 구간(감시자 준비·정리 포함)으로 정정 — P-4 축소는 허브 결정으로 올림 |
| 2026-12-05 20:25 | (main 판단) 허브 결정: 마감은 WSL(Ubuntu) 격리 저장소의 정규 finish — P025 선례(캡틴 결정 2026-11-30)를 같은 사유에 적용, 보안 검사 생략 없음, Windows 선행 실패 8건은 고치지 않고 남은 일에 기록 |
| 2026-12-05 20:42 | (자체 판단) WSL 3차 실패(임시 전역 git 설정이 git 준비 재사용 시험을 깸, Node 24.12 rmSync가 디렉터리 링크 삭제 실패). 같은 부류 세 번째라 건별 대응을 멈추고 환경을 한 번에 맞춤: Windows와 같은 Node v26.13.0 Linux 공식 배포본(SHA256 대조)과 임시 HOME의 .gitconfig. 이번에도 실패하면 허브에 올림 |
| 2026-12-05 22:25 | (main 판단) 병합 전 교차 검토(Codex) fail blocking 1: 답이 거부 오류 한 줄뿐이면 거부로 판정. 고치지 않고 병합 — 같은 부류 네 번째, 텍스트 출력으로 못 가름, 보안 아님. 해법 exec --json은 후속 백로그 |

