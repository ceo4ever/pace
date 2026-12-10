# PACE

LLM CLI 세션 시작 훅으로 올라오는 개인 비서 에이전트. TypeScript, Node 24+에서 빌드 없이 실행, 런타임 의존성 없음.

방향: 최신 AI에 목표만 주고, 도구는 되돌릴 수 없는 일만 막고, 실수에서 배운다. 규칙·검사·양식을 더하기 전에 `docs/PRINCIPLES.md`에 비춘다 — 어긋나면 만들지 않는다.

## 명령

- 검사: `npm run check` (타입 검사 `tsc` + `node --test`)
- 개발 중 테스트: 바뀐 파일의 테스트만 `node --test <파일>`로 직접 실행한다. 전체 검사(`npm run check`)는 마감 때 1회만 실행한다. 마감 검사의 대상은 main을 반영한 worktree다. 마감 검사 순서는 pace-project-dev의 `references/finish.md`를 본다. worktree 안의 check·done·태그 커밋은 절차·형식 지적을 알리기만 한다(`docs/README.md`).
- 실행: `./bin/pace.ts <명령>` — 개발·테스트는 `PACE_HOME`을 임시 폴더로 지정한다. `~/.pace`은 설치 때 복사한 설치본이다 — 소스 변경은 `bash scripts/install.sh`를 다시 실행해야 반영된다

## 꼭 지킬 것

- 상대 import는 `.ts` 확장자를 붙이고, 타입 전용 문법만 쓴다(`erasableSyntaxOnly` — enum·namespace 금지).
- 구판 호환 장치(별도 경로·표지·이중 판독)를 만들지 않는다 — 형식이 바뀌면 신판 하나로 고치고, 이미 커밋된 기록·원본은 한 번 이전하거나 판독만 허용한다. 설치본은 재설치로 맞춘다.
- `pace boot`는 어떤 오류에도 종료 코드 0과 유효한 훅 형식을 낸다. 세션 시작을 막지 않는다.
- 공유 목차(`INDEX.md`, `index.md`)는 직접 고치지 않고 파일 목록에서 다시 만든다.
- `scripts/install.ps1`은 UTF-8 BOM을 유지한다 — PowerShell 5.1이 BOM 없는 파일의 한글을 깨뜨린다. 스크립트로 고친 뒤 `head -c3`로 `efbbbf` 확인.
- 설치 스크립트는 설치까지만 한다 — 성공하면 결과 한 줄만, 실패할 때만 상세 출력. 온보딩 실행·안내 없음.
- 백로그(`BL{YYMMDD}_{NN}_이름/`) → 프로젝트, 브리프(영어 brief, `BR{NN}_이름.md`) → 같은 번호 태스크. 상태를 바꾸면 `BACKLOG.md` 현황 표도 고친다(`pace project done`은 함께 갱신). 완료 백로그에는 덧붙이지 않고 새 백로그·메모리 `idea`로 발의한다.
- 작은 일이 아니면 프로젝트(`pace project`)로 한다. worktree 관리 명령과 파일 위치는 `pace-project-dev` 스킬. 허브가 main에서 병합하고, owner가 결과 보고를 읽고 푸시를 결정한다. 작은 일은 main 작업본에서 검사 통과 뒤 직접 커밋한다. 설치(`scripts/install.*`)는 main에서만 한다.
- `docs/README.md` 환경의 하네스 라벨(`검사`·`보안 검사`·`worktree 준비`)은 이름을 바꾸지 않는다 — `pace project`가 읽는다.
- 테스트 하네스 불문율: 검사 스크립트 총합은 200줄을 넘기지 않는다. 자체 캐시·AST 의존성 분석기·커스텀 E2E 프레임워크·커스텀 HTML 리포트 생성기를 만들지 않고 표준 도구만 쓴다. 작업 중에는 바뀐 파일의 테스트만 직접 돌리고 전체 검사는 마감 때 1회만 실행한다.

## 더 보기

- 작업 시작 때: `docs/README.md` — 정의서(지도): 구성 요소·환경·작업 프로세스, 상세 문서 위치(문서 표)
- 경로를 고칠 때: 정의서 문서 표에서 그 경로가 적용 범위인 서브 문서(`docs/*.md` — 예: `src/daemon/**` → `docs/DAEMON.md`, 민감 경로 → `docs/SECURITY.md`)
- 작업: 프로젝트 `pace project list` (`projects/P###_…`), 백로그 `backlogs/BL…/` (`BACKLOG.md` 개요·결정, `BR…` 브리프)
- 릴리즈할 때: `docs/RELEASE.md` — 태그 전 점검과 게시 순서
- 진행 상황·이슈·할 일: `pace memory list --project` · 상세 `pace memory show <slug> --project`
- 결정의 이유·도구별 훅 동작·설치 함정: `pace brain search "<질의>"` (`.pace/brain/`)
