# BL261130_03 Windows 감시자 시험 정비

- 상태: 대기
- 작성: 2026-11-30
- 프로젝트 기준 경로: projects/

<!-- 개발 업무의 예시 형식. 형식·추적 정본: pace-project-dev의 references/document-shape.md. -->

## 목표

`pace agent`의 Windows 감시자(`src/agent/windows-job.ts`, `windows-job.ps1`, `windows-supervisor.ts`) 시험이 이 Windows PC에서 모두 통과한다. 비어 있던 제어 채널 회귀 시험을 채우고, 실측으로 이미 확인된 회수 보장을 코드 표기에도 맞춘다.

- **상위 목적**: 문에서 도는 전체 검사가 실제 결함만 알린다. 지금은 Windows에서 시험 쪽 결함 2건 때문에 검사가 실패한다(아래 관측).
- **출처**: owner 결정 2026-11-30. BL261129_04 1행(설치 스크립트 미실행 검증)의 검토 중 발견한 것과 5행(감시 채널 인증 실패 테스트)을 묶었다.
- **재료**: [BL261129_04](../BL261129_04_Windows_PC_실측_묶음/BACKLOG.md)의 결정·기록, [메모리 원문](../BL261129_04_Windows_PC_실측_묶음/evidence/windows-items-from-memory-2026-11-29.md)의 "Windows 감시 채널 인증 실패 테스트".
- **실행 환경**: 시험은 Windows에서만 돈다(`skip: process.platform !== 'win32'`). 작성은 어디서나 할 수 있지만 검증은 Windows PC에서 한다.

### 관측 (2026-11-30, 이 저장소의 Windows 11 PC, Node 26.13, PowerShell 5.1, main 99243a7)

`node --test test/windows-watchdog.test.ts` 결과 6개 중 4개 통과, 2개 실패.

- 통과: 부모 강제 종료(:22), 감시자 자체 사망(:63), 부모 정상 종료(:88), ACP 부모 종료·시간 초과(:105). 자손은 회수되고 무관 프로세스는 보존됐다.
- 실패 1, `:13` 부모 신원 시험: `powershell.exe -File`을 `-ExecutionPolicy Bypass` 없이 실행해 `UnauthorizedAccess`(실행 정책)로 실패한다. 이 PC의 실행 정책은 모든 범위가 Undefined, 곧 Windows 클라이언트 기본값 Restricted다. 제품 쪽 `src/agent/windows-supervisor.ts:6`은 Bypass를 넘긴다. 그래서 시험 쪽 결함으로 본다.
- 실패 2, `:53` 감시자 준비 실패 시험: `SystemRoot`를 임시 폴더로 바꾼 뒤 `runProcess`가 `Error: error:1C8000BA:Provider routines::entropy source strength too weak`로 실패해 기대한 `/감시자 준비 실패/`와 맞지 않는다. 원인은 확인하지 않았다(추정: Node 26의 OpenSSL 난수원이 `SystemRoot`에 기대고, `windows-job.ts:38`의 `randomBytes`가 감시자보다 먼저 불린다).
- 제어 채널(`windows-job.ts:57-70`: nonce 인증, 2초 인증 제한, 두 번째 연결 거부)의 잘못된 인증·중복 연결 시험은 없다.
- `windows-job.ts:10`의 `cleanup: 'best-effort-unverified'` 표기는 위 4개 실측 통과와 어긋난다.

## 정의

1. 이 Windows PC에서 `test/windows-watchdog.test.ts`와 감시자 관련 시험은 항상 통과한다. 실행 정책이 Restricted여도 마찬가지다.
2. 제어 채널은 잘못된 nonce, 인증 제한 시간 초과, 인증된 연결이 있을 때의 두 번째 연결을 항상 거부하고, 그 연결의 자원을 정리한다. 이것을 Windows 회귀 시험이 지킨다.
3. `cleanup` 표기는 실측 결과와 일치한다.

## 넘지 않을 선

- 제품의 판정 기준을 낮추지 않는다. 실패 2가 제품 결함(난수원 실패를 감시자 준비 실패로 알리지 못함)으로 판명되면 제품을 고치고, 시험을 건너뛰거나 기대 문구를 넓히지 않는다.
- 새 검사·관문을 만들지 않는다.

## 선행과 충돌

- 선행 없음.
- 겹침: BL261130_01(테스트 정비, 대기) BR02는 macOS를 검증 환경으로 삼고 Windows만의 실패는 다루지 않는다. 파일은 겹치지 않는다(이 백로그는 `test/windows-watchdog.test.ts`와 `src/agent/windows-*`).
- 관계: 메모리 `검사-실행-자손-회수와-결과-무결성`은 test-runner(`src/test-runner/execute.ts`)의 자손 회수다. 이 백로그의 `pace agent` 감시자와는 다른 코드다.

## 진행 현황

| 브리프 | 상태 | 선행 | 프로젝트 | 비고 |
|---|---|---|---|---|
| [BR01 감시자 시험 정비](BR01_감시자_시험_정비.md) | 대기 | — | — | Windows PC에서 검증 |

## 결정·기록

<!-- 작성일시는 로컬 시각 YYYY-MM-DD HH:mm(프로젝트 결정·진행 메모와 같은 형식), 아래에 한 줄씩 덧붙인다. 끝난 백로그에는 브리프를 덧붙이지 않는다. 새 묶음은 새 백로그로 만든다. -->

| 작성일시 | 내용 |
|---|---|
| 2026-11-30 13:30 | 생성(백로그 기획자, 허브 위임). owner 승인 2026-11-30: BL261129_04 5행(채널 인증·중복 연결 회귀)과 1행 검토 중 발견한 watchdog 시험 실패 2건, `best-effort-unverified` 표기를 한 백로그로 분리한다. 메모리가 아니라 백로그로 둔 이유: BL261129_04 결정(밀린 일은 백로그에 둔다)을 따랐고, Windows PC에서만 검증할 수 있는 묶음이라 한 프로젝트로 돌리기 쉽다. |
