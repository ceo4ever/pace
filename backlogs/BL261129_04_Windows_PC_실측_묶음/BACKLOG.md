# BL261129_04 Windows PC 실측 묶음

- 상태: 대기
- 작성: 2026-11-29
- 프로젝트 기준 경로: projects/

<!-- 개발 업무의 예시 형식. 형식·추적 정본: pace-project-dev의 references/document-shape.md. -->

## 목표

Windows PC가 있어야만 확인할 수 있는 일을 한곳에 모아, 그 PC를 쓸 때 한 번에 돌린다. 사람만 할 수 있는 일이라 프로젝트로 착수하지 않고 확인 목록으로 둔다.

- **상위 목적**: [PACE purpose and principles](../../docs/PRINCIPLES.md) — 사람만 할 수 있는 일은 모아서 한 번에 요청한다. 메모리는 배운 것을 두는 곳이고 밀린 일은 백로그에 둔다.
- **재료**: [메모리에서 옮긴 원문 14건](evidence/windows-items-from-memory-2026-11-29.md) (가장 오래된 것 2026-10-22).

## 확인 목록

| 항목 | 할 일 | 결과 |
|---|---|---|
| Windows 실제 ACP 세션 환경 검증 | Windows 실제 Claude ACP 세션에서 Git Bash 위치 환경과 요청 흐름을 검증한다. 전제: 어댑터 설치(`pace agent setup --install-adapters`, 현재 미설치), 로그인된 claude, 실제 외부 대화 | 부분 확인(2026-11-30): 어댑터 0.81.1 설치, `default` 체인(claude/acp) 생성. `pace agent run --agent claude --mode acp` 실제 대화 9회 중 7회 성공(initialize→session/new→set_mode→prompt, 읽기 전용에서 셸 도구 거절 확인), 설치 직후 첫 2회는 `ACP 오류 -32603: Internal error`로 실패했고 같은 명령 재실행은 성공 — 원인 미확인(BL261130_01이 적은 `agent-acp` agent_failed 간헐 실패와 같은 증상). Git Bash 위치: `CLAUDE_CODE_GIT_BASH_PATH` 없이 세션은 열리지만, 읽기 전용이 셸 도구를 막아 자식의 Bash 실행에 필요한지는 미확인 |
| 호스트 실사용 검증 | GUI 호스트(Cursor·Antigravity)와 Windows Claude·Codex 새 세션에서 첫 응답이 프로필·프로젝트 역할을 받았는지 본다. 함께 본다: (가) Orca 작업자가 CRLF 작업본(이 PC는 `core.autocrlf=true`)의 역할 원본을 정규화 지문으로 검증해 통과하는지(원시 SHA와 정규화 SHA가 다르다), (나) codex 작업자 터미널에서 `orca --version`이 되는지 | 미확인 |
| Canvas 미리보기 소유 Chrome 관찰 간헐 실패 | Windows 전체 검사에서 `test/intent-preview.test.ts`의 실제 렌더 시험이 'owned Chrome not observed'로 간헐 실패하는지 재현하고 감시자 관찰 방식의 원인을 확인한다([원문](../BL261124_01_검사_동시_실행_안정화와_선택_검사_지도/evidence/flaky-tests-from-memory-2026-11-29.md#canvas-미리보기-소유-chrome-관찰-간헐-실패)) | 미확인 |
| ACP 테스트 간헐 실패 | Windows 전체 검사에서 `test/agent-acp.test.ts`의 agent_failed 간헐 실패를 재현해 원인을 확인한다([원문](../BL261124_01_검사_동시_실행_안정화와_선택_검사_지도/evidence/flaky-tests-from-memory-2026-11-29.md#acp-테스트-간헐-실패)). 함께 본다: 위 "Windows 실제 ACP 세션 환경 검증"에서 설치 직후 첫 2회가 `ACP 오류 -32603`으로 실패한 것이 같은 원인인지 | 미확인 |
| Codex `-p` 이어가기 읽기 전용 | Windows에서 `codex exec --sandbox read-only -c windows.sandbox="unelevated" … resume <ID> -`로 이어 받은 턴의 머리글 sandbox가 `read-only`이고 쓰기가 막히는지 실측한다. 지켜지면 `src/agent/p-executor.ts` `codexP.build`의 win32 거부를 푼다(P030) | 미확인 |
| ACP 읽기 전용 자동 확인 | Windows에서 `pace agent run --agent claude --mode acp`(읽기 전용)의 표식 시험이 통과·거부를 바르게 내는지, 판정 기록(`PACE_HOME/agent-adapters/`)이 다른 OS 계정이 쓸 수 있는 곳에 있을 때 통과로 읽히지 않는지 실측한다. Windows는 실행 파일을 절대 경로로 고정하지 않고 기록 파일 권한(ACL)을 확인하지 않는다(P031) | 미확인 |

## 진행 현황

| 브리프 | 상태 | 선행 | 프로젝트 | 비고 |
|---|---|---|---|---|

## 결정·기록


| 작성일시 | 내용 |
|---|---|
| 2026-11-29 18:20 | 생성(허브). owner 결정 2026-11-29: 프로젝트 메모리에 쌓인 Windows 전용 14건을 확인 목록 하나로 묶고 메모리에서 뺀다. |
| 2026-11-30 13:30 | 확인 목록 정리(백로그 기획자 검토, owner 승인 2026-11-30). 14건을 main 99243a7과 이 Windows 11 PC에서 대조해 확인 목록을 2건(실제 ACP 세션, 호스트 실사용)으로 줄였다. 나머지 처리와 근거는 아래 줄에 있다. |
| 2026-11-30 13:30 | 제거: 설치 스크립트 미실행 검증(1행). 부모 강제 종료용 reaper가 이미 있고 이 PC에서 실기 통과했다. `node --test test/windows-watchdog.test.ts`에서 부모 강제 종료(:22), 감시자 사망(:63), 부모 정상 종료(:88), ACP(:105)가 통과했다. 같은 실행에서 시험 쪽 실패 2건이 새로 보여 BL261130_03으로 분리했다. |
| 2026-11-30 13:30 | 제거: 설치본 app 자가 교체 rename(3행). 이 PC에서 오늘 실제 교체가 성공했다. `~/.pace/install.json`에 0.1.8 원격 설치(2026-11-30T03:38Z, install.ps1 단계 폴더)가 있고 `app.new`·`app.old`가 남지 않았다(`src/setup/install.ts:397-422`). 단독 실험: 실행 중인 node가 있어도 rename은 성공하고, 다른 프로세스의 작업 폴더가 app 안에 있으면 EBUSY가 난다. |
| 2026-11-30 13:30 | 제거: daemon 초기 owner 확인 실패 관측(8행). "재발하면" 항목인데 Windows PC daemon은 owner가 제거했다(`pace daemon status`: running false). win32 코드 분기는 남아 있다(`src/daemon/autostart.ts`). Windows daemon을 다시 쓰면 idea로 다시 연다. |
| 2026-11-30 13:30 | 제거: 루트 교체 검사 skip(9행). 원인을 확정했다. 시험 훅(`src/daemon/telegram/fsworker-thread.ts:42`)이 파일을 연 채 루트를 rename하는데, Windows는 자식 파일 핸들이 열린 폴더의 rename을 EPERM으로 막는다(단독 실험으로 확인, 닫은 뒤에는 성공). 같은 공격이 OS 수준에서 막히므로 skip(`test/telegram-flow.test.ts:725`, 이 PC에서 재현)은 정상이다. |
| 2026-11-30 13:30 | 제거: Git 독립 릴리즈 설치 PS5.1(13행). PowerShell 5.1.26100에서 `test/install-windows-wrapper.test.ts` :160·:200·:218이 4/4 통과했고, 실제 원격 업데이트(0.1.8)도 이 PC에서 성공했다(3행 근거). 빈 홈 신규 설치와 사용자 PATH 레지스트리 반영은 따로 보지 않았다. |
| 2026-11-30 13:30 | 분리: Git 이름 실행 경계(4행)는 실측을 마쳤다. 재현됨(작업 폴더의 가짜 `git.exe`가 `NoDefaultCurrentDirectoryInExePath` 없이 실행된다). 보안 코드 작업으로 BL261130_02를 만들었고, owner 결정에 따라 단독으로 먼저 착수한다. orca 이름 실행(11행 관련)과 `python`도 거기서 다룬다. |
| 2026-11-30 13:30 | 분리: 감시 채널 인증 실패 테스트(5행)를 BL261130_03(Windows 감시자 시험 정비)에 1행의 발견과 묶었다. 대상은 daemon이 아니라 `src/agent/windows-job.ts`라 daemon 제거와 무관하게 남는다. |
| 2026-11-30 13:30 | 분리: 메모리 이름 장치명 예약(12행)은 실측을 마쳤다. 재현됨(`con` 등의 메모리가 만들어지고 `git add`가 실패한다). 메모리 issue `메모리-slug-장치명-예약`으로 옮겼다. 코드 작업은 어느 PC에서나 할 수 있다. |
| 2026-11-30 13:30 | 병합: 스킬 교체 EPERM(6행)은 같은 함수(`copySkill`)를 다루는 메모리 `설치-스킬-경로-경계-강화`에 합쳤다. 대시보드 잠금 복구(2행)는 같은 코드(`src/project/dashboard.ts:31-55`)를 다루는 메모리 `백로그-대시보드-잠금이-추적-파일-삭제-가능`에 합쳤다(이 PC NTFS 하드링크는 정상). 역할 지문 CRLF(10행)와 Orca 작업자 PATH(11행)는 호스트 실사용 행에 확인 항목으로 붙였다. |
| 2026-11-30 13:59 | 확인 목록에 Windows에서만 관측된 간헐 실패 2건(`intent-preview` 소유 Chrome 관찰, `agent-acp` agent_failed)을 더했다(백로그 기획자, 허브 위임). BL261130_01 정의 2와 BR02가 macOS에서 판정할 수 없어 이쪽으로 넘긴 것이다. 원문은 BL261124_01 간헐 실패 재료에 있다. |
| 2026-11-30 17:09 | 원격(Windows PC 세션 13:30 정리)과 로컬(13:59 간헐 실패 2건 추가)을 합쳤다(owner·허브 결정, 백로그 기획자). 대체 관계가 아니다. 13:30 정리의 "2건으로 줄였다"는 처음 14행에 대한 것이고, 13:59에 더한 2행은 BL261130_01 정의 2·BR02가 macOS에서 판정할 수 없어 넘긴 것이라 그대로 둔다. 확인 목록은 4행이다. ACP 간헐 실패 행은 ACP 세션 행의 `-32603` 관측과 같은 증상일 수 있어 서로 참조만 했다. 하나로 합칠지는 허브가 정한다. 13:30 줄의 BL261130_02는 Windows 실행 파일 이름 해석이다(로컬 장치 제거 백로그는 BL261130_04로 옮김). |
| 2026-12-12 08:40 | 확인 목록에 Codex `-p` 이어가기 읽기 전용 실측을 더했다(허브, P030). macOS에서만 실측해 Windows는 실행 전 거부로 두었다. |
| 2026-12-12 20:00 | 확인 목록에 ACP 읽기 전용 자동 확인 실측을 더했다(허브, P031). macOS에서만 실측했다. |
