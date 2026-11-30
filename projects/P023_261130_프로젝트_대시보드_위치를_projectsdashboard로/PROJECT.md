# P023 프로젝트 대시보드 위치를 projects/dashboard로

- 팀 측정: v1

- 상태: 완료
- 규모: 작은 프로젝트(태스크 없음)
- 출처: 대화 2026-11-30 — owner 요청(프로젝트 대시보드를 보이는 폴더로)과 owner가 고른 안 A
- 브랜치: `project/P023` · worktree: `../pace.wt/P023/`
- 작업자: codex
- 작업자 역할: pace-project-lead <!-- 팀 구성원 이름 하나. 생략하면 역할 없음. 도구는 위 작업자 줄/--agent로 고른다 -->
- 팀 측정: <!-- 새 역할 start에서 v1 활성화. 옛 프로젝트 비소급 -->
- 시작: 2026-11-30

## 목적

P021이 만든 프로젝트 대시보드를 owner가 저장소에서 바로 찾게 한다. 지금 화면은 Git 공용 디렉터리 안(`.git/pace/project-dashboard/index.html`)에 있어 탐색기·편집기에서 보이지 않는다. 이 프로젝트 뒤에는 대시보드가 main 체크아웃의 `projects/dashboard/`에 있어 백로그 대시보드(`backlogs/README.html`·`backlogs/dashboard/`)와 나란히 보이고, main에서든 어느 worktree에서든 갱신하면 그 한 곳이 바뀐다. 그 폴더의 파일은 진입 화면까지 모두 생성물이고 커밋되지 않으며 Git에 보이지 않는다. 그래서 어느 저장소에서도 커밋 없이 처음부터 대시보드 때문에 Git 상태가 바뀌거나 충돌을 푸는 일이 없다(P021 정의 6).

바뀌는 것은 위치뿐이다. 화면·자료 내용·갱신 계기·잠금·게시·브라우저 열기는 P021·P022가 정한 대로다.

## 재료

- owner 요청(2026-11-30, 허브 전달): 대시보드가 `.git/pace/project-dashboard/`에 있어 찾기 어렵다. 보이는 폴더로 옮겨 달라. 허브가 낸 세 안 중 owner가 **A** `projects/dashboard/`를 골랐다 — 백로그 대시보드와 짝이고, main과 모든 linked worktree가 main 체크아웃의 그 폴더 한 곳에 쓴다. 허브가 처음 설명한 방법은 옛 허브 결정 D13("Git 밖 main 체크아웃 한 곳, 진입 화면만 커밋", [BL261127_02 옛 결정의 처분](../../backlogs/BL261127_02_프로젝트_대시보드와_E2E_시나리오_뷰어/BACKLOG.md#옛-결정의-처분))처럼 진입 화면만 커밋하는 것이었다. 진입 화면 커밋은 owner 요구가 아니라 방법이었고, 허브가 아래 결정 메모(2026-11-30)로 커밋 파일 없는 방법으로 바꿨다.
- 버린 안과 이유(허브가 owner에게 말한 것):
  - B `docs/dashboard/` — `docs/`는 정의서·문서 자리라 생성 화면과 성격이 다르고, 문서 표·목차 규칙과 섞인다.
  - C 바로가기만 — 자료는 여전히 숨고, worktree에서는 경로가 달라 안내가 깨진다.
- 바꾸는 계약: [P021](../P021_261130_프로젝트_대시보드와_자비스_제안/PROJECT.md)의 출처 [BL261127_02 `## 정의`](../../backlogs/BL261127_02_프로젝트_대시보드와_E2E_시나리오_뷰어/BACKLOG.md#정의) 1~9, [P022](../P022_261130_대시보드_간트_구간_시간과_에이전트_작업_보기/PROJECT.md) `## 기준` P-1~P-8. 위치를 말하는 문장만 바뀌고 나머지는 그대로 성립해야 한다.
- 현재 구조(main `d33175c` 기준, 확인한 사실):
  - 위치는 `src/project/project-dashboard.ts` 한 곳에서 정한다 — `dashboardDirectory = "pace/project-dashboard"`를 `commonGitDirectory(repo.root)` 아래에 둔다(`publishProjectDashboard`). 진입 화면 원본은 `src/dashboard/project/page.html`(표지 `<!-- pace:project-dashboard -->`, PC 경로 없음, `data.js`·`local.js`만 상대 경로로 읽음). `local.js`는 이 PC의 공용 자산 file URL, `data.js`는 자료다. 잠금 파일은 같은 폴더의 `.write-lock`·`.recover-lock`이다.
  - 게시·갱신 호출은 `src/cli.ts`에만 있다(자동 갱신 `refreshProjectDashboard` 7곳, 수동 `publishProjectDashboard`+`openProjectDashboard`). `harness.ts`는 이 모듈을 부르지 않는다.
  - `Repo.mainRoot`(`harness.ts` `openRepo`)는 worktree에서 Git 공용 디렉터리의 부모, main에서는 자기 루트다 — main 체크아웃 경로가 이미 있다.
  - 이 PC의 옛 폴더 `.git/pace/project-dashboard/`에는 `index.html`·`local.js`·`data.js`(약 1MB, 수동 토큰 집계 포함)가 있다.
  - [`docs/DASHBOARD.md`](../../docs/DASHBOARD.md) `## 프로젝트 대시보드` 첫 문단과 [`docs/SECURITY.md`](../../docs/SECURITY.md) `project-dashboard.ts` 행이 옛 위치를 적고 있다.
- 백로그 대시보드 선례([`docs/DASHBOARD.md`](../../docs/DASHBOARD.md) 첫 절, P003): 진입 `backlogs/README.html`은 커밋되고, `backlogs/dashboard/.gitignore`(커밋, `/local.js`)가 PC별 파일을 뺀다. 처음 한 번의 진입 화면·`.gitignore` 생성은 사용자가 커밋한다. 프로젝트 대시보드는 이와 달리 커밋 파일이 없다 — 허브 결정에 따라 PACE가 폴더를 만들 때 `*` 한 줄짜리 `.gitignore`를 함께 둬서 그 `.gitignore`를 포함한 폴더 전체가 Git에 보이지 않게 한다(실현 검증은 팀 몫. 기획 때 빈 임시 저장소에서 `git status --porcelain`이 비고 `--ignored`에 `!! projects/`만 보이며 `git add -A`도 아무것도 올리지 않음을 한 번 봤다).
- `projects/` 판독(확인한 사실 — `src`·`scripts`에서 `projects` 폴더를 나열하거나 이어 붙이는 곳을 훑었다): 폴더를 나열하는 곳은 모두 `P\d{3}_` 접두어(또는 `PROJECT_DIR`)로 거른다 — `harness.ts` `localProjectDirs`(`pace project list`·`findProject`·`nextProjectNumber`), `metrics-index.ts`(`projects/METRICS.md` 비교표), `project-dashboard.ts` `collectProjectDashboard`(프로젝트 목록), `boot.ts`, `agent/call-context.ts`, `agent/review-budget.ts`, `agent/verify-cli.ts`, `mcp/server.ts`, `dashboard/backlog/core.js`. 나머지는 이미 정한 `projects/<P 폴더>`를 이어 붙일 뿐이다(`tokens.ts`·`workspace-registry.ts`의 `projects`는 저장소가 아닌 도구·PACE 홈 폴더). `projects/`에는 공유 목차 `INDEX.md`가 없다 — `README.md`(손으로 쓴 안내)와 `METRICS.md`(P 폴더에서 다시 만드는 비교표)뿐이다. `projects/dashboard/`는 이 판독을 깨지 않는다 — 판독 쪽 `harness.ts` 수정은 필요 없다.
- `harness.ts`가 main 작업본 상태를 보는 곳(확인한 사실 — 대시보드 파일이 Git에 보이면 막히는 곳):
  - `pace project merge`는 main 작업본이 깨끗해야 한다(`isClean`, 약 2393행 "main 작업 트리에 커밋하지 않은 변경이 있다").
  - main 직접 finish는 검사 뒤 범위 밖 변경을 실패로 본다(`finishStrayPaths`, 약 1870행 — 예외는 `backlogs/dashboard/data.js`뿐). 그 뒤 `git add -A`(약 2269행)가 있다.
  - `guardDashboardDrafts`(약 255행)는 `backlogs`·`projects` 아래 **스테이징된** 무관 경로만 막는다.
  - 셋 다 `git status --porcelain` 기준이라 무시된 파일은 보지 않는다. `projects/dashboard/`의 모든 파일이 처음 생성 때부터 무시되면 `harness.ts`를 고칠 필요가 없다. 무시되지 않은 파일이 하나라도 생기면 merge·main 직접 finish가 막힌다.
- 백로그 대시보드 수집(`src/project/dashboard.ts` `scanPaths`)은 `projects/` 아래 추적·미무시 `.md`·`.jsonl`·`.html`을 `backlogs/dashboard/data.js`에 담는다. 이미 `projects/README.md`·`backlogs/README.html`이 들어 있다. 무시된 파일은 빠지므로 `projects/dashboard/`는 수집에 들어가지 않는다.
- 관련 열린 기록(`pace memory show <slug> --project`): `백로그-대시보드-잠금이-추적-파일-삭제-가능`(죽은 PID 잠금 회수가 같은 이름의 추적·사용자 파일을 지우는지 — 프로젝트 대시보드 잠금이 작업본 폴더로 오면 같은 부류의 위험을 본다), `대시보드-local-js-복구-경합`(`local.js` 복구와 잠금 경합). 테스트는 `test/project-dashboard.test.ts`.

- 브레인 (`pace project new` 자동 검색 — 확인 전 후보, 관련 없으면 지운다):
  - `.pace/brain/pages/concept/백로그-대시보드-자동-갱신과-git-경계.md` — 백로그 대시보드 자동 갱신과 Git 경계: 진입 HTML v2·`local.js` Git 밖 분리(P003)와 최초 생성·갱신의 경계. 이 프로젝트의 선례

## 기준

| # | 완료 정의 | 확인 방법 |
|---|---|---|
| P-1 | 수동 재생성(`pace backlog refresh --project-dashboard`)과 자동 갱신은 항상 main 체크아웃의 `projects/dashboard/` 진입 화면과 그 자료를 갱신하고, 수동 재생성은 그 진입 화면을 연다. main에서 실행하든 어느 linked worktree에서 실행하든 같은 한 곳이 바뀌고, worktree 안의 `projects/dashboard/`에는 자료가 생기지 않는다 | 임시 저장소(main + worktree 둘)에서 각각 실행해 바뀐 경로·자료 기준 시각·연 경로 관측 |
| P-2 | `projects/dashboard/`의 어떤 파일(진입 화면·자료·PC별 파일·무시 규칙·잠금·임시 파일, 실패하거나 중간에 죽은 게시가 남긴 것 포함)도 항상 main과 모든 worktree의 `git status`(변경·스테이징·무시되지 않은 새 파일)에 나타나지 않고, `pace project` finish·merge를 막거나 충돌을 만들지 않는다. 어느 저장소에서나 커밋 없이 처음 생성 때부터 그렇다 — PC 전역 제외 규칙 없이도 같다. 이 프로젝트가 커밋하는 파일 중 `projects/dashboard/` 아래 것은 없다(P021 정의 6) | 빈 임시 저장소에서 첫 생성 전후·게시 중단 주입 뒤 `git status --porcelain`·`--ignored`, `git add -A` 뒤 스테이징 없음, 전역 제외 없는 환경, 생성 뒤 main 직접 finish·worktree merge 실행, P023 diff에 해당 경로 없음 |
| P-3 | 진입 화면은 PC 경로를 담지 않고, 같은 PACE 판이면 PC·설치 경로가 달라도 같은 바이트다(PC별 값은 자산 연결 파일에만 있다) | 서로 다른 `PACE_HOME`·설치 경로로 생성해 진입 화면 바이트 비교, 경로 문자열 없음 확인 |
| P-4 | 새 PACE는 `.git/pace/project-dashboard/`를 읽지도 쓰지도 않고, 옛 위치를 찾거나 옛 자료를 옮겨 읽는 장치가 없다(AGENTS.md 구판 호환 금지). 이미 설치한 PC와 다른 저장소는 재설치 뒤 다음 자동 갱신이나 수동 재생성으로 새 위치가 생긴다. main 체크아웃이 없는 저장소(bare 공용 디렉터리)에서는 만들지 않고 기존 실패 경로(자동 갱신은 경고, 수동은 오류)로 알린다 | 옛 폴더가 있는 임시 저장소에서 갱신 → 옛 폴더 바이트·시각 불변, 새 위치 생성 관측, bare 공용 디렉터리 + worktree 저장소에서 경고·오류 관측. 코드에서 옛 경로 문자열 부재 |
| P-5 | 위치 밖 동작은 항상 전과 같다 — 공유 잠금 안 최신 자료·최신 토큰 선택과 원자 교체, 잠금 회수는 PACE 표지와 같은 파일 식별자를 확인하고 소유 프로세스가 없을 때만 삭제(`docs/SECURITY.md` 행 그대로), PACE 표지가 없는 기존 진입 화면·자산 연결 파일 보존, 수동 재생성의 브라우저 열기, 자동 갱신 실패는 경고뿐이고 계기 명령의 출력·종료 코드·기록·커밋은 대시보드가 없을 때와 같음 | 기존 `test/project-dashboard.test.ts`의 해당 사례가 새 위치로 통과, 죽은 소유자 잠금·표지 없는 파일·게시 실패 주입 |
| P-6 | `projects/dashboard/`가 있어도 `pace project list`, 새 프로젝트 번호, `projects/METRICS.md` 비교표, 부트의 프로젝트 판별, 호출 기록의 프로젝트 귀속, 프로젝트 대시보드의 프로젝트 목록은 항상 그 폴더가 없을 때와 같은 결과다 | 폴더 있는/없는 임시 저장소에서 각 명령 결과 비교 |
| P-7 | P021 정의 1~9와 P022 P-1~P-8은 위치를 말하는 부분 밖에서 그대로 성립한다. 기존 백로그 대시보드의 화면·갱신·`backlogs/dashboard/data.js` 커밋 정책·수집 대상은 전과 같다 | P021·P022 검증 재실행, 백로그 화면 대조 |
| P-8 | `docs/DASHBOARD.md` `## 프로젝트 대시보드`와 `docs/SECURITY.md`의 `project-dashboard.ts` 행은 항상 새 위치·무시·잠금·첫 생성 동작과 같은 말을 한다. `npm run check`가 통과한다 | 문서와 코드 대조, 검사 실행 |

## 넘지 않을 선

- owner가 고른 안 A(`projects/dashboard/`, main 체크아웃 한 곳)와 허브가 정한 방법(커밋 파일 없음, 폴더 전체를 Git에서 숨김)을 바꾸지 않는다. 이 방법이 안 되면 멈추고 허브에 올린다.
- 기존 기록(사건 로그·호출 원장·`METRICS.md`·PROJECT.md)은 읽기만 한다. 새 기록 형식·기록 명령·문서 양식 칸을 만들지 않는다. 런타임 의존성을 더하지 않는다.
- 민감 경로(`docs/SECURITY.md` 표): `src/project/project-dashboard.ts`는 고치는 파일이지만 그 안의 쓰기·잠금 회수·게시·브라우저 실행 동작은 위치 변경에 필요한 범위 밖으로 바꾸지 않는다. `harness.ts`(new·done·merge·finish·start), `boot.ts`, `call-hook.ts`는 고치지 않는다. 필요해 보이면 멈추고 허브에 올린다. 옛 `.git/pace/project-dashboard/`를 지우는 코드를 넣지 않는다(허브가 병합·재설치 뒤 이 PC에서 지운다).
- 구판 호환 장치(옛 위치 판독·이전·이중 경로, 옛 토큰 집계 이월)를 만들지 않는다. 기존 백로그 대시보드와 `backlogs/dashboard/data.js` 정책은 바꾸지 않는다.
- 개발·검증 중 실제 main 체크아웃(이 저장소)의 `projects/dashboard/`에 쓰지 않는다 — 임시 저장소·임시 `PACE_HOME`으로 본다. 숨김이 완성되기 전의 코드가 쓴 파일은 main을 변경 상태로 만들어 병합을 막을 수 있다.
- 공유 목차(`INDEX.md`, `index.md`)는 직접 고치지 않는다.

## 닫힌 결정

허브 결정 2026-11-30. 기획 때의 갈림길 6건을 아래처럼 닫았다.

| # | 갈림길 | 결정 |
|---|---|---|
| 1 | 진입 화면이 아직 커밋되지 않은 저장소의 첫 생성 | 해당 없음 — 커밋 파일 없음. 첫 생성부터 폴더 전체가 Git에 보이지 않는다(P-2) |
| 2 | 옛 `.git/pace/project-dashboard/`의 처리 | 코드는 지우지 않고 읽지도 쓰지도 않는다. 병합·재설치 뒤 허브가 이 PC에서 지운다 |
| 3 | 옛 `data.js`의 수동 토큰 집계 | 옮기지 않는다. 병합 뒤 수동 재생성 한 번으로 다시 센다 |
| 4 | 커밋된 진입 화면이 백로그 대시보드 수집에 들어가는 것 | 해당 없음 — 커밋 파일 없음. 무시된 파일은 수집되지 않는다 |
| 5 | main 체크아웃이 없는 저장소 | 만들지 않고 기존 실패 경로로 알린다(P-4) |
| 6 | PACE 갱신이 진입 화면 원본을 바꿀 때 | 해당 없음 — 커밋 파일 없음. 진입 화면도 생성물이라 다시 써도 Git 상태가 바뀌지 않는다 |

## 결정·진행 메모

| 작성일시 | 내용 |
|---|---|
| 2026-11-30 14:13 | 정의 작성 |
| 2026-11-30 14:18 | (기획) 태스크 없음. 바뀌는 곳이 위치 상수와 게시 경로(`project-dashboard.ts`), 진입 화면·무시 규칙 파일, `docs/DASHBOARD.md`·`docs/SECURITY.md` 한 줄씩, 해당 테스트로 한 묶음이고 나누면 같은 파일이 겹친다. `harness.ts` 판단: 판독 쪽은 모두 `P\d{3}_`로 걸러 수정이 필요 없다. 상태 검사 쪽(merge `isClean`, main 직접 finish `finishStrayPaths`·`add -A`)도 대시보드 파일이 무시되면 수정이 필요 없다 |
| 2026-11-30 14:22 | (허브 결정 2026-11-30) 방법을 바꾼다 — owner 목표는 "보이는 폴더"이고 진입 화면 커밋은 허브가 설명한 방법이었다. `projects/dashboard/`에는 커밋 파일이 없고, PACE가 폴더를 만들 때 `*` 한 줄 `.gitignore`를 함께 둬서 폴더 전체를 Git에서 숨긴다(실현은 팀이 검증, 안 되면 멈추고 허브에). 기준 P-2·P-3을 고치고 결정 1·4·6은 해당 없음으로 닫았다. 2: 옛 폴더는 코드가 지우지 않고 허브가 병합·재설치 뒤 지운다. 3: 토큰 집계는 옮기지 않고 병합 뒤 수동 재생성 한 번. 5: main 체크아웃이 없으면 만들지 않고 기존 실패 경로로 알린다. B·C 버린 이유는 허브가 owner에게 말한 것으로 고쳤다. `harness.ts` 수정 불필요 판단은 유지 |
| 2026-11-30 13:40 | (허브 판단) 예상 — P022(화면·자료 4요소) 러닝 49분·Codex 출력 약 13만. 이번은 위치 상수·게시 경로·숨김 규칙·문서·테스트: 약 40~60분, Codex 출력 약 10만. **프로젝트 예산: 시간 2시간, 작업자 출력 20만 토큰.** 닿으면 멈추고 위치와 남은 일을 허브에 보고한다 |
| 2026-11-30 14:27 | (main 판단) P-1의 linked worktree는 PACE가 같은 저장소의 main 체크아웃을 확정한 경우다. Git에서 primary 경로를 제공하지 않는 separate-git-dir 배치와 bare에서는 추정 경로에 쓰지 않고 상태를 경고·오류로 알린다. |
| 2026-11-30 17:20 | (허브 판단) 병합 전 교차 검토(Claude pace-reviewer, 01ed068 → 재검토 c57a86b pass). should_fix 1(main을 cwd로 둔 체인·daemon 호출이 projects/dashboard/ 변경을 무시 파일 변경으로 오탐)은 P-5 회귀로 보고 반영(24399d7). should_fix 2(PROJECT-CLOSE 일부 관측의 커밋된 증거 없음)는 검토자의 코드 경로 추적(harness 상태 검사는 무시 파일을 보지 않음, projects/ 판독은 P###_만)으로 받아들이고 화면은 병합 뒤 허브가 실제로 연다. nit: SECURITY 임시 폴더 기록 반영, `projects/` 없으면 대시보드를 만들지 않음(P-1의 '항상'을 프로젝트 있는 저장소로 좁힘 — 허브 결정으로 기록), snapshot 제외가 PACE 외 저장소의 같은 경로에도 적용됨·dashboardGit 중복은 그대로. 075f373의 재마감 실패는 보안 검사가 아니라 시간 의존 시험 '호출 프로세스가 강제 종료돼도 독립 감시자가 자식 그룹을 회수한다'(6.4초) 실패였다 — 보안 검사는 통과. 지표 실패 분류(metrics.ts failureReason)가 출력 속 '비밀' 단어로 security로 오분류한 것은 후속 |
