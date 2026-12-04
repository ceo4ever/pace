# P027 대시보드 화면 자산을 저장소 안으로 복사 — 마감

[프로젝트 계약](PROJECT.md)

## 기준 대조

| # | 결과 | 근거 |
|---|---|---|
| P-1 | 통과 | 임시 설치본에서 만든 HTML·로더·CSS·JS를 검사했다. 설치본 두 개의 app 경로를 옮긴 뒤 Chrome 158.0.8127.108 headless에서 두 화면의 본문과 스타일을 확인했다. 기본 file 열기와 HTML 폴더만 제공하는 별도 localhost CSP 환경에서 각각 렌더됐다. Chrome DevTools의 요청 기록에서 백로그는 data·local·style·core·app, 프로젝트는 data·local·style·backlog 공통 스타일·app을 각 진입 HTML 폴더 아래에서 읽었다. |
| P-2 | 통과 | 서로 다른 임시 PACE_HOME과 설치 경로에서 같은 저장소의 init·refresh 전후 Git status가 비었다. 백로그 진입 HTML과 기존 무시 규칙에는 diff가 없다. 기존 버전에서 만든 두 화면을 올린 브라우저 검증용 저장소에서도 전환 뒤 Git status가 비었다. |
| P-3 | 통과 | 복사본과 설치본의 바이트를 대조했다. 다른 설치본의 수정된 파일을 가져오고 이전 설치본에만 있던 CSS를 정리하는 것을 두 화면에서 확인했다. |
| P-4 | 통과 | 옛 PACE 생성 로더는 init·refresh로 전환됐고, 같은 구조의 파일에 사용자 경로나 코드를 더하면 보존됐다. 브라우저 검증용 저장소는 c2271ce2의 CLI로 생성하고 새 CLI로 전환했다. |
| P-5 | 통과 | 백로그 init·refresh·인덱스 기반 하네스 갱신·adopt-opal과 프로젝트 자동·수동 게시에서 결과를 확인했다. |
| P-6 | 통과 | 강제로 추적한 파일, 자산 위치와 같은 이름의 사용자 폴더, 수정한 자산·로더·진입 HTML, 자산을 대신한 링크와 그 대상을 보존했다. 로더 쓰기와 OPAL 등록 실패 때 이번 작업이 만든 자산을 되돌리는 경로를 검사했다. |
| P-7 | 통과 | 아래 정본 반영 표에 연결했다. |
| P-8 | 통과 | 마감 영수증의 `checkStatus`로 확인한다. main을 포함한 워크트리에서 `npm run check`를 실행한다. Orca 환경 설정에 따라 브라우저 E2E를 끄고 P-1의 두 화면 렌더를 별도로 검증했다. |

[백로그 CLI 회귀](../../test/dashboard-init.test.ts) · [자료와 개발 스크립트 회귀](../../test/backlog-dashboard.test.ts) · [프로젝트 게시 회귀](../../test/project-dashboard.test.ts) · [OPAL 전환 회귀](../../test/adopt-opal.test.ts)

## 보안

Git 인덱스에 있는 복사본 경로는 처리하기 전에 거부한다. 백로그 자산 폴더는 무시 규칙과 완성된 복사본을 함께 배치한다. 게시가 성공하면 이전 복사본 중 생성 당시 목록과 해시가 맞는 단일 링크 일반 파일만 제거한다. 사용자 파일이나 수정된 복사본이 남은 묶음은 보존한다. 링크와 중첩 Git 경로는 거부한다. PACE 게시 간에는 잠금으로 직렬화하며 같은 사용자 권한의 다른 프로세스가 검사 직후 경로를 강제로 바꾸는 경우에는 원자성을 보장하지 않는다. [보안 정본](../../docs/SECURITY.md)

## 계약 밖 코드 변경

`src/dashboard/backlog/core.js`의 `resolvePath`를 `new URL(rel, 'https://local.invalid/'+base)`에서 문자열 경로 계산으로 바꿨다. 이 파일이 이제 복사 자산이어서 P-1의 절대 URL 회귀 검사(`test/dashboard-init.test.ts` `assertNoAbsoluteAssets`)가 그 가짜 기준 URL 문자열에 걸린다. main판으로 되돌리면 그 검사가 실패하는 것을 확인했다. 검토 지적에 따라 처음 재작성에서 생긴 동작 차이(`.`·`..`로 끝나는 링크가 null 대신 폴더 경로가 되던 것)를 없앴다. 두 판을 고정 사례와 무작위 링크 20만 건으로 대조해 결과가 모두 같았다. 회귀 시험에 폴더 링크 사례를 넣었다.

## 정본 반영

| 정본 | 결과 | 비고 |
|---|---|---|
| [docs/DASHBOARD.md](../../docs/DASHBOARD.md) · [docs/README.md](../../docs/README.md) | 반영 | 파일 복사, 상대 로더, Git 제외, 업데이트 경로를 반영했다. |
| [init 안내](../../src/project/dashboard-init.ts) · [OPAL 가져오기](../../docs/ADOPT-OPAL.md) | 반영 | 실제 복사 위치와 전환 결과를 안내한다. |
| 브레인 | 반영 | P003의 PC별 Git 변경 방지 목적과 P027에서 참조 대상을 바꾼 계기를 기록했다. [백로그 대시보드 자동 갱신과 Git 경계](../../.pace/brain/pages/concept/백로그-대시보드-자동-갱신과-git-경계.md) · [OPAL 전환 결정](../../.pace/brain/pages/concept/opal-가져오기-adopt-opal-결정과-함정.md) |

## 남은 일

허브가 병합 후보를 독립 검토하고 main 병합과 설치를 맡는다. 실제 Orca 문서 미리보기는 설치 뒤 owner 환경에서 두 화면으로 확인한다.

## 지표

[지표 집계](METRICS.md) · [사건 로그](log.jsonl)
