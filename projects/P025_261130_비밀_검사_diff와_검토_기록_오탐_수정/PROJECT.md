# P025 비밀 검사 diff와 검토 기록 오탐 수정

- 팀 측정: v1

- 상태: 완료
- 규모: 작은 프로젝트(태스크 없음)
- 출처: 대화 2026-11-30
- 브랜치: `project/P025` · worktree: `../pace.wt/P025/`
- 작업자: codex
- 작업자 역할: pace-project-lead <!-- 팀 구성원 이름 하나. 생략하면 역할 없음. 도구는 위 작업자 줄/--agent로 고른다 -->
- 팀 측정: <!-- 새 역할 start에서 v1 활성화. 옛 프로젝트 비소급 -->
- 시작: 2026-11-30

## 목적

사후 검토 diff와 검토 기록에 담긴 코드 표현식(예: `password` 변수에 `randomBytes(24).toString('hex')` 대입)이 원본 코드 파일에서는 통과하는데 `pace project finish`의 비밀 검사에서만 막히는 구조적 오탐을 없앤다. 실제 비밀 값은 지금처럼 어디서든 잡는다.

- 돕는 것: 인증·DB 접속·시험 하네스처럼 검토가 꼭 필요한 코드를 사후 검토한 프로젝트가 검토가 다 끝난 뒤 finish에서 막히지 않는다. 지금 fin-link P052가 이 오탐으로 finish에서 멈춰 있다.

## 재료

- 요청: fin-link P052 허브 PM의 Orca 메시지(2026-11-30). owner가 이 세션에서 요청 사실을 확인하고 BL261130_02보다 먼저 착수하라고 결정했다(2026-11-30).
- 허브 확인(main, 2026-11-30): 위 대입을 담은 diff 추가 행은 `hasSecret` 기본 모드에서 true, `{ code: true }`에서 false. `src/project/harness.ts:1725` `findSecrets`는 `isCodeFile(file)`(확장자 `ts|js|mjs|cjs|tsx|jsx|py`, `src/project/secrets.ts:30`)로만 코드 여부를 정해 `.diff`·`.patch`·`.json`은 `isCodeExpression` 완화를 받지 못한다.
- 겹치는 규칙: 사후 검토 대상은 구현 diff여야 하고(`docs/AGENT-CALL.md`), `review-records/R*.json`은 그 diff를 `review.snapshot` 문자열로 통째로 저장한다.
- 재현 대상(읽기 전용, 값 없이 코드 표현식뿐이라고 요청자가 밝힘): `C:/projects/fin-link.wt/P052`의 `projects/P052_…/tasks/T01_…/evidence/postreview-r3.diff`, `…/evidence/review-records/R1.json`.
- 같은 판정을 쓰는 다른 진입점 후보: commit-msg 훅, `pace agent verify` 입력 안전 검사(`src/cli.ts:1108`), `src/agent/review-signals.ts:43`.
- 적용 범위 문서: `docs/SECURITY.md`.

- 브레인 (`pace project new` 자동 검색 — 확인 전 후보, 관련 없으면 지운다):
  - `.pace\brain\pages\concept\작업-하네스-실측-함정.md` — 작업 하네스 실측 함정: 정의서 라벨은 한 번만·표 첫 칸에, 계획 행 번호, 링크 증거 경로, 마감 문서의 비밀 예시, 커밋 칸·마감 상태는 done·finish가, stash 공유, list는 worktree 작업본 우선
  - `.pace\brain\pages\flow\작업-하네스-흐름.md` — 작업 하네스 흐름: 출처로 즉시 착수하고 태스크 check·커밋 훅·finish를 거쳐 사람 승인 병합한다. 선언 명령은 base 우선이며 실행 환경 격리까지 하지는 않는다

## 기준

| # | 완료 정의 | 확인 방법 |
|---|---|---|
| P-1 | 코드 파일 헝크(`+++ b/<경로>`가 `isCodeFile`)에 `isCodeExpression`이 인정하는 표현식만 있는 diff·patch 파일은 항상 finish 비밀 검사를 통과한다 | 회귀 테스트: 위 코드 대입을 담은 `.diff`를 `findSecrets` 경로로 검사해 통과 |
| P-2 | 그 diff를 `snapshot`·`result.text` 같은 문자열 필드에 담은 검토 기록 JSON(`review-records/*.json`, `H-*.json` 고정본)도 항상 같은 판정으로 통과한다 | 회귀 테스트: 같은 diff를 snapshot으로 담은 JSON 통과 |
| P-3 | 완화는 코드 파일 헝크의 코드 표현식에만 닿는다. 따옴표 리터럴, 토큰 형태(AWS 키·Bearer·JWT·PEM), 구분자 뒤 공백 없는 압축 값, 코드 파일이 아닌 헝크, diff를 담지 않는 JSON 필드는 항상 지금처럼 차단한다 | 회귀 테스트(차단): 코드 헝크의 비밀번호 리터럴, `.md`·`.yaml` 헝크의 함수 호출 대입, snapshot 밖 필드의 토큰 대입, diff 안의 Bearer·AWS 키 형태 |
| P-4 | diff를 입력으로 받는 다른 진입점(commit-msg 훅, verify 입력 안전 검사, review-signals)이 finish와 같은 판정을 쓰는지 항상 근거와 함께 밝혀져 있다. 어긋나면 맞추거나, 범위를 넘으면 이유와 함께 남긴다 | PROJECT-CLOSE에 진입점별 확인 결과(파일:줄, 시험 또는 실행 관측) |
| P-5 | 전체 검사는 항상 통과한다. Windows에서 이미 실패하는 `test/windows-watchdog.test.ts` 2건(BL261130_03)은 이 프로젝트 변경과 무관함을 구분해 보고한다 | `npm run check`(Orca 안에서는 `PACE_SKIP_BROWSER_E2E=1`) 결과 |
| P-6 | fin-link P052의 두 재현 파일은 항상 새 판정에서 통과한다 | 워크트리의 `hasSecret`·`findSecrets`로 두 파일을 읽기 전용 검사한 결과 |

## 넘지 않을 선

- 비밀 검사를 넓게 풀지 않는다. `.diff`·`.json` 전체를 코드 파일로 취급하거나 `CODE_FILE`에 확장자를 더하는 방식은 쓰지 않는다 — 헝크의 원본 경로로 줄마다 판정한다.
- `isCodeExpression`이 인정하는 표현식의 범위를 넓히지 않는다. 넓혀야 한다고 판단되면 허브에 묻는다.
- fin-link 저장소의 파일은 읽기만 한다. 검토 기록 원문을 고쳐 통과시키는 예외를 만들지 않는다.
- 구판 호환 장치(이중 판독·별도 경로)를 만들지 않는다.
- 독립 검토는 완화가 실제 비밀을 통과시키는 경로가 있는지를 본다. 보안 지적은 항상 처리한다.
- 설치(`scripts/install.*`)와 병합·푸시는 허브가 main에서 한다.

## 태스크

| T | 이름 | 상태 | 커밋 |
|---|---|---|---|

## 보안 영향

finish 증거와 저장소 보안 검사에 같은 파일별 판정을 적용한다. 코드 표현식 판정은 원본 코드 헝크의 유효한 본문 줄에만 적용하고 검토 기록에서는 `review.snapshot`과 `result.text`의 diff만 같은 방식으로 검사한다. 토큰 패턴, 문자열 리터럴, 코드 밖 내용 및 잘못된 형식의 차단을 회귀 시험한다.

## 결정·진행 메모

| 작성일시 | 내용 |
|---|---|
| 2026-11-30 14:38 | 정의 작성 |
| 2026-11-30 14:45 | 허브 예상: 러닝 60~90분, Codex 출력 10만~20만 토큰(근거: P021 러닝 101분·약 21만, 이 일은 파일 두세 개와 회귀 테스트 한 묶음으로 더 작다). owner 결정 2026-11-30: fin-link 요청 확인, BL261130_02보다 먼저 착수 |
| 2026-11-30 14:54 | (사용자 결정) 2026-11-30 Orca 허브 A안 승인. P009 T05 R1, T06 R12, T09 R1만 저장소 스캐너에서 경로와 LF SHA-256이 모두 일치할 때 제외한다. 기록 원문과 표현식 판정은 보존하며 해시가 다른 파일은 다시 검사한다. |
| 2026-11-30 15:54 | (main 판단) N1은 H 기록 생성 코드가 P020에서 제거돼 실영향 0 — 후속 이슈로 넘기고 마감 근거에서 H 표현만 약화. N2는 마감 때 PROJECT-CLOSE·TESTING.md에 엄격해진 범위 한 줄 기록. N3은 기록만 |
| 2026-11-30 16:14 | (사용자 결정) 2026-11-30 캡틴 승인: 문제 해결자 대조로 P025만의 실패 0이 확정되면 Windows 전체 검사 실패(main 기준과 동일)를 안고 병합·재설치한다. 이 PC 개발자 모드 켬으로 심볼릭 링크 EPERM 묶음은 해소 확인 |
| 2026-11-30 16:40 | (사용자 결정) 2026-11-30 캡틴 결정: Windows에서는 finish가 기존 실패로 통과할 수 없어 마감 경로는 WSL 격리 저장소의 정규 finish로 한다 |
| 2026-11-30 17:32 | (사용자 결정) 2026-11-30 캡틴 결정: 다른 PC에서 먼저 푸시된 P023(프로젝트 대시보드 위치)과 번호가 겹쳐 이 프로젝트를 P023에서 P025로 바꿨다. 과거 커밋 메시지·fin-link 통지의 P023은 이 프로젝트를 가리킨다 |

