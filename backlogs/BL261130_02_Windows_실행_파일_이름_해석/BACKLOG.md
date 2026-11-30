# BL261130_02 Windows 실행 파일 이름 해석

- 상태: 대기
- 작성: 2026-11-30
- 프로젝트 기준 경로: projects/

<!-- 개발 업무의 예시 형식. 형식·추적 정본: pace-project-dev의 references/document-shape.md. -->

## 목표

Windows에서 PACE가 이름만으로 띄우는 자식 프로그램(`git`, `python`, `orca` 등)이 작업 폴더에 놓인 같은 이름의 실행 파일로 바뀌지 않게 한다.

- **상위 목적**: 남의 저장소를 열기만 해도 그 저장소 안의 `git.exe`가 boot 훅이나 `pace` 명령에서 실행될 수 있다. 되돌릴 수 없는 일(임의 코드 실행)이라 도구가 막아야 할 곳이다([원칙: Minimal harness](../../docs/PRINCIPLES.md#principles-owner)).
- **출처**: owner 결정 2026-11-30. BL261129_04 4행(Windows Git 명령 탐색 경계)에서 떼어 냈다. 다른 건과 묶지 않고 단독으로 먼저 착수한다.
- **재료**: [BL261129_04](../BL261129_04_Windows_PC_실측_묶음/BACKLOG.md)의 결정·기록, 원래 메모리 원문([evidence](../BL261129_04_Windows_PC_실측_묶음/evidence/windows-items-from-memory-2026-11-29.md)의 "Windows Git 명령 탐색 경계 검토").

### 재현 (2026-11-30, 이 저장소의 Windows 11 PC, Node 26.13, main 99243a7)

1. 임시 폴더에 가짜 `git.exe`(`C:\Windows\System32\hostname.exe` 복사본)를 둔다.
2. `NoDefaultCurrentDirectoryInExePath`를 지운 환경에서 `spawnSync('git', [], { cwd: <그 폴더> })`를 실행한다. 결과로 가짜가 실행돼 컴퓨터 이름을 출력하고 종료 코드 0을 낸다. 프로세스 작업 폴더가 다른 곳이고 `options.cwd`만 그 폴더여도 같다.
3. 같은 조건에서 `NoDefaultCurrentDirectoryInExePath=1`이면 실제 Git(`git version 2.53.0.windows.2`)이 실행된다.
4. 이 변수는 Claude Code 셸에만 =1로 있다. 사용자·기기 범위에는 없다(PowerShell `[Environment]::GetEnvironmentVariable(..., "User"/"Machine")` 결과 빈 값). `src`·`scripts`·`bin` 어디에서도 설정하지 않는다. 그래서 다른 호스트(Codex·Cursor·Antigravity)의 훅, daemon, 사용자가 직접 실행한 `pace`는 노출된다(추정: 호스트별 환경은 보지 않았다).

### 현재 main에서 이름으로 실행하는 곳 (99243a7)

- 문자열 이름으로 바로 실행: `git` 30곳(`src/project/*` 13, `src/cli.ts` 4, `src/team/worker-role.ts` 4, `src/agent/snapshot.ts` 2 등 20개 파일), 그리고 `where`·`ps`·`lsof`·`ss`·`netstat` 각 1곳.
- 변수로 실행: `src/test-runner/execute.ts:19`의 `python`(Windows), `src/project/harness.ts:628-634`의 `orcaCommand`. 후자는 `join(ORCA_CLI_BIN_DIR, "orca")`가 확장자가 없어 Windows에서 존재 확인에 실패하고 `"orca"` 이름 실행으로 떨어진다. 그 밖의 `powershell.exe`·`schtasks` 등은 BR01에서 목록을 확정한다.
- 재활용 후보: `src/agent/win-command.ts`의 `findExecutable`·`resolveWindowsCommand`. 이미 작업 폴더와 PATH의 상대 항목을 빼고 절대 PATH 항목에서만 찾는다. 지금은 `windows-job.ts`(에이전트 실행)에서만 쓴다.

## 정의

1. Windows에서 PACE가 띄우는 자식 실행 파일은 항상 절대 경로이거나, PATH의 절대 항목에서 찾은 것이다. 작업 폴더와 PATH의 상대 항목은 검색하지 않는다. 호출한 호스트의 환경 변수(`NoDefaultCurrentDirectoryInExePath`)가 있든 없든 마찬가지다.
2. macOS·Linux 동작은 바뀌지 않는다.
3. `pace boot`는 이 때문에 실패하더라도 종료 코드 0과 유효한 훅 형식을 낸다(`AGENTS.md`).

## 넘지 않을 선

- 새 검사·관문·lint를 만들지 않는다. 있는 해석기(`win-command.ts`)를 재활용하거나 고친다.
- 민감 경로(`docs/SECURITY.md` 민감 경로 표, `src/test-runner/` 포함)를 고치면 그 문서의 절차를 따른다.

## 선행과 충돌

- 선행 없음. 단독으로 먼저 착수한다(owner 결정 2026-11-30).
- 겹침: BL261130_01(테스트 정비, 대기)이 `src/test-runner`를 건드릴 수 있다. 이 백로그가 먼저 들어가면 그쪽이 main을 받아 맞춘다.

## 진행 현황

| 브리프 | 상태 | 선행 | 프로젝트 | 비고 |
|---|---|---|---|---|
| [BR01 이름 실행을 절대 경로로](BR01_이름_실행을_절대_경로로.md) | 대기 | — | — | 보안, 단독 선착수 |

## 결정·기록

<!-- 작성일시는 로컬 시각 YYYY-MM-DD HH:mm(프로젝트 결정·진행 메모와 같은 형식), 아래에 한 줄씩 덧붙인다. 끝난 백로그에는 브리프를 덧붙이지 않는다. 새 묶음은 새 백로그로 만든다. -->

| 작성일시 | 내용 |
|---|---|
| 2026-11-30 13:30 | 생성(백로그 기획자, 허브 위임). owner 승인 2026-11-30: BL261129_04 4행을 실측 완료로 보고 보안 코드 작업으로 분리, 다른 건과 묶지 않고 단독으로 먼저 착수한다. 재현과 대상 목록은 main 99243a7 기준이다. 해결 방식(공용 해석기 재활용, 자식 환경 변수 강제, 둘 다)은 팀이 정한다. |
