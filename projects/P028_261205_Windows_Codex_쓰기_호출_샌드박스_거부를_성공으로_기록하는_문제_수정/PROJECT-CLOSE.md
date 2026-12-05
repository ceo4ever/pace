# P028 Windows Codex 쓰기 호출 샌드박스 거부를 성공으로 기록하는 문제 수정 — 마감

- 프로젝트: [PROJECT.md](PROJECT.md) · 마감: 2026-12-05

## 기준 대조

| # | 결과 | 증거 |
|---|---|---|
| P-1 | 통과 | 재현(수정 전 인자, codex-cli 0.172.0, Windows 11): `codex exec … --sandbox workspace-write -c windows.sandbox="unelevated"` → 종료 0, 최종 답 "The shell command was blocked by the Windows sandbox…", stderr에 `refusing to run unsandboxed` router ERROR 2줄, 파일 없음. 수정 뒤 실기: 임시 PACE_HOME·`%TEMP%` 밖 임시 git 저장소에서 `PACE_HOME=<임시> ./bin/pace.ts agent run --agent codex --mode p --write --cwd <저장소> --prompt-file <made.txt 만들기 지시>` → 종료 0, `stop_reason: completed`, `made.txt` 내용 `done` 생성. 최종 판정 코드(190f5ed1)에서 새 임시 저장소로 다시 실기 → 같은 결과(completed, `made.txt`=done, 판정에 걸리지 않음). 단위 시험 `codex: Windows 읽기 전용은 unelevated…, 쓰기는 elevated…`(test/agent-p.test.ts) |
| P-2 | 통과 | 실기(같은 저장소, 읽기 전용 `pace agent run --agent codex --mode p`): 파일 읽기 성공(첫 줄 그대로 보고), `ro.txt` 쓰기는 PowerShell access denied로 생기지 않음, enforcement에 `(Windows unelevated sandbox)`. 기존 읽기 전용 시험(머리글 sandbox 재확인) 통과 |
| P-3 | 통과 | 단위 시험 `codex: 샌드박스가 명령 실행을 거부한 호출은 실패로 끝나고 원장에 completed로 남지 않는다` — 네 모양(요청자 관측: 최종 답 전체가 오류 원문 + 로그 줄 / 로그 없이 최종 답만 / 오류 여러 줄 최종 답 / 이 PC 관측: 자연어 답 + 이번 실행 시각 router ERROR 줄). 실경로(190f5ed1): 일회용 스크립트로 쓰기 인자만 수정 전(unelevated)으로 되돌려 `runAgent`+observe로 실제 Codex를 부름 → `agent_failed`("codex 샌드박스가 명령 실행을 거부했다…split writable root sets…"), observe error `agent_failed`, `observedAgentCall` status `failed`, 파일 미생성. 실제 재현 원본(stdout·stderr)을 판정 함수에 넣어 실행 시각 안이면 거부, 밖이면 아님을 확인 모두 `agent_failed`, observe 시도의 error `agent_failed`, `observedAgentCall` 원장 행 status `failed`. 판정 줄을 끈 변이에서 이 시험이 실패함을 확인 |
| P-4 | 통과(허브 결정 한계 포함) | 단위 시험 `codex: 거부 오류를 인용만 한 정상 답은 성공` — 최종 답 중간 인용, 오류로 시작해 `}`로 끝나는 답, 한 줄 안 오류+설명+오류, 프롬프트 인용(직전 1초 시각 포함), 명령 출력에 실린 지난 시각 로그 줄 모두 `completed`·원장 status `completed`. 초 단위 시각 줄은 근거로 삼지 않음. **한계**: 이 호출의 실행 구간(감시자 준비·정리 포함)에 다른 Codex 호출이 낸 거부 로그 줄이 명령 출력·답에 실리면 거부(거짓 실패)로 판정한다 — 텍스트 stderr로는 가를 신호가 없다. 허브가 2026-12-05 이 한계를 수용했고 PROJECT.md P-4에 적었다. 실경로 증거: 거부 오류 원문이 든 diff를 읽은 Codex 검토자 호출 2회가 `completed`로 돌아옴 |
| P-5 | 마감 검사 결과로 판정 | 허브 결정(P025 선례)으로 WSL(Ubuntu) 격리 저장소에서 정규 `pace project finish P028` — 결과는 마감 영수증과 gate 사건. Windows에서는 보안 검사 통과, 전체 검사는 선행 실패 8건(아래 남은 일, 모두 P028 미변경 파일이며 main `ad3dd2ca`에서 재현)으로 실패 |

검토: Codex `pace-reviewer`(교차 제공자) 2회 — 1차 fail blocking 2(오류로 시작해 `}`로 끝나는 답, 같은 시간대 다른 호출 인용), 재검토 fail blocking 2(한 줄 안 오류+설명+오류, 실행 구간이 감시자 준비·정리 포함). 오류 경계 지적은 모두 고쳤고, 다른 호출 인용은 같은 부류가 세 번째로 돌아와 건별 수정을 멈추고 한계로 기록했다. Claude `pace-tester` 1회 pass blocking 0 should_fix 3(두 줄 오류 답 누락·초 단위 시각 판정·중첩 명령 인용) — 앞 둘은 고치고 셋째는 같은 한계.

Windows 전용 근거와 대상 SHA: `test/agent-p.test.ts` 전체 통과(최종 판정 코드 `190f5ed1`, Windows 11·Node 26.13·codex-cli 0.172.0). P-1 실기는 `82bdf06d` 이전 인자 수정본과 `190f5ed1`에서 두 번, P-2 실기는 `82bdf06d` 이전(판정 코드 추가 전, 읽기 전용 인자는 이후 불변), P-3 실경로는 `190f5ed1`. 이후 커밋은 문서·마감 근거뿐이다.

판정 범위를 좁힌 근거: 실기에서 최종 답은 자연어였고 거부 원문은 stderr의 router ERROR 줄에만 있었다. 그런데 stderr에는 프롬프트·명령 출력·답이 그대로 실려 인용된 로그 줄도 줄 머리에 나온다(실기 확인). 그래서 codex가 낸 오류 두 모양 — 최종 답 전체가 거부 오류, 또는 이번 실행 시각(±2초) 안의 router ERROR 줄 — 만 근거로 삼았다. "명령이 하나도 실행되지 않으면 실패" 같은 추론 판정은 넣지 않았다.

## 보안

- 읽기 전용 경로는 바뀌지 않았다(unelevated + read-only + `--ignore-user-config` + approval never + 머리글 sandbox 재확인). 쓰기 호출도 샌드박스를 끄는 길을 만들지 않았다 — elevated 샌드박스 실기에서 `.git` 쓰기와 작업 폴더 밖(`%TEMP%` 밖) 쓰기는 access denied, 작업 폴더와 TEMP 쓰기만 허용.
- 마감 검사 결과: 마감 gate 사건 참조. 비밀 검사(`node scripts/secret-scan.ts`)는 구현 커밋 전 통과.

## 남은 일

- **elevated 미준비 PC**: elevated 샌드박스는 Codex의 관리자 1회 준비가 필요하다. 이 PC는 사용자 설정이 elevated라 준비돼 있었다. 미준비 PC에서 쓰기 호출이 어떻게 끝나는지는 실기하지 못했다 [추정: 바이너리에 "Windows sandbox setup is missing or out of date; rerun the sandbox setup with elevation" 등 문구가 있다]. 그 오류가 `refusing to run unsandboxed`가 아니면 이번 판정에 걸리지 않을 수 있다. 다음 Windows PC 실측(메모리 `windows-pc에서-확인-목록-돌리기`)에서 확인할 것.
- **후속 백로그 후보(발의는 허브)**: P-4 한계의 확실한 해법으로 `codex exec --json`(이벤트는 stdout, stderr는 로그만) 전환. 인용과 실제 로그를 가를 수 있을 것으로 본다 [추정]. 모델·sandbox 머리글 판독과 완료 판정을 다시 짜야 한다.
- **Windows 선행 실패 8건(고치지 않음, 허브 결정)**: 이 PC(Windows 11, Node 26.13, PowerShell에서 `PACE_SKIP_BROWSER_E2E=1`)의 전체 검사 1378개 중 — `test/team-metrics.test.ts`: "R78 검사 Git tree의 기준 브랜치 원문 보호를 대조한다" (introduced·already-present·public) 3건, "R25 집계에 읽힌 ignored TASK-CLOSE는 검사 후보에 포함되어야 한다", "main 직접 마감은 staged 삭제와 이름 변경을 커밋하고 숨긴 외부 수정을 보존한다"(뒤 둘은 단독 실행 통과·동시 실행에서 실패); `test/test-runner.test.ts`: "test signals: changed stays selective after recording and a dirty project can use an explicit file", "test signals: a file skipped by stopEarly preserves its streak and timeout is unverified"; `test/windows-watchdog.test.ts`: "Windows 감시자 준비 실패는 에이전트 생성 전에 종료한다"(Node 26 난수원, BL261130_03). Git Bash에서는 같은 파일의 "Windows 부모 신원…"도 실행 정책으로 실패.
- **WSL 정규 finish 시도 기록(허브 결정: 전체 검사 개선 제안의 근거, 불안정 시험은 고치지 않음)**: WSL Ubuntu 격리 클론(`/tmp/pace-p028-*`, `pace`·`pace.wt/P028` 배치), `PACE_SKIP_BROWSER_E2E=1`·임시 `PACE_HOME`. 회당 소요는 클론·`npm ci` 약 1분 + finish 약 5분(전체 시험 225~268초). 보안 검사는 매번 통과.
  1. Node 24.12.0(P025가 받아 둔 배포본), 기본 PATH — 시험 임시 저장소의 commit 훅이 WSL PATH에 섞인 Windows 설치본 `/mnt/c/Users/storelink/.pace/bin/pace`를 불러 `MODULE_NOT_FOUND C:/Users/storelink/.pace/app/bin/pace.ts`(보인 실패: "R81·R82 ignored 태스크 증거는 마감 후보에 들어가지 않고 보존된다", 전체 목록은 출력 잘림). **조정 1**: PATH를 Linux 기본 경로와 Node만으로 제한.
  2. 조정 1 — 실패 2: "done: 상태·백로그·커밋 칸을 맞추고 고칠 수 없는 문서 형식을 알린다", "main 직접 마감 실패는 동시에 바뀐 프로젝트 초안과 스테이징을 보존한다 (staged=true)" — 시험이 사용자 전역 git `core.quotepath=false`를 가정해 기본 설정에서 한글 경로가 이스케이프됨. **조정 2**: `core.quotepath=false`.
  3. 조정 1 + `GIT_CONFIG_GLOBAL` 임시 파일 — 실패 2: "git 준비 재사용: 원본 전용 HOME과 복사본별 Git 문맥을 보존한다"(GIT_CONFIG_GLOBAL이 시험의 HOME 기반 설정을 덮음), "done: …"(Node 24.12의 `rmSync`가 디렉터리를 가리키는 링크에서 EISDIR). **조정 3**: Node를 Windows와 같은 v26.13.0 공식 Linux 배포본(SHA256 대조)으로, 조정 2는 임시 HOME의 `.gitconfig`로.
  4. 조정 1·2(HOME)·3 — 전체 1380 중 실패 1: `test/telegram-flow.test.ts`(파일 단위), 단독 2회 통과.
  5. 같은 조건 재실행 — 전체 1379 중 실패 1: "S-29 동시에 여러 번 기동해도 정확히 하나만 남는다"(`test/daemon-process.test.ts`), 단독 2회 통과. 4·5차는 동시 실행에서만 나는 불안정 실패로 본다.
- **ACP 경로(codex-acp)**: 이번에 실기하지 않았다. 범위 밖으로 남긴다.
- **설치본 반영**: `~/.pace` 설치본은 main 병합 뒤 `scripts/install.*` 재실행으로 반영된다(허브 몫). 요청 저장소(fin-link) 허브에 수정 반영 시점을 알리는 것도 허브 몫.
- **저장소 밖 실험 잔여물(허브 판단으로 정리)**: `C:\Users\storelink\p028-probe\`(실기용 임시 저장소·원본 raw), `%TEMP%\pace-tmp-probe.txt`·`%TEMP%\pace-tmp-probe2.txt`(elevated TEMP 쓰기 확인용). 테스터 잔여물: `%TEMP%p028t-*`(가짜 codex), scratchpad의 `snapA`·`snapB`·`p028t`. 워크트리에서는 저장소 밖 삭제를 하지 않았다.

## 회고

- 예상과 달랐던 것: 요청자 관측은 "최종 답 = 오류 원문"이었지만 같은 버전 이 PC에서는 최종 답이 자연어 요약이었다. 최종 답만 보는 판정이었다면 실제 사고 모양을 놓쳤다.
- 예상과 달랐던 것 2: codex 텍스트 모드 stderr가 명령 출력까지 그대로 싣는다. 문구 기반 판정은 실행 시각 같은 구조 신호와 함께 써야 과차단을 피한다.
- 다음에 바꿀 것: 외부 CLI 출력 판정은 단위 시험의 가짜 출력보다 실기 원본을 먼저 보고 모양을 정한다.

## 정본 반영

| 정본 | 반영 |
|---|---|
| [docs/AGENT-CALL.md](../../docs/AGENT-CALL.md) | 반영 — Windows Codex `-p` 샌드박스 선택(읽기 unelevated·쓰기 elevated)과 거부 판정의 근거·한계 |
| 브레인 | 반영 — [pace agent 호출 함정](../../.pace/brain/pages/synthesis/pace-agent-호출-함정-실측.md) 6·7항(unelevated 쓰기 거부, stderr echo와 시각 판정). [검토 반복 실패 하네스](../../.pace/brain/pages/concept/검토-반복-실패-하네스.md)는 근거 문서(AGENT-CALL)가 바뀌었지만 바뀐 문단이 그 주장과 무관해 해당 없음 |

## 지표

[지표 집계](METRICS.md) · [사건 로그](log.jsonl)

검토 3회(Codex 검토자 2·Claude 테스터 1)에서 같은 부류(인용을 거부로 오판) 지적이 세 번 돌아와 한계로 끊었다. 마감 검사는 이 PC의 선행 실패로 막혔다(사건 로그).
