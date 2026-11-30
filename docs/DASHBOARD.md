# 백로그 대시보드

정의서 [`docs/README.md`](README.md)에서 옮긴 상세다. 정의서에는 한 줄 요약과 이 문서 링크만 남는다.

공통 화면·스타일·레이아웃 정본은 `src/dashboard/backlog/`다. 설치 시 PACE app에 포함되며 각 프로젝트 화면은 실행한 PACE 패키지의 공용 자산을 file URL로 불러온다. 설치 CLI로 생성하면 설치본을 참조한다. 화면을 고쳐 PACE를 업데이트하면 공용 참조를 쓰는 프로젝트 화면도 새로고침 시 같은 코드를 사용한다. 프로젝트에 JS/CSS를 복제하지 않는다.

PC 경로는 커밋되는 파일에 두지 않는다. 진입 HTML `backlogs/README.html`(표지 `pace:backlog-shared:2`)은 모든 PC에서 같은 바이트이고 `dashboard/data.js`와 `dashboard/local.js`만 읽는다. `backlogs/dashboard/local.js`는 이 PC의 공용 자산 file URL을 담아 CSS를 붙이고 core → app 순서로 실행하는 PC별 파일이며, init이 함께 만드는 `backlogs/dashboard/.gitignore`(커밋)로 Git에서 빠진다. local.js가 없으면(새 clone·worktree) 화면은 `pace backlog init` 안내를 보이고, 다음 refresh·하네스 자료 갱신이나 init이 만든다. refresh는 수정하지 않은 v2 진입점이고 제외가 이미 될 때만 local.js를 맞추며 Git 변경을 새로 만들지 않는다. 안전 경계: 제외는 `backlogs/dashboard/.gitignore`가 실제로 빼는지(`git check-ignore -v` 출처, 부정 규칙 아님)로 판단해 이 PC에만 있는 규칙에 기대지 않고, 기존 .gitignore는 고치지 않으며(맞지 않으면 init 실패), Git이 추적 중인 local.js나 사용자가 고친 local.js(URL 줄만 다른 생성본이 아님)는 쓰지 않고, 부분 실패는 이번에 쓴 파일만 되돌린다. 설치본 file URL을 직접 담은 v1 진입점(`pace:backlog-shared:1`)은 수정하지 않은 생성본일 때 init이 v2로 바꾸며, 이 한 번의 HTML·.gitignore 변경은 사용자가 커밋한다. init은 자동 add/commit을 하지 않으며 하네스의 초안·미커밋 변경 보호를 우회하지 않는다.

프로젝트별 생성 자료는 `backlogs/dashboard/data.js`에 둔다. 이 경로는 기존 Git 인덱스·자동 커밋 정책을 유지한다. 원본 문서를 직접 편집한 뒤 `pace backlog refresh`로 자료를 갱신하며 화면 새로고침은 이미 생성된 자료만 다시 연다. 자료 수집의 Git ignore/info-exclude·민감/숨김·symlink·크기 제한과 실패 시 snapshot 보존 규칙은 유지한다.

대시보드가 설치된 저장소에서 `pace project start`는 Git 공용 설정에 데이터 파일 전용 merge driver와 재생성 훅을 등록한다. 프로젝트 브랜치에서 Git merge나 rebase가 끝나면 결합된 인덱스의 추적 자료로 데이터를 다시 만든다. 재생성 결과는 작업본에 남고 finish가 마감 커밋에 담는다. 사용자 훅이나 merge driver가 이미 있으면 경고하고 보존한다.

opi 신규·기존·최신화 마무리는 `pace backlog init`을 실행한다. 새 프로젝트에는 진입 HTML·자기 자료·`.gitignore`와 이 PC의 local.js만 생성한다. PC/PACE 설치 경로가 바뀌면 init이 local.js만 다시 쓴다 — 커밋되는 파일은 바뀌지 않는다. 공용 참조가 아닌 기존 화면은 바이트를 보존하고 전환하지 않았음을 알린다. 추가 사용자 파일은 제거하지 않는다.

Git 작업 트리 안에서는 상위 저장소 루트를 사용하며 없으면 현재 폴더에서 git init한다. Git 실행/조회 오류는 부재로 오인하지 않는다. HOME/파일시스템 루트 자체는 새로 초기화하지 않는다. 자동 add/commit/remote/push는 하지 않는다. 생성 실패 후 새 .git은 보존하고 재시도 방법을 알린다. unborn 상태에서도 대시보드 생성·갱신·조회는 가능하지만 new/brief와 프로젝트 하네스는 첫 commit/main 조건이 필요하다.

refresh는 기존 완성 대시보드만 갱신한다. 완전 부재는 init 안내 후 건너뛰고 부분 상태는 기존 파일을 보존해 복구 안내 오류를 낸다. 저장소 개발용 대안은 node scripts/backlog-dashboard.ts이며 설치본에는 scripts가 포함되지 않는다. 조회 PC에는 PACE 설치본이 필요하고 별도 웹서버는 사용하지 않는다.

각 BACKLOG.md의 `- 프로젝트 기준 경로: projects/`는 저장소 루트 기준이며 생략하면 같은 기본값을 쓴다. 보관 시 projects/backup/으로 한 줄을 바꾸며 backlogs/backup/BL…/으로 백로그를 이동해도 목록·ID·태스크·자료 연결은 유지한다. 이동 전 상대 링크는 조회 시 대응하며 원문은 일괄 재작성하지 않는다.

## 프로젝트 대시보드

`pace backlog refresh --project-dashboard`는 현재 Git 저장소의 프로젝트 자료를 다시 만들고 기본 브라우저에서 연다. main과 linked worktree는 Git 공용 디렉터리의 `pace/project-dashboard/`를 공유한다. 공용 진입 HTML의 원본은 `src/dashboard/project/page.html`이다. `local.js`가 이 PC의 공용 자산 경로를 담고, `data.js`가 프로젝트 자료를 담는다. 화면과 자료는 체크아웃의 인덱스 및 작업 파일과 독립적이다.

자동 갱신은 `project new·start·task·done`, `backlog new·brief`, 설치된 백로그의 `backlog refresh`가 성공 결과를 확정한 뒤 실행한다. 새 자료가 실패하면 경고하고 계기 명령의 결과를 돌려준다. `finish·merge` 이후에는 다음 갱신 명령 또는 수동 재생성으로 새 상태를 보인다. 화면 새로고침은 생성된 파일을 다시 읽는다.

`generated`는 `pace project stats`와 공유하는 시간 집계의 기준 시각이다. 고를 수 있는 프로젝트는 `pace project list`와 같다. 집계와 기록은 `statsRepo`가 고른 체크아웃을 읽는다. `metrics`에는 같은 기준 시각의 시간·게이트·질문·검토 지표가 있다. `events`에는 검증된 사건 행이 있으며 `note`와 게이트 알림 건수를 포함한다. `tokens`에는 수동 집계 시각(`countedAt`), 도구별 작업자·코디네이터·태스크 합계, 역할 보고 토큰과 호출 원장 집계가 들어간다. 자동 갱신은 프로젝트별 이전 `tokens`를 그대로 이월한다. 미집계 값은 `null`이다. 게시 시 공유 잠금 안에서 최신 자료와 최신 수동 토큰 집계를 선택한 뒤 원자 교체한다.

수집 중 `log.jsonl`이 바뀌어 기존 `stats` 검증에서 입력 변경을 감지하면 이전 생성본을 유지한다. 다음 계기 명령이나 수동 재생성으로 다시 읽을 수 있다. 최신 자료와 토큰은 OS 시계 기준으로 비교한다. OS 시계가 뒤로 바뀌면 시간이 따라잡힐 때까지 이후 수집 결과가 이전 생성본을 대체하지 못할 수 있다. 게시 잠금의 소유 프로세스가 종료됐고 파일이 그대로이면 다음 게시가 그 잠금을 회수한다.

칸반은 계약의 태스크 이름과 사건 순서를 사용한다. 사건이 없는 태스크는 대기, `task_start` 뒤에는 진행, 게이트·검토 사건 뒤에는 검토, `task_done` 뒤에는 완료다. 게이트 실패에서 그 태스크의 다음 성공 게이트 또는 완료까지는 실패 표시를 보인다. 간트는 상태가 바뀐 두 사건 사이를 작업·검토·게이트 실패 구간으로 표시하고 `stats`의 질문 짝짓기에서 질문 대기 구간을 얻는다. 열린 구간의 `end`는 `null`이고 화면에 자료 기준 시각까지 표시된다.

### 자비스 제안

프로젝트 자료를 만들 때 네 경우를 읽는다. 병합 대기·완료 프로젝트는 owner가 할 다음 행동이 없으므로 네 경우 모두 제안하지 않는다.

- 미마감 프로젝트의 연결된 질문은 기존 `requestId` 판독으로 짝을 확인한다. 연결된 사용자·코디네이터 답이 기록되면 제안에서 빠진다. 남은 질문은 최초 발생 시각이 오래된 순으로 표시한다. 경과 기준은 화면을 연 시각이다.
- 식별자가 없는 질문·답은 연결 확인 안 됨으로 표시한다. 열린 질문 수에서 제외한다.
- 유효한 게이트를 프로젝트 또는 태스크 범위로 묶는다. 각 범위의 마지막 결과가 실패일 때 재검증을 제안한다. 다른 태스크의 성공은 그 제안을 닫지 않는다.
- 프로젝트의 출처가 가리키는 main 체크아웃의 백로그에서 첫 미결 표와 답이 빈 정의 질문을 읽는다. main의 결정 사항은 활성 작업트리 동기화 전에도 다음 게시에 반영된다. 해결된 질문에 답을 쓰거나 미결 표에서 없애면 다음 게시에서 제안이 빠진다.

근거 링크는 검증한 저장소 안 원본을 연다. 로그 근거에는 파일과 사건 종류·시각을, 백로그 근거에는 파일과 절·항목 번호를 표시한다. 사건과 문서의 문자열은 텍스트로 그린다.
