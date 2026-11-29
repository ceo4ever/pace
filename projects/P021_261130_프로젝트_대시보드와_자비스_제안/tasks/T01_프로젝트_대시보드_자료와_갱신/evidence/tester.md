# P021 T01 독립 실행 검증

판정은 T01 전체 보류입니다. T-1과 정상적인 T-2·T-3 경로를 실행으로 확인했습니다. T-2 수동 재생성은 게시 도중 CLI가 종료된 다음 정상 요청에서도 실패합니다.

## 대상과 격리

- 기준 `af8709270991f1b673611e7dc48fe2e852bca488`, 임시 Git 스냅샷 `2c753df2d24ef39a519b474b2ae7266e6e0288b7`. 작업본과 아래 여섯 파일의 SHA-256을 대조했습니다.
- `src/cli.ts` 8b380b31 · `src/project/project-dashboard.ts` 8286c03b · `src/project/metrics.ts` 468de082 · `src/project/tokens.ts` 9e6030f9 · `test/project-dashboard.test.ts` bc0e2ec2 · `src/dashboard/project/page.html` 38702ac2.
- macOS Node 24.22.3. 실험마다 임시 Git main과 linked worktree, 임시 HOME과 PACE_HOME을 사용했습니다. Codex 기록은 합성했고 브라우저는 `open` stub으로 URL을 기록했습니다. 프로젝트 작업본 및 계약에는 편집을 하지 않았습니다.

## T-1, T-2 정상 경로

- `node probe.mjs <임시루트>` 0. main에 완료된 P001과 worktree에서 진행 중인 P002가 양쪽에서 연 공용 자료에 함께 있었습니다. 고정 기준 2026-02-01T00:00:20Z에서 `project stats P002 --json` 0의 시간·태스크·검토·게이트 필드와 대시보드 `metrics`가 동일했습니다. 프로젝트 20초와 태스크 19초, Codex 출력 7을 확인했습니다. worktree 문서 직접 편집과 `note`가 다음 자동 갱신 자료에 반영됐습니다.
- `backlog refresh --project-dashboard` 0은 공용 Git 디렉터리 안 index.html의 `file:` URL을 stub에 전달했습니다. 각 프로젝트에서 읽은 자료를 함께 게시했고 HTML은 저장소 원본과 같은 바이트였습니다.
- 자동 `backlog refresh` 0은 이전 토큰 객체 전체를 유지했습니다. 별도 실험에서 합성 Codex 세션 디렉터리 열람을 감지하면 실패하도록 설정했으나 자동 갱신은 디렉터리를 열람하지 않았습니다. 자동 뒤 수동 실행에서 출력 7이 55로 변했습니다.
- 겹침 시험에서 더 이른 수동 CLI를 토큰 탐색 시점에 정지시키고 더 늦은 main 자동 CLI를 완료시킨 뒤 수동 CLI를 재개했습니다. 둘 다 0. 마지막 스냅샷의 자료 시각은 00:00:24, 새 `note`가 유지됐으며 토큰 집계 시각은 00:00:23, 출력 19였습니다.

## T-2 실패 — 게시 중 중단 뒤 잠금이 남음

- 입력은 P002 worktree에서 `backlog refresh --project-dashboard`. Node FS 시험 훅으로 실제 `mkdirSync(.write-lock)` 성공 직후를 표시하고 해당 CLI 프로세스를 SIGKILL했습니다. 훅은 종료 타이밍만 고정했습니다.
- 기대는 다음 정상 수동 재생성이 게시하고 화면을 여는 것입니다. 실제로 잠금 디렉터리가 남았고 main의 `backlog refresh`는 종료 0과 기존 stdout을 반환하면서 `프로젝트 대시보드를 쓰는 중입니다`를 경고했습니다. worktree의 수동 명령은 같은 이유로 종료 1과 빈 stdout을 반환했고 자료 시각 00:00:24가 유지됐습니다.
- `src/project/project-dashboard.ts:134`에서 잠금 생성과 3초 대기, 164행에서 정상 실행이 빠져나가는 시점의 제거를 확인했습니다. 동일한 Git 공용 폴더를 쓰는 main과 worktree가 모두 막히며 CLI 내부에서 해소되지 않습니다.

## T-3, 기존 경로

- `node rerun2/triggers.mjs <임시루트>/rerun2` 0. `backlog new/brief`, `project new/start --no-launch/task/done`을 기준판, 일반 게시, 새 자료의 원자 rename에 ENOSPC를 주입한 후보판에서 대조했습니다. 성공 명령은 0, 존재하지 않는 태스크 완료는 1. 후보의 별도 경고를 제외한 stdout·stderr, 사건 로그, Git 커밋 이력·스테이징·상태가 동일했습니다. 완료 사건은 성공한 CLI가 생성한 뒤 자료에 포함됐습니다.
- 기존 `backlog refresh` 0은 `백로그 대시보드 자료 생성: 3개, 184바이트, 제외 0개 (Git 무시 파일 제외)`로 동일했습니다. 프로젝트 자료의 원자 rename ENOSPC를 주입하면 기존 stdout과 종료 0에 경고만 붙었습니다. 같은 오류의 수동 요청은 종료 1, 이전 자료 및 Git·사건 기록 보존, 임시 파일과 잠금 정리, 다음 재생성 성공을 관측했습니다.
- `node rerun-life2/lifecycle.mjs <임시루트>/rerun-life2` 0. `project finish P003`과 `project merge P003 --yes --by coordinator` 0. 기존 백로그 자료는 마감 커밋에 포함됐고 병합 뒤 main 상태가 깨끗했습니다. baseline과 stdout·stderr, 마감 및 병합 커밋의 경로, 사건 기록이 일치했습니다. 둘이 끝날 때까지 프로젝트 자료는 유지됐고 다음 수동 재생성에서 P003 상태가 완료로 바뀌었습니다. 기존 대시보드 쓰기 실패를 넣은 finish의 종료 1·출력·Git 상태도 기준판과 같았습니다.

- `node merge-fault/lifecycle.mjs <임시루트>/merge-fault` 0. 기존 백로그 자료 rename에서 한 번 ENOSPC를 던졌습니다. 두 버전 모두 merge 종료 1과 fast-forward 완료 뒤 상태 기록 실패를 보고했고 main의 fast-forward, 기존 worktree, stdout·stderr·사건 기록 및 Git 상태가 일치했습니다.

## 검사 및 미실행

- `node --test --test-name-pattern='project dashboard|프로젝트 전 과정: new → start → task → check → finish → merge' test/project-dashboard.test.ts test/project-harness.test.ts` 0, 3/3 통과. 게이트 실패·검토·질문·완료 구간, 알림, legacy finish·merge를 포함합니다.
- `npm run check` 종료 1. 타입 검사는 통과했고 테스트 1549개 중 통과 1523, 실패 8, 건너뜀 18이었습니다. 실패는 Git 진단의 한글 로케일을 영문과 대조한 6건, `GIT_CONFIG_GLOBAL=/dev/null`로 fixture의 홈 Git 설정을 읽지 못한 1건, 한글 경로를 기본 `core.quotepath`으로 이스케이프한 1건입니다. 상세는 `npm-full.log`입니다.
- 실패 8개의 동일 테스트를 `LC_ALL=C LANG=C`, `core.quotepath=false`, 각 fixture의 Git 설정 허용 조건으로 기준판과 후보판에서 다시 실행했고 두 실행 모두 종료 0, 8/8 통과했습니다. 명령과 관측은 `recheck-base.log` 및 `recheck-full.log`에 있습니다. 이 환경으로 전체 검사를 다시 실행한 결과는 없습니다.
- 운영 브라우저, 실제 제공자 기록·인증, PACE 설치본·daemon, Windows는 실행하지 않았습니다. SC01 화면 렌더링은 T02 범위입니다.
- 전체 실행과 별도 재실행으로 필요한 증거를 확보한 뒤 인접 모듈 중복 검사 실행은 종료했습니다. 해당 중복 실행은 통과 수에 포함하지 않았습니다.
