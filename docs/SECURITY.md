# 보안

정의서 [`docs/README.md`](README.md)에서 옮긴 상세다. 정의서에는 한 줄 요약과 이 문서 링크만 남는다.

민감 경로를 건드리면 PROJECT.md 보안 영향에 적고, 테스트에 실패 경로(거부·오류)를 포함한다.

| 경로 | 왜 민감한가 |
|---|---|
| `src/setup/`, `scripts/install.*` | 사용자 홈의 도구 설정(`~/.claude`·`~/.codex` 등) 쓰기·백업·삭제 |
| `src/agent/call-hook.ts` | 호스트가 전달한 bounded JSON에서 확인된 저장소 역할·다섯 항목만 기록. 호스트 식별자는 도메인 분리 해시로만 보존하고 Git 로컬 범위 영수증은 같은 Git 원천에서만 조회 |
| `src/boot.ts`, `src/project/situation.ts` | 모든 세션 시작 경로 — 오류·지연이 세션을 막으면 안 된다(종료 코드 0, git timeout) |
| `src/core/fsutil.ts` | 원자적 파일 교체와 실패한 임시 파일 정리 — 이 호출이 만든 파일만 정리 |
| `src/test-runner/` | 경로·glob·실경로와 실행 대상을 검사, 고정 Node·Python·vitest 어댑터만 인자 배열로 실행(vitest file/unit은 프로젝트 루트 안의 로컬 `node_modules/vitest` 사용자 의존성 코드를 실행). 작업본 구성은 선택 범위 증거이며 사용자 코드 실행을 격리하지 않음. 테스트 코드는 결과 채널을 조작할 수 있으므로 신뢰한 코드만 실행하고 결과를 보안 증거로 취급하지 않음. `all`은 신뢰한 저장소의 검사 선언을 셸로 실행 |
| `src/project/backlog.ts`, `harness.ts` (new·done) | BL·BR·BACKLOG 파일 생성·기존 문서 상태 쓰기 — 실제 경로의 backlogs 포함 확인·외부 링크 거부·검증 후 쓰기, git 이력으로 복구 |
| `src/project/harness.ts` (merge·finish·start) | git 병합·브랜치 삭제·rebase, 파일 이동·덮어쓰기, 정의서에 선언된 명령을 `sh -c`로 실행(검사·보안 검사·worktree 준비·의존성 감사), Orca 작업자 세션 실행(`launchWorker`) |
| `src/project/dashboard-assets.ts` | 화면별 `pace-assets/`의 Git 제외와 추적 여부를 확인한다. 첫 복사본 폴더에 자체 `*` 규칙과 완성된 자산 묶음을 원자 배치한다. 이후에는 각 묶음의 목록·해시와 일치하는 일반 파일만 정리하고 사용자 작성 파일·수정된 파일·링크는 보존한다. PACE 게시끼리는 잠금으로 직렬화한다. 같은 사용자 권한의 다른 프로세스가 검사와 쓰기 사이 경로를 바꾸는 경우까지 원자성을 보장하지는 않는다. 새 복사본은 Git 공용 디렉터리의 임시 폴더(`pace-dashboard-assets-*`, `mkdtemp`)에서 완성한 뒤 rename하고, 남은 임시 폴더는 `finally`에서 재귀 삭제한다. 한계: 그 정리 전에 프로세스가 강제 종료되면 임시 폴더가 Git 공용 디렉터리에 남는다(작업 트리 밖이라 `git status`에 보이지 않음). 이름만으로는 죽은 게시의 잔여물과 진행 중인 다른 게시자의 폴더를 구분할 수 없어 자동 정리하지 않으며, 수동으로 지운다. |
| `src/project/project-dashboard.ts` | 같은 저장소의 main 작업 트리를 확인한 뒤 `projects/dashboard/`에만 게시. 기존 Git 추적 경로·다른 무시 규칙·생성 바이트가 일치하지 않는 화면과 자산 연결 파일은 보존한다. main 체크아웃에 `projects/`가 없으면 아무것도 만들지 않는다. 첫 생성 시 Git 공용 디렉터리에 임시 폴더(`pace-dashboard-ignore-*`, `mkdtemp`)를 만들어 완성된 `*` 규칙의 `.gitignore`를 쓰고 `projects/dashboard`로 rename한 뒤 남은 임시 폴더를 재귀 삭제한다 — 이 파일과 모든 생성물이 Git에서 빠진다. 한계: rename 전에 프로세스가 죽으면 그 임시 폴더가 Git 공용 디렉터리에 남는다(작업 트리 밖이라 `git status`에 보이지 않음). 이름만으로는 죽은 게시의 잔여물과 진행 중인 다른 게시자의 폴더를 구분할 수 없어 자동 정리하지 않으며, 수동으로 지운다. 쓰기 잠금 회수(PACE 표지와 같은 파일 식별자를 확인하고 소유 프로세스가 없을 때만 삭제), 사용자 요청 때 OS 기본 열기 프로그램을 인자 배열로 실행(`--project-dashboard`). 다른 명령 뒤의 자동 갱신 실패는 경고만 내고 그 명령을 막지 않는다 |
| `src/scout/**` | 외부 URL 읽기(사용자가 준 링크·검색 결과, GET·시간 제한·크기 상한), 받은 콘텐츠를 HTML로 렌더(모두 이스케이프, 스크립트 실행 경로 없음), 실행 폴더 안에만 쓰기 |
| `src/intent/**` | 스킬 폴더 안 파일 읽기·`INDEX.md` 쓰기(references·렌즈 폴더 심볼릭 링크 거부, 렌즈는 일반 파일만 읽음, 형식 문제가 있으면 쓰지 않음). `render`는 사용자 데이터(plan.json)를 HTML로 — 데이터는 JSON 블록에만(`<`·U+2028/9 이스케이프), 화면은 텍스트 노드로만, 링크는 문서 ID와 http(s)만, 외부 스크립트·폰트 없음. `verify --root`는 근거 경로가 root 밖이면 실패로 본다. `preview`는 OUT 안의 Canvas를 스냅숏으로 읽고 묶음 도구를 인자 배열로 실행하며 소유·해시를 확인한 결과만 교체하고 실패 시 복원한다; `preview --verify`는 원본·파생물 해시를 확인한다. 경로의 동시 교체에 대한 원자성은 보장하지 않는다. |
| `src/memory/`, `src/profile/`, `src/project/brain.ts` | 사용자 파일 쓰기(`PACE_HOME` 프로필·메모리, 저장소 `.pace/` 메모리·브레인) — 경로가 해당 폴더 밖으로 나가지 않게 |
| `src/team/`, `src/core/worker-tiers.ts` | 팀 원본·native 생성물·개인 등급 설정 쓰기. 조상/파일 링크·nlink·파일 크기·foreign 충돌을 검사하고 관리 표지가 선택된 원본 또는 같은 역할의 이전 원본 경로를 가리키는 출력만 갱신한다. 표지는 진위 서명이 아니며 본문 속 표지로 소유권을 인정하지 않는다. 전체 사전 검사 뒤 파일별 원자 교체이며 다중 파일 트랜잭션/악의적 동시 경로 교체 방어를 보장하지 않는다. tools는 지침이고 부모 권한을 제한하지 않으므로 기존 native 제한의 이전 영향은 별도 확인한다([TEAM](TEAM.md)) |
| `skills/pace-playbook-maker/tools/` | 실제 서비스 화면·응답의 값을 읽고 캡처·승인·지도·실행 기록·이력을 쓴다 — 값 비기록(쓰기 전 민감 형식 검사), 가림 fail-closed(추출 값의 다른 노출 위치 검사 포함), 승인은 단계·행동·원본 해시와 계정·업무에 결속, 되돌릴 수 없는 행동은 수행 전 기록·조회로 판정(중복 0), 복구 반영은 저널로 원자적 |

체크리스트: `pace-project-dev` 스킬 `references/security.md`의 기본 체크리스트 + 위 민감 경로. 셸 실행은 인자 배열(`spawnSync`) — 예외는 정의서에 선언한 명령의 `sh -c` 실행과 Windows 온보딩의 LLM CLI 실행(`src/setup/onboard.ts`, `shell: win32`), 비밀 값은 환경 변수 이름만, 테스트는 실제 사용자 홈·Orca·도구 설정을 건드리지 않는다.

Claude 호출 훅은 POSIX 셸에서 실행 파일 경로를 리터럴로 전달한다. 설치·제거는 관리 표지가 붙은 정확한 명령만 바꾸고, 사용자 훅은 보존한다. 입력이 잘리거나 저장소 범위·출처·파일을 확인할 수 없으면 호스트에 원문이나 쓰기 오류 세부를 내지 않고 종료 0을 반환한다. 이전 PACE 실행기가 호출 기록 명령을 지원하지 않거나 실행 파일이 없을 때도 등록 훅은 출력을 억제하고 종료 0으로 끝난다. 로컬에 신고한 호출 측정·참조는 계정 인증이나 도구 권한의 증거가 아니다.

프로젝트 역할 실행(`src/team/worker-role.ts`, `src/project/role-record.ts`)은 체크아웃될 Git blob 또는 실행 worktree의 일반 원본만 읽는다. Git 조회에 필터·훅을 사용하지 않고 크기·UTF-8·파일 종류와 실제 실행 직전 지문을 검사한다. model/effort와 원본 지침을 셸로 평가하지 않으며 start의 role 객체는 안전한 제한 필드만 기록한다. 역할 파일을 편집해 재시작할 수 있으므로 역할은 보안 경계가 아니고 prompt/tools 안내로 권한 차단을 주장하지 않는다. 실제 Orca 실측은 명시적으로 격리된 임시 저장소와 PACE_HOME에서 수행하며 초기 환경 상속을 별도로 관측한다.

## 등록된 원문 경로 보호

`src/project/handoff-files.ts`와 `src/project/handoff-private.ts`는 기존 원문 보호 목록의 경로와 내용을 검사한다. Git 공용 디렉터리의 `pace/handoffs/staging-protection.json`에 이미 등록된 원문 경로를 마감과 병합에서 확인한다. 마감은 추적·미추적 작업 파일과 Git 후보를 대조한다. 편입할 중간 커밋도 검사하며, 등록할 때 기록된 공개 Git 바이트는 허용한다. 목록과 원문은 조회 경로에서 그대로 보존한다.

Git 공용 디렉터리의 `pace/handoffs/privacy.guard`가 남아 있으면 마감과 병합을 보류한다. 수동 복구는 보호 기록을 쓰던 프로세스와 참여자가 중단됐는지 확인하는 데서 시작한다. `staging-protection.json`의 완전성과 보호 경로를 HEAD, index, 작업 트리 및 편입할 커밋과 대조하고 누락된 보호 기록을 복원한다. 확인이 끝나면 별도 승인을 받아 guard를 회수하고 기존 마감·병합 검사를 다시 실행한다. 보호 상태를 확인할 수 없으면 보류를 유지한다.
