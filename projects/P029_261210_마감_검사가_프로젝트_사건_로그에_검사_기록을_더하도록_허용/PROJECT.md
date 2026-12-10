# P029 마감 검사가 프로젝트 사건 로그에 검사 기록을 더하도록 허용

- 상태: 병합 대기
- 규모: 작은 프로젝트(태스크 없음)
- 출처: 대화 2026-12-10
- 브랜치: `project/P029` · worktree: `../pace.wt/P029/`
- 작업자: claude
- 작업자 역할: pace-project-lead <!-- 팀 구성원 이름 하나. 생략하면 역할 없음. 도구는 위 작업자 줄/--agent로 고른다 -->
- 시작: 2026-12-10

## 목적

`pace project finish`가 부른 검사 명령이 마감 중인 그 프로젝트의 `log.jsonl` 끝에 검사 기록 줄을 더해도 마감이 통과하고, 그 줄이 마감 커밋에 담기게 한다. 검사가 멈추거나 실패해 다시 돌릴 때 검사 도구가 이 기록을 읽어 통과했고 입력이 같은 대상을 건너뛸 수 있게 하려는 것이다 — 긴 검사를 영향 없는 대상까지 되풀이하지 않는다(owner 결정). 검사가 병합 후보를 바꾸지 못하게 막는 장치는 그대로 둔다.

## 재료

- 요청: fin-link 허브가 owner 지정으로 보낸 Orca 조정 메시지(2026-12-10). owner 결정 원문: "모든 검사가 멈추고 다시 돌때에 영향없는 것(검사 내용)은 다시 하지 않게 해야함. 절대로 절대로.", "검사 기록도 모두 남게해줘. 그래야 다시 돌릴때에 확인된 것은 넘어가고, 안한것만 하자", "log.jsonl 에 검사완료한 내용, 파일 등 쌓으면 해결이 되는 것 아닌가?". 두 안 중 A 채택: 마감 명령이 그 프로젝트 log.jsonl에 검사 기록이 더해지는 것만 허용한다(임시 위치에 썼다 옮기는 B는 버림). 프로필 규칙 `멈춘-검사-재실행은-영향-받는-것만`이 같은 결정을 담고 있다.
- 지금 막히는 곳(허브가 main 958385f4에서 확인):
  - `src/project/harness.ts` `finishInputFingerprint`와 검사 전후 비교(`finishProjectRaw`의 검사 구간, `finishSecurityChecks`) — 추적 파일인 log.jsonl에 줄이 더해지면 "검사 뒤 staged/unstaged 자료가 바뀌었다"로 실패한다.
  - 검사 통과 직후의 `cleanFinishWorktree` — 지문을 고쳐도 더해진 로그 때문에 여기서 다시 막힐 것이다 [추정: 코드 읽기, 미실행].
  - `src/project/event-log.ts` `validateEvent`·`LOG_TYPES`와 `src/project/team-input.ts` `readTeamEvents` — 모르는 종류·모르는 칸·`data`의 정수 아닌 값이 한 줄이라도 있으면 로그 전체를 "손상·미지원 형식"으로 거부한다. 지금 형식으로는 검사 기록(대상·명령·지문 같은 문자열)을 담을 수 없다.
  - `checkedFinishTarget`(team-finish.ts)는 로그에서 `gate`·`finish=1` 행만 본다. `completeGateEvent`·`mergeWorktreeReady`도 종류로 가른다 — 검사 기록이 이 행들을 흉내 낼 수 없어야 한다.
- 재사용 후보(허브 확인): `mergeWorktreeReady`가 "기준 내용으로 시작하고 끝에 특정 종류 행만 더해짐"을 이미 판정한다(같은 모양). `pace project log --type agent_call --call-file <JSON>`이 파일로 받은 기록을 검증해 쓰는 선례다. 실패한 finish가 gate 실패 행을 log.jsonl에 남기고 작업자가 그 로그를 커밋한 뒤 다시 마감하는 흐름이 이미 있다(`previousFullFinish`가 로그만 바꾼 커밋을 따라간다).
- 읽는 쪽(허브 확인): `metrics.ts`·`metrics-report.ts`·`metrics-document.ts`·`project-dashboard.ts`는 종류로 걸러 읽어 새 종류를 무시한다. `eventLines`는 형식에 안 맞는 줄을 조용히 버린다 — 새 종류를 `LOG_TYPES`에 넣지 않으면 기록이 사라진 것처럼 보인다.
- 원칙 대조: `docs/PRINCIPLES.md` Logs("Events are recorded by the tools", 로그는 줄이지 않는다), Where tools block(문은 main 하나 — 후보를 바꾸는 변경은 계속 막는다), Remodeling(있는 것 재사용).
- 적용 문서: `docs/WORK-PROCESS.md`, `docs/TESTING.md`, `docs/SECURITY.md`(정의서 문서 표에서 `src/project/**` 적용 범위 확인), 스킬 `pace-project-dev`의 `references/finish.md`·`commands.md`·`verification.md`.
- 허브가 fin-link에 초안으로 알린 형식(작업자가 코드에 비춰 바꿀 수 있고, 바꾸면 허브에 알린다): 한 줄 = `{"ts","p","type":"check","by":"cli","msg":"<대상 한 줄>","ok":true|false,"data":{정수 칸: 건수·소요 ms 등},"check":{문자열 또는 문자열 배열 칸: 대상·명령·입력 지문·환경 지문·DB 리비전·실패한 시험 이름 등}}`. PACE는 모양(칸 종류·길이·제어 문자·비밀 없음)만 검증하고 `check` 안의 칸 이름과 뜻은 검사 도구가 정한다. 쓰는 길은 `pace project log P### --type check --check-file <JSON>`(쓸 때 검증)와 같은 형식의 직접 덧붙이기 둘 다 받는다.
- 모르는 것: 16진 지문·경로·명령이 든 실제 모양의 줄이 `hasSecret`·`findSecrets`·`handoffPrivacyIssues`에 걸리는지(P025·P026이 이 부류 오탐이었다). 줄 길이·로그 크기 상한을 얼마로 둘지(`LEDGER_LIMIT` 32MiB 안에서). main 직접 마감(`mainDirect`) 경로에서 같은 허용이 그대로 성립하는지.
- 예상(허브, P028 실적 기준 [추정]): 구현·시험·검토 90분, WSL 격리 마감 60분. 넘기면 현재 위치와 남은 일을 허브에 알린다.

- 브레인: `.pace/brain/pages/flow/작업-하네스-흐름.md`(마감 경로), `.pace/brain/pages/concept/작업-하네스-실측-함정.md`(마감 문서의 비밀 예시 함정)

## 기준

| # | 완료 정의 | 확인 방법 |
|---|---|---|
| P-1 | 검사 명령(`검사`·`기계 검사`·`보안 검사`·`의존성 감사`)이 마감 중인 프로젝트의 log.jsonl 끝에 유효한 검사 기록 줄만 더하면 finish는 항상 통과하고, 더해진 줄은 항상 마감 커밋에 있다 | 검사 명령이 줄을 더하는 합성 저장소에서 finish 실행 → 통과, 마감 커밋의 log.jsonl에 그 줄, 병합 미리보기(`pace project merge`)가 그 후보를 받는다 |
| P-2 | 검사 명령이 그 밖의 것을 바꾸면 finish는 항상 지금처럼 실패한다: 다른 추적·미추적 파일, 인덱스, HEAD, log.jsonl 기존 줄의 수정·삭제, 다른 프로젝트의 log.jsonl | 경우별 시험 — 기존 실패 시험(`project-harness.test.ts`·`team-metrics.test.ts`)은 그대로 통과 |
| P-3 | 검사 명령이 더한 줄이 검사 기록이 아니면(다른 종류·다른 프로젝트 번호·형식 위반·마감·병합 판정에 쓰이는 gate·finish·merge·review 행) finish는 항상 실패한다 | `candidate_checked` gate 행을 더하는 검사 명령으로 시험 → 실패 |
| P-4 | 검사가 기록 몇 줄을 더한 뒤 실패해도 그 줄은 항상 작업본에 남고, 다음 finish가 통과하면 항상 마감 커밋에 담긴다 | 첫 실행은 줄을 더하고 실패, 다시 실행은 통과하는 검사 명령으로 시험 — 재시도 전에 작업자가 할 일(있다면)을 `references/finish.md`에 적는다 |
| P-5 | 검사 기록 줄이 있는 로그를 읽는 명령(`pace project stats`, METRICS 생성, 대시보드, `check`·`done`·`merge`)은 항상 지금과 같은 결과를 낸다 | 검사 기록 줄을 넣은 로그로 각 명령 실행·기존 시험 통과. 16진 지문·경로·명령이 든 실제 모양의 줄이 비밀·원문 보호 검사에 걸리지 않는다 |
| P-6 | 검사 도구는 항상 한 명령으로 검증된 검사 기록 한 줄을 쓸 수 있고, 형식에 맞게 직접 덧붙인 줄도 같은 것으로 받는다 | 명령으로 쓴 줄과 직접 쓴 줄 각각으로 P-1 시험. 형식·쓰는 법·크기 상한이 `references/commands.md`(또는 맞는 문서)에 있다 |
| P-7 | 검사는 항상 통과한다 | `pace test changed`, 마감 때 전체 검사 — Orca 안에서는 `PACE_SKIP_BROWSER_E2E=1` |

## 넘지 않을 선

- 허용은 마감 중인 그 프로젝트의 log.jsonl 하나, 끝에 더해진 검사 기록 줄뿐이다. 지문 비교를 통째로 끄거나 프로젝트 폴더 전체를 빼는 식으로 넓히지 않는다. 검사가 병합 후보(코드·문서·인덱스·HEAD)를 바꾸면 계속 막는다.
- 검사 기록 줄은 마감·병합 판정의 근거가 되지 않는다. PACE는 그 줄을 읽어 검사를 건너뛰지 않는다 — 건너뛰기는 검사 도구(저장소)의 일이다. 판정에 쓰는 행(gate·finish·merge·review)의 검증을 느슨하게 하지 않는다.
- 구판 호환 장치를 만들지 않는다. 새 종류는 신판 형식 하나로 넣는다.
- 새 장치를 만들기 전에 재료의 재사용 후보를 먼저 쓴다. 새로 만든 것은 이유를 결정 메모에 남긴다.
- 프로젝트 없이 main에서 도는 검사의 기록 위치는 범위 밖이다(PACE는 정하지 않는다 — Git이 무시하는 파일은 지금도 지문에 들지 않는다).
- 실기 검증은 임시 `PACE_HOME`·임시 저장소에서만 한다. 설치(`scripts/install.*`)·푸시는 하지 않는다 — 설치는 fin-link의 진행 중 작업을 확인한 뒤 허브가 main에서 한다.
- 마감은 프로젝트 메모리 규칙 `windows-pc-마감은-wsl-격리-finish`를 따른다(WSL 격리 저장소의 정규 finish, 보안 검사 생략 없음). Windows 전체 검사를 되풀이하며 기다리지 않는다.
- 형식 초안(재료)을 바꾸거나 기준을 줄여야 하면 바꾸기 전에 허브에 알린다 — fin-link가 그 형식에 맞춰 검사 도구를 고친다.

## 태스크

| T | 이름 | 상태 | 커밋 |
|---|---|---|---|

## 결정·진행 메모

| 작성일시 | 내용 |
|---|---|
| 2026-12-10 14:55 | 정의 작성. 작업자는 claude — 이 PC의 Codex 쓰기 호출은 워크트리에서 거부 이슈가 열려 있다(허브 판단). 형식 초안은 허브가 읽는 쪽 코드(종류로 거름)를 확인하고 정함 |
| 2026-12-10 15:01 | (자체 판단) 설계: 마감 검사 전후 비교·검사 뒤 깨끗함 확인에서 그 프로젝트 log.jsonl만 기준 내용+끝에 더한 check 행으로 따로 판정 — mergeWorktreeReady의 덧붙임 판정을 공용 도우미로 재사용 |
| 2026-12-10 15:01 | (자체 판단) check 행 쓰기는 기존 project log 명령의 --check-file 선택지로 — 새 명령을 만들지 않고 --call-file 선례를 따른다 |
| 2026-12-10 15:01 | (자체 판단) 사전 계약 검토 생략 — 허브가 쓴 PROJECT.md가 기준·넘지 않을 선을 갖췄고 advisor 대조로 함정 확인, 구현 뒤 tester·reviewer 각 1회 |
| 2026-12-10 16:34 | (자체 판단) 검토 반영: tester·reviewer가 같은 부류(실패 경로에서 더한 줄 미판정 + 문서의 로그 커밋 안내) 지적 — 설계로 없앤다: 모든 실패 경로에서 더한 줄을 판정해 거부 사유를 알리고 gate 행을 붙이지 않으며, 문서는 check 행만 커밋하라고 쓴다 |
| 2026-12-10 16:35 | (자체 판단) 로그 전체 32MiB 상한을 마감 덧붙임 판정에도 적용(전용 메시지) — 넘긴 로그를 커밋하면 이후 마감이 손상으로 막히므로. t 불일치(직접 덧붙임 허용)·\r\r\n은 판정 영향 없어 남김 |
| 2026-12-10 17:05 | (자체 판단) 재검토 R1(같은 부류 두 번째: 로그 자체가 바뀐 거부의 메시지가 커밋 안내) — 설계로 없앤다: finishLogChange의 retry 문구를 없애고 모든 거부를 HEAD 되돌림+check 행만 남겨 커밋 문구 하나로, finish.md 거부 목록에 기존 줄 수정·삭제·붙은 줄·모드 추가. 거부된 시도의 gate 행 누락(N-a)은 문서화, 32MiB 직후 초과(N-b)는 한계로 기록 |

