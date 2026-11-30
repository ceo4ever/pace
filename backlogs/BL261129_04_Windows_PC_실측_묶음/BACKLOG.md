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
| Windows 설치 스크립트 미실행 검증 | Windows pace agent 자손 추적·회수를 실기 검증하고 부모 강제 종료용 reaper를 보완한다 | 미확인 |
| 대시보드 잠금 복구와 호환성 | 복구 잠금 중단 뒤 잔여물 정리와 하드링크 미지원·Windows 실측을 확인한다 | 미확인 |
| Canvas 도구 설치본 자가 재설치 Windows 실측 | Windows에서 설치본 CLI가 구버전을 치우도록 자기 app 폴더를 교체할 때 rename 성공 여부를 확인한다 | 미확인 |
| Windows Git 명령 탐색 경계 검토 | Windows에서 이름으로 실행하는 Git이 작업 폴더 실행 파일을 선택하는지 실측하고 안전한 절대 경로 탐색을 검토한다 | 미확인 |
| Windows 감시 채널 인증 실패 테스트 | Windows 감시자 제어 채널의 인증 실패와 중복 연결을 실패 주입으로 회귀 검증한다 | 미확인 |
| Windows 설치 스킬 교체 EPERM | Windows 설치가 스킬 폴더 교체 중 EPERM으로 실패하면 잠근 프로세스를 확인하고 재시도·이름 바꾼 뒤 지우기를 검토한다 | 미확인 |
| Windows 실제 ACP 세션 환경 검증 | Windows 실제 Claude ACP 세션에서 Git Bash 위치 환경과 요청 흐름을 검증한다 | 미확인 |
| daemon 초기 준비 확인 실패 관측 | Windows daemon 초기 소유자 확인 실패가 재발하면 원문과 시점을 확보해 원인을 구분한다 | 미확인 |
| Windows 루트 교체 검사 skip | Windows의 루트 교체 훅 skip 원인을 확인해 실제 경로 재검증 시험의 실행 가능성을 점검한다 | 미확인 |
| 역할-지문-crlf-호스트-대조 | Windows CRLF checkout에서 역할 지문 정규화와 정상 원본 보류 여부를 실제 호스트로 확인한다 | 미확인 |
| Orca 작업자 PATH의 orca | Windows codex 작업자 터미널에서 orca 명령을 찾도록 PATH를 보장한다 | 미확인 |
| 메모리 이름 Windows 장치명 예약 | Windows에서 con·nul·aux·com1 등 장치 이름 slug를 예약어로 막는다 | 미확인 |
| Git 독립 릴리즈 설치 Windows 실측 | Windows PowerShell 5.1에서 원격 신규·업데이트와 캐시 보존을 검증한다 | 미확인 |
| 호스트 실사용 검증 | GUI 호스트와 Windows에서 프로젝트 역할 수신·부트를 실사용으로 확인한다 | 미확인 |
| Canvas 미리보기 소유 Chrome 관찰 간헐 실패 | Windows 전체 검사에서 `test/intent-preview.test.ts`의 실제 렌더 시험이 'owned Chrome not observed'로 간헐 실패하는지 재현하고 감시자 관찰 방식의 원인을 확인한다([원문](../BL261124_01_검사_동시_실행_안정화와_선택_검사_지도/evidence/flaky-tests-from-memory-2026-11-29.md#canvas-미리보기-소유-chrome-관찰-간헐-실패)) | 미확인 |
| ACP 테스트 간헐 실패 | Windows 전체 검사에서 `test/agent-acp.test.ts`의 agent_failed 간헐 실패를 재현해 원인을 확인한다([원문](../BL261124_01_검사_동시_실행_안정화와_선택_검사_지도/evidence/flaky-tests-from-memory-2026-11-29.md#acp-테스트-간헐-실패)) | 미확인 |

## 진행 현황

| 브리프 | 상태 | 선행 | 프로젝트 | 비고 |
|---|---|---|---|---|

## 결정·기록


| 작성일시 | 내용 |
|---|---|
| 2026-11-29 18:20 | 생성(허브). owner 결정 2026-11-29: 프로젝트 메모리에 쌓인 Windows 전용 14건을 확인 목록 하나로 묶고 메모리에서 뺀다. |
| 2026-11-30 13:59 | 확인 목록에 Windows에서만 관측된 간헐 실패 2건(`intent-preview` 소유 Chrome 관찰, `agent-acp` agent_failed)을 더했다(백로그 기획자, 허브 위임). BL261130_01 정의 2와 BR02가 macOS에서 판정할 수 없어 이쪽으로 넘긴 것이다. 원문은 BL261124_01 간헐 실패 재료에 있다. |
