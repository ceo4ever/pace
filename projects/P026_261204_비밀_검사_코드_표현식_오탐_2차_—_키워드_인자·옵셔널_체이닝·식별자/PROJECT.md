# P026 비밀 검사 코드 표현식 오탐 2차 — 키워드 인자·옵셔널 체이닝·식별자

- 상태: 진행
- 규모: 작은 프로젝트(태스크 없음)
- 예상: 약 1~1.5시간(P025 선례)
- 출처: 대화 2026-12-04 — fin-link P088 허브 요청, 캡틴 결정 "PACE 검사기 수정"(2026-12-04 12:4x)
- 브랜치: `project/P026` · worktree: `../pace.wt/P026/`
- 작업자: codex
- 작업자 역할: pace-project-lead <!-- 팀 구성원 이름 하나. 생략하면 역할 없음. 도구는 위 작업자 줄/--agent로 고른다 -->
- 시작: 2026-12-04

## 목적

`pace project finish`의 비밀 검사(`src/project/secrets.ts`)가 원본 코드의 표현식을 비밀로 오판하는 남은 부류를 없앤다. fin-link P088이 모든 태스크·E2E를 통과하고도 이 오탐으로 finish에서 멈춰 있다. 실제 비밀 리터럴·토큰 형태는 지금처럼 어디서든 잡는다.

## 재료

- 허브 재현(main 설치본 = main 소스, 2026-12-04): `findSecrets`가 P088 프로젝트 폴더 9개 파일을 잡는다. `hasSecret(match, {code:true})`로도 남는 일치는 아래 네 부류뿐이고 모두 코드 표현식이다.
  1. 공백 없는 Python 키워드 인자: `token=line_input.check_token`, `token=registered_stamp(KEY`, `token=token).action` — `isCodeExpression`의 "구분자 뒤 공백" 조건에 걸림(`.py` 헝크, diff·검토 기록)
  2. 검토 기록 JSON의 diff 문자열에서 코드 줄로 인정받지 못한 줄: `token = result.conflict.check_token
+`, `token = None
+`, `token: object
+)` — CRLF diff 또는 snapshot 위치·구조가 `reviewRecordHasSecret`의 diff 필드 판정(depth 2, review.snapshot·result.text)과 다른지 원인 확인 필요
  3. 옵셔널 체이닝 호출: `token = form?.querySelector(` — 함수 호출·멤버 접근 정규식이 `?.`를 모름(`.mjs`, diff·검토 기록)
  4. 따옴표 없는 단일 식별자 값: `"X-CSRF-Token":csrf_token` — 객체 속성 값(`.mjs`)
- 재현 대상(읽기 전용): `C:/projects/fin-link.wt/P088/projects/P088_261203_*/tasks/{T03,T04,T07}_*/` 아래 `evidence/implementation.diff`, `evidence/review-records/R*.json`, `e2e/journey.mjs`
- 선례: P025(diff 헝크·검토 기록 코드 줄 판정). P025는 `isCodeExpression` 확장을 허브 질문 대상으로 정했다 — 이번 확장은 캡틴이 위 네 부류에 한해 승인했다.
- 적용 범위 문서: `docs/SECURITY.md`

- 브레인 (`pace project new` 자동 검색 — 확인 전 후보, 관련 없으면 지운다):
  - `.pace\brain\pages\concept\작업-하네스-실측-함정.md` — 작업 하네스 실측 함정: 정의서 라벨은 한 번만·표 첫 칸에, 계획 행 번호, 링크 증거 경로, 마감 문서의 비밀 예시, 커밋 칸·마감 상태는 done·finish가, stash 공유, list는 worktree 작업본 우선
  - `.pace\brain\pages\concept\변경-기반-검사와-실행-선언-신뢰-경계.md` — 변경 기반 검사와 실행 선언 신뢰 경계: 작업본 map/checks 신뢰와 전체 선언 기준 우선·실제 부재 대체, 실행 전후 판정 및 file/unit Vitest와 changed 전체 전환을 구별한다

## 기준

| # | 완료 정의 | 확인 방법 |
|---|---|---|
| P-1 | 위 네 부류의 코드 표현식은 코드 파일·코드 파일 헝크·검토 기록 diff 필드에서 통과한다 | 회귀 시험(통과 사례 부류별) |
| P-2 | 같은 문맥의 비밀은 계속 막는다: 키워드 인자·속성 값의 따옴표 리터럴, 공백 없는 압축 설정 값(`token=abcd1234efgh5678`), 무작위 모양 식별자(숫자 섞인 긴 토큰), 토큰 형태(AWS·Bearer·JWT·PEM), 코드 파일 아닌 헝크, diff 밖 JSON 필드 | 회귀 시험(차단 사례 부류별) |
| P-3 | fin-link P088의 9개 재현 파일이 새 판정에서 통과한다 | 워크트리 `findSecrets`로 P088 프로젝트 폴더 읽기 전용 검사 = 0건 |
| P-4 | `npm run check` 통과(Orca 안 `PACE_SKIP_BROWSER_E2E=1`). 기존 무관 실패는 구분해 보고 | 실행 결과 |
| P-5 | 다른 제공자 독립 검토 1회 — 완화가 실제 비밀을 통과시키는 경로가 있는지 | 검토 기록 |

## 넘지 않을 선

- 완화는 위 네 부류에 한한다. `CODE_FILE`에 확장자를 더하거나 `.diff`·`.json` 전체를 코드로 보지 않는다. 4번(단일 식별자)은 사람이 쓴 이름 모양(소문자 단어와 `_`/camelCase, 숫자 없는 또는 짧은 숫자)으로 좁히고, 무작위 문자열과 구별할 수 없으면 그 부류는 넓히지 말고 허브에 묻는다
- fin-link 파일은 읽기만 한다. 검토 기록·증거 원문을 고쳐 통과시키지 않는다
- 구판 호환 장치를 만들지 않는다
- 설치(`scripts/install.*`)·병합·푸시는 허브가 main에서 한다

## 태스크

| T | 이름 | 상태 | 커밋 |
|---|---|---|---|

## 결정·진행 메모

| 작성일시 | 내용 |
|---|---|
| 2026-12-04 12:57 | 정의 작성 — 캡틴 결정으로 착수, 작업자 codex |
