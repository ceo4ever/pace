# P027 대시보드 화면 자산을 저장소 안으로 복사

- 상태: 병합 대기
- 규모: 작은 프로젝트(태스크 없음)
- 예상: 약 2~3시간(P026 1~1.5시간 선례에 백로그·프로젝트 두 화면, 기존 저장소 전환, 브라우저 검증, 정본 반영을 더함)
- 출처: 대화 2026-12-04 — owner가 Orca 내장 브라우저에서 두 대시보드가 열리지 않는 것을 확인, 허브 결정 "화면 자산을 열람 HTML 옆 Git 밖 위치로 복사"
- 브랜치: `project/P027` · worktree: `../pace.wt/P027/`
- 작업자: <!-- 이 프로젝트만 다른 도구로 띄울 때 이름 하나: claude · codex · cursor · antigravity 등. 정하지 않으면 비워 둔다 → 정의서 `작업자 도구:` → 지금 세션 도구 -->
- 작업자 역할: pace-project-lead <!-- 팀 구성원 이름 하나. 생략하면 역할 없음. 도구는 위 작업자 줄/--agent로 고른다 -->
- 시작: 2026-12-04

## 목적

백로그 대시보드(`backlogs/README.html`)와 프로젝트 대시보드(`projects/dashboard/index.html`)가 저장소 밖 파일을 읽지 않고 열리게 한다. 화면이 쓰는 CSS·JS는 이 PC의 PACE 설치본(개발 CLI면 그 checkout)에서 열람 HTML과 같은 폴더 또는 그 하위의 Git 제외 위치로 복사한다. `local.js`는 상대 경로로 그 복사본을 가리킨다. 이렇게 하면 Orca 내장 브라우저나 Safari처럼 로컬 파일 접근을 HTML 폴더 안으로 제한하는 브라우저에서도 owner가 두 화면을 볼 수 있다. 커밋되는 파일은 PC마다 같은 바이트를 유지하고, PACE를 업데이트한 뒤 refresh나 init을 실행하면 복사본도 새 설치본으로 바뀐다.

## 재료

- owner 실측(2026-12-04)
  - Orca 내장 브라우저에서 백로그 화면은 "PACE 공통 대시보드를 불러오는 중입니다…"에서 멈춘다. 프로젝트 화면은 "화면 자산을 읽지 못했어요"를 보인다.
  - 같은 폴더의 `data.js`는 읽힌다(데이터 기준 시각 표시). 막히는 자산은 `local.js`가 넣는 저장소 밖 file URL이다. 백로그는 `file:///…/.pace/app/src/dashboard/backlog/{style.css,core.js,app.js}`, 프로젝트는 `window.PACE_PROJECT_ASSETS = file:///…/.pace/app/src/dashboard/project/`를 쓴다.
  - owner 말로는 이전에는 Orca에서 잘 열렸다. Orca 앱은 2026-12-04에 1.4.290으로 업데이트되었다(`/Applications/Orca.app` app.asar 수정 시각).
  - 허브 확인(Orca 1.4.290 `main-runtime.js`): 로컬 HTML은 "Document preview"에서 `orca-preview://` 커스텀 프로토콜로 제공된다(grant 기반: grantId와 relativePath). 이 세션은 `onBeforeRequest`에서 `orca-preview://`·`devtools://`·`data:`·`blob:` 외의 요청을 모두 취소하므로 `file://` 설치본 URL은 막힌다. 응답 CSP는 `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'`이다. 프로젝트 page.html의 `protocol !== "file:"` 검사는 `orca-preview://`에서 그 자체로 실패한다.
  - Chrome 일반 실행(headless)에서는 지금도 정상 렌더된다. 따라서 Chrome에서 렌더된다는 사실만으로는 수정 전후를 구별할 수 없다(기준 P-1 참고).
- 현재 코드(main `c2271ce2`)
  - 백로그: `src/project/dashboard-layout.ts`. `renderLocalLoader`·`sharedAssetUrls`가 file URL을 만들고, `ensureLocalLink`·`isGeneratedLocal`이 local.js 소유를 판별한다. `.gitignore` 규칙은 `/local.js` 한 줄이며 기존 파일은 고치지 않는다. 호출처는 `dashboard-init.ts:132`(init), `dashboard.ts:209` `linkThisPc`(refresh·하네스 자료 갱신, `createIgnore: false`), `adopt-opal.ts:565`이다.
  - 프로젝트: `src/project/project-dashboard.ts`의 `publishProjectDashboard`. `assetLink`가 `PACE_PROJECT_ASSETS` file URL을 쓰며, `projects/dashboard/`는 `.gitignore`(`*`)로 폴더 전체가 Git에서 빠진다. `src/dashboard/project/page.html`은 `new URL(window.PACE_PROJECT_ASSETS)`(기준 URL 없음)와 `protocol !== "file:"`로 검사하므로 상대 경로를 그대로 받지 못한다. 이 page.html은 생성물로 Git 제외 폴더에 복사된다.
  - `dashboardState`·init은 `backlogs/dashboard/{style.css,core.js,app.js}`(`LEGACY_UI`)가 있으면 옛 복제형 화면으로 판정한다. 옛 저장소에서는 이 파일들이 Git 추적 파일일 수 있다.
- 바뀌는 결정: P003(2026-11-18)은 "프로젝트에 공용 JS/CSS를 복제하지 않는다, 화면은 설치본을 file URL로 참조한다"로 정했다. 그 결정의 목적은 커밋 파일에 PC 경로를 두지 않는 것, 그리고 설치본 업데이트를 화면에 바로 반영하는 것이었다. 이번 실측에서 저장소 밖 file URL 참조 자체를 막는 브라우저가 있다는 것이 확인되어 참조 방식을 바꾼다. 커밋 파일에 PC 경로가 없다는 원칙은 유지한다. 복사본은 Git 밖에 두고, refresh·init이 설치본과 맞춰 업데이트 반영도 지킨다.
- 정본(바뀌는 서술): `docs/DASHBOARD.md` 5·7·13·17·23행("프로젝트에 JS/CSS를 복제하지 않는다", "local.js는 공용 자산 file URL", "조회 PC에는 PACE 설치본이 필요"), `docs/README.md` 59·130행, `src/project/dashboard-init.ts` 134~136행 안내 문구, 브레인 `.pace/brain/pages/concept/백로그-대시보드-자동-갱신과-git-경계.md` "공통 설치본과 프로젝트별 자료" 절.
- 관련 열린 이슈: 메모리 `백로그-대시보드-잠금이-추적-파일-삭제-가능`. `backlogs/dashboard`의 잠금 복구가 같은 이름의 추적·사용자 파일을 지울 수 있다는 내용이다(`src/project/dashboard.ts:31-55`). 이번 프로젝트는 같은 폴더에서 새로 복사·삭제하는 파일이 이 부류의 피해를 내지 않게만 한다. 이슈 자체는 해결하지 않는다.
- 브레인 (`pace project new` 자동 검색 — 확인함):
  - `.pace/brain/pages/concept/백로그-대시보드-자동-갱신과-git-경계.md` — P003 공용 설치본 참조와 local.js 분리 결정, Git 경계

## 기준

| # | 완료 정의 | 확인 방법 |
|---|---|---|
| P-1 | 백로그·프로젝트 두 화면 모두, 임시 PACE_HOME 설치본으로 init·refresh·프로젝트 대시보드 게시를 실행하면 열람 HTML 기준 상대 경로(같은 폴더·하위)로만 자산을 읽고 렌더된다. 화면이 특정 프로토콜(`file:`)을 요구하지 않는다 | 핵심 검사: 생성된 HTML·`local.js`·복사 자산 전체에 절대 URL(`file:`·`http(s):`·`//`·드라이브·절대 경로)이 하나도 없는지 회귀 시험으로 확인한다. 보조 검사: 임시 설치본을 지우거나 옮긴 상태에서 headless Chrome(`--allow-file-access-from-files` 없음)으로 두 화면을 열어 본문이 렌더되고 실제로 요청된 리소스 URL이 모두 해당 HTML 폴더 아래인지 확인한다 |
| P-2 | 커밋되는 파일은 PC에 따라 바이트가 달라지지 않는다. `backlogs/README.html`은 바뀌지 않으며, init·refresh 전후로 `git status --porcelain`에 새 항목이 생기지 않는다(복사본·local.js는 Git 제외) | 임시 저장소에서 서로 다른 두 PACE_HOME 경로로 실행해 추적 파일 바이트와 `git status`를 비교한다 |
| P-3 | 설치본 자산이 바뀐 뒤 refresh(또는 init)를 실행하면 복사본이 새 내용과 같아진다. 원본에서 없어진 PACE 자산이 복사본 위치에 남지 않는다 | 임시 설치본의 자산을 바꾸거나 지우고 refresh한 뒤 복사본을 원본과 대조한다 |
| P-4 | 지금처럼 옛 file URL판 `local.js`(PACE 생성본)가 있는 저장소도 refresh 또는 init 한 번으로 새 방식으로 바뀐다. 수동 삭제는 필요 없다. 옛 판독 경로를 따로 두지 않고 새 형식 하나로 바꾼다 | 옛 생성본 local.js를 둔 임시 저장소에서 refresh·init을 실행해 결과와 렌더를 확인한다 |
| P-5 | local.js와 복사본을 만드는 모든 경로(백로그 init, refresh·하네스 자료 갱신, adopt-opal 전환, 프로젝트 대시보드 게시)가 같은 결과를 낸다 | 경로별 회귀 시험 |
| P-6 | 복사·덮어쓰기·삭제는 PACE 소유가 확인된 Git 제외 위치 안에서만 일어난다. Git 추적 파일, 심링크, 사용자 파일은 지우거나 덮어쓰지 않는다 | 같은 이름의 추적 파일·심링크·사용자 파일을 둔 임시 저장소에서 보존되는지 확인하는 회귀 시험 |
| P-7 | 정본이 새 방식을 서술한다. `docs/DASHBOARD.md`·`docs/README.md`·init 안내 문구·브레인 페이지에 "복제하지 않는다", "file URL로 참조" 서술이 남지 않고, P003 결정이 바뀐 이유가 브레인에 남는다 | 마감 정본 반영 표 |
| P-8 | `npm run check` 통과(Orca 안이면 `PACE_SKIP_BROWSER_E2E=1`). 기존 무관 실패는 구분해 보고한다 | 실행 결과 |

Orca 실기 확인은 허브가 병합한 뒤 owner 화면에서 한다. 이 프로젝트의 완료 조건이 아니다.

## 넘지 않을 선

- `backlogs/README.html`(`src/dashboard/backlog/page.html`)의 바이트를 바꾸지 않는다. 커밋되는 파일에 PC 경로를 넣지 않는다.
- 화면 자산은 열람 HTML 기준 상대 경로(같은 폴더·하위)로만 읽는다. `file://`·외부 CDN·절대 경로는 쓰지 않는다. 인라인 스크립트·스타일은 허용된다(Orca CSP `'unsafe-inline'`).
- 복사본은 심볼릭 링크나 하드 링크가 아닌 실제 파일 복사로 만든다. Orca grant 읽기가 실경로를 검사할 수 있기 때문이다.
- 자산은 `<script>`·`<link>`로 읽는다. fetch·XHR로 바꾸지 않는다.
- 복사본을 `backlogs/dashboard/` 바로 아래 `style.css`·`core.js`·`app.js` 이름으로 두지 않는다. 이 이름은 `LEGACY_UI` 판정과 옛 추적 파일에 겹친다.
- 복사·삭제 대상은 PACE가 만든 Git 제외 위치의 파일로 한정한다. 열린 잠금 이슈(`백로그-대시보드-잠금이-추적-파일-삭제-가능`)의 해결은 범위 밖이다. 고칠 일이 보이면 메모리 idea·issue로 남긴다.
- 구판 호환 장치(옛 file URL 판독 경로, 이중 판독, 표지)를 만들지 않는다. 옛 local.js는 한 번 새 형식으로 바꾼다.
- 기존 사용자 `.gitignore` 규칙을 조용히 고치지 않는다. 커밋된 `backlogs/dashboard/.gitignore` 내용을 바꿔야 하는 설계라면 착수 전에 허브에 묻는다(결정 메모 참고).
- 실제 저장소(main 작업본)에서 `pace backlog init·refresh`를 실행해 확인하지 않는다. 검증은 임시 저장소와 임시 PACE_HOME에서 한다.
- 설치(`scripts/install.*`)·병합·푸시는 허브가 main에서 한다.

## 보안 영향

새로 쓰고 지우는 파일이 생긴다. 쓰기와 삭제는 PACE 소유가 확인된 Git 제외 경로로 한정하고, 심링크와 경로 탈출을 거부한다. Git 추적 여부도 확인한다. 기존 `ensureLocalLink`·`ensureDashboardDirectory`의 안전 경계(realpath 일치, Git 추적 거부, 이번에 쓴 파일만 되돌림)를 복사본에도 적용한다.

## 태스크

| T | 이름 | 상태 | 커밋 |
|---|---|---|---|

## 결정·진행 메모

| 작성일시 | 내용 |
|---|---|
| 2026-12-04 22:21 | 정의 작성 |
| 2026-12-04 22:40 | 계약 작성(기획자). 착수 전 허브 결정 대기 세 건은 다음과 같다. ① 백로그 복사본의 Git 제외 방식: 커밋된 `backlogs/dashboard/.gitignore`에 줄을 더하거나, `projects/dashboard`처럼 `*` 한 줄짜리 `.gitignore`를 가진 하위 폴더를 원자적으로 배치한다. 추천은 하위 폴더 방식이다. 커밋 파일이 바뀌지 않고 refresh도 Git 변경 없이 만들 수 있다. 앞 방식은 기존 저장소마다 init과 1회 커밋이 필요하고, refresh(`createIgnore: false`)는 이를 만들지 못한다. ② 옛 file URL판 local.js의 소유 판별: 첫 줄 PACE 표지와 생성 형태로 덮어쓸지, 수동 삭제를 안내할지 정한다. 추천은 생성 형태 일치 시 덮어쓰기(P-4)다. ③ 브라우저 렌더 검증을 자동 시험으로 둘지 마감 1회 증거로 둘지 정한다. 추천은 1회 증거와 HTML·local.js 경로 회귀 시험의 조합이다. 마감 검사가 Chrome 유무에 따라 달라지지 않게 하려는 것이다 |
| 2026-12-04 22:50 | 허브 결정: ① 하위 폴더 + `*` 한 줄 `.gitignore` 원자 배치(커밋 파일 불변). ② 생성 형태 일치 시 덮어쓰기(P-4). ③ 마감 1회 렌더 증거 + 절대 URL 회귀 시험. 근거: 기획자 추천과 같음 — 커밋 파일·Git 상태 불변, 기존 PC는 refresh 한 번으로 전환, 검사 결과가 Chrome 유무에 따라 달라지지 않음 |
