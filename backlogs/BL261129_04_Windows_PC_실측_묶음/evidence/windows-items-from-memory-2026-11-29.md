# Windows PC에서 확인할 일 — 프로젝트 메모리에서 옮김 (2026-11-29)

프로젝트 메모리의 이슈·아이디어·할 일 14건을 원문 그대로 옮겼다. 메모리의 종류와 처음 적은 날을 함께 둔다.

## Windows 설치 스크립트 미실행 검증

- 종류: issue · 처음 적은 날: 2026-10-22
- 요약: Windows pace agent 자손 추적·회수를 실기 검증하고 부모 강제 종료용 reaper를 보완한다

설치(install.cmd)·설치본 반영과 재설치 뒤 Claude 세션 부트는 확인했다(훅 단독 실행 JSON 유효·1.5s). 남은 것: pace agent 자손 회수는 모의 테스트만 통과(process_cleanup best-effort-unverified) — Windows 실기 검증과 reaper 보완.

## 대시보드 잠금 복구와 호환성

- 종류: issue · 처음 적은 날: 2026-11-07
- 요약: 복구 잠금 중단 뒤 잔여물 정리와 하드링크 미지원·Windows 실측을 확인한다

복구 잠금 소유자가 중단되면 잔여물이 청결 검사를 막거나 대기 후 수동 복구가 필요하다. 다른 PACE 프로세스가 없음을 확인하고 경고에 표시된 잠금 경로를 제거한 뒤 pace backlog refresh로 재시도한다. 하드링크 미지원 파일시스템과 Windows, PID 네임스페이스 공유 환경은 미실측이다.

## Canvas 도구 설치본 자가 재설치 Windows 실측

- 종류: issue · 처음 적은 날: 2026-11-09
- 요약: Windows에서 설치본 CLI가 구버전을 치우도록 자기 app 폴더를 교체할 때 rename 성공 여부를 확인한다

설치 정책 변경으로 설치본에서 실행 중에도 app 폴더 교체가 가능하다. macOS 격리 시험은 통과했으나 Windows 실행 중 폴더 rename은 실측하지 못했다. 근거 src/setup/install.ts.

## Windows Git 명령 탐색 경계 검토

- 종류: issue · 처음 적은 날: 2026-11-11
- 요약: Windows에서 이름으로 실행하는 Git이 작업 폴더 실행 파일을 선택하는지 실측하고 안전한 절대 경로 탐색을 검토한다

독립 보안 검토에서 기존 Git 이름 실행의 현재 폴더 우선 위험을 추정했다. 영향과 재현을 확인한 뒤 별도 범위로 처리한다.

## Windows 감시 채널 인증 실패 테스트

- 종류: issue · 처음 적은 날: 2026-11-11
- 요약: Windows 감시자 제어 채널의 인증 실패와 중복 연결을 실패 주입으로 회귀 검증한다

독립 보안 검토에서 인증 제한 구현을 확인했으나 잘못된 인증과 중복 연결의 별도 회귀 테스트는 없었다. 제한 시간과 자원 정리도 함께 검증한다.

## Windows 설치 스킬 교체 EPERM

- 종류: issue · 처음 적은 날: 2026-11-11
- 요약: Windows 설치가 스킬 폴더 교체 중 EPERM으로 실패하면 잠근 프로세스를 확인하고 재시도·이름 바꾼 뒤 지우기를 검토한다

2026-11-11 install.cmd가 ~/.cursor/skills/pace-project-dev 교체(remove) 중 EPERM 실패, 직후 재실행은 성공 — 일시 잠금(다른 프로세스 핸들·백신 추정, 원인 미확인). 대상: copySkill src/setup/install.ts:425

## Windows 실제 ACP 세션 환경 검증

- 종류: issue · 처음 적은 날: 2026-11-11
- 요약: Windows 실제 Claude ACP 세션에서 Git Bash 위치 환경과 요청 흐름을 검증한다

실제 어댑터 버전 실행과 가짜 ACP 프로토콜 회수는 확인했지만 실제 외부 대화는 실행하지 않았다. Git Bash 위치 설정이 자식 환경에 필요한지도 확인한다.

## daemon 초기 준비 확인 실패 관측

- 종류: issue · 처음 적은 날: 2026-11-21
- 요약: Windows daemon 초기 소유자 확인 실패가 재발하면 원문과 시점을 확보해 원인을 구분한다

P005 T03에서 install 기동 후 검증 스크립트의 즉시 owner 확인이 실패했지만 실제 daemon은 정상 기동했다. 정확 predicate·초기 원문 미보존으로 제품 결함은 확정하지 않는다. 소스상 포트 선행 준비와의 경합은 추정이다. T03 initial-owner-verification-gap 및 execution-notes를 참고해 재발·병합 후 인수 시 CLI 종료/lock/status/포트 준비 시점을 원문으로 대조한다.

## Windows 루트 교체 검사 skip

- 종류: issue · 처음 적은 날: 2026-11-21
- 요약: Windows의 루트 교체 훅 skip 원인을 확인해 실제 경로 재검증 시험의 실행 가능성을 점검한다

P005 T03 전체 검사에서 test/telegram-flow.test.ts:700 루트 교체 훅이 권한·열린 핸들 제약으로 작동하지 않아 skip됐다. 기존 skip이며 제품 결함이나 통과로 간주하지 않는다. 이 PC에서 교체 조건을 준비해 실제 경로 식별자 재확인 시험이 실행되는지 별도 확인한다. 이번 전체 검사·Telegram 실측은 반복하지 않는다.

## 역할-지문-crlf-호스트-대조

- 종류: issue · 처음 적은 날: 2026-11-24
- 요약: Windows CRLF checkout에서 역할 지문 정규화와 정상 원본 보류 여부를 실제 호스트로 확인한다

P009 T03은 LF 정규화 SHA 독립 기대값 시험과 시작 지시의 정규화 문구를 검증했지만 실제 Windows 호스트는 관측하지 않았다. 작업자가 원시 shasum을 쓰면 정상 원본도 보류할 수 있다. T04/T08은 관측 가능한 환경의 범위를 명시하고 기존 호스트 실사용 검증에서 Windows Claude·Codex 적재·지문 확인 결과를 추가한다. 필요하면 portable 검증 명령 예시를 지시문에 넣는 개선을 검토한다.

## Orca 작업자 PATH의 orca

- 종류: idea · 처음 적은 날: 2026-11-11
- 요약: Windows codex 작업자 터미널에서 orca 명령을 찾도록 PATH를 보장한다

작업자가 rebase 충돌 질문을 orca ask로 보내지 못해 화면에만 남겼고 코디네이터 알림이 없었다. 작업자 시작 환경 또는 지시문에서 orca 위치를 넘긴다.

## 메모리 이름 Windows 장치명 예약

- 종류: idea · 처음 적은 날: 2026-10-31
- 요약: Windows에서 con·nul·aux·com1 등 장치 이름 slug를 예약어로 막는다



## Git 독립 릴리즈 설치 Windows 실측

- 종류: todo · 처음 적은 날: 2026-11-27
- 요약: Windows PowerShell 5.1에서 원격 신규·업데이트와 캐시 보존을 검증한다

P015는 macOS의 PowerShell 7.7과 공개 v0.1.5 아카이브까지 검증했다. Windows에서 제공하는 스크립트 테스트로 실제 PS5.1과 사용자 PATH·파일시스템을 확인한다.

## 호스트 실사용 검증

- 종류: todo · 처음 적은 날: 2026-11-16
- 요약: GUI 호스트와 Windows에서 프로젝트 역할 수신·부트를 실사용으로 확인한다

합성 Claude·Codex 세션은 확인했고 Cursor·Antigravity 같은 GUI 호스트와 Windows 실사용은 미검증이다. 새 세션 첫 응답이 프로필·프로젝트 역할을 받았는지 호스트마다 본다.
