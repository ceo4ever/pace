# P021 T02 독립 검증

판정은 최종 관측 작업본의 T-1~T-3 통과다. 기준은 HEAD 0cf65ac 위 미커밋 작업본이며 소스 SHA-256은 같은 폴더의 hash-before.txt와 hash-after.txt에 있다. 두 목록은 동일했다. 프로젝트·브리프·태스크 계약과 Canvas v8 SC01 기본·빈·오류, evidence/screen.md를 대조했다. 독립 렌더한 기본 Canvas의 논리 뷰포트는 1440×1000이고 런타임 캡처도 1440×1000이다. 런타임 캡처 및 기존 백로그 전후 캡처는 이 폴더의 PNG에 있다.

macOS, Node 24.22.3, 임시 main 및 linked worktree, 별도 HOME·PACE_HOME와 Headless Chrome 임시 프로필을 사용했다. 기본 브라우저 호출은 임시 open 대역으로 받았다. 임시 검증 스크립트 명령은 아래와 같다. 종료 코드는 0이고 전체 관측은 browser.log에 있다.

```sh
env -i LANG=C LC_ALL=C PATH="$scratch/home/bin:$PATH" HOME="$scratch/home" USERPROFILE="$scratch/home" TMPDIR="$scratch" PACE_HOME="$scratch/pace" GIT_CONFIG_NOSYSTEM=1 node "$scratch/verify.mjs" "$repo" "$scratch"
```

- T-1. 임시 공용 Git 디렉터리의 pace/project-dashboard/index.html, data.js, local.js 확인. P002 계약과 로그는 linked worktree의 한글·공백 경로. 수동 게시 전후 양쪽 Git 상태 동일, 일반 백로그 자동 게시 때는 기존 추적 백로그 data.js만 바뀜. P001에서 P002로 바꾼 뒤 버튼 재로딩에서 P002·기준 시각·KPI·칸반·간트 막대 좌표·자료 바이트 유지. 최초 관측 작업본에서 간트 좌표가 변한 현상을 재현했고 최종 작업본에서는 재현되지 않음. 사건 종류·수 고정, 시작과 완료 시각 교환 뒤 T01이 완료에서 진행으로 옮겨지고 닫힌 구간이 열린 구간으로 바뀜. P002 토큰은 미집계 안내 뒤 임시 Codex 출력 23이 표시됐고 이후 자동 자료 기준 00:03:46.612Z와 토큰 집계 00:03:46.154Z가 구별됨.
- T-2. 선택·기준 시각·새로고침, KPI 5개, 칸반 4열, 간트와 범례, 시간·게이트/리뷰·토큰·메모/알림 분석, 제안과 E2E 빈 상태, 밝은 kit 색을 관측. data.js 삭제, 접두부가 남은 구문 손상, 0바이트 절단, projects 내부 null 각각 안내와 함께 숨김 처리, 표시된 수동 명령 한 번의 종료 0 뒤 재로딩에서 정상 복귀. 기존 백로그 CSS 본문 바이트 보존. 두 버전 CSS로 동일한 기존 백로그 자료와 JS를 실제 브라우저에서 로드한 1440×1000 전후 PNG SHA-256 541aa1d4df135036cb57ba1a01015605a5e5aefa2e6d038d49cbf235cbd885d7로 일치.
- T-3. 실제 사건 메시지의 무해한 HTML 및 script type=text/plain 문자열, 경로 문자열, 실제 프로젝트 및 태스크 이름의 HTML 표기가 그대로 보이고 대응하는 DOM 표식은 0개. 브라우저 제목 유지.

Node 관련 검사 명령은 `node --test test/project-dashboard.test.ts test/dashboard-init.test.ts test/backlog-dashboard.test.ts`였다. 최초 임시 환경에서 55개 중 51개 성공, Git의 한글 비저장소 오류를 기존 CLI의 영어 메시지 매칭이 알아보지 못해 dashboard-init 4개가 실패했다. LC_ALL=C를 명시하여 그 4개만 다시 실행해 모두 성공했다. 최종 작업본에서 `LC_ALL=C node --test test/project-dashboard.test.ts` 4개 성공, 종료 0. `npm run typecheck`와 대상 경로의 `git diff --check`도 종료 0.

전체 npm run check, Windows 및 배포 설치본은 미실행이다. 작업본 파일은 수정하지 않았다.
