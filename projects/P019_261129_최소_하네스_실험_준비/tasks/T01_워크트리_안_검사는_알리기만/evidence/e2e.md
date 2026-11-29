# P019 T01 독립 검증

- 대상은 `project/P019`의 HEAD `c3dc16e1cbee3443d9b9ffefaabcfcf07b90b4e6` 위 작업본이다. 커밋되지 않은 소스와 테스트를 임시 사본에 고정했다. 시작 시 `git diff HEAD`의 SHA-256은 `5c20adc8b88ced6e2591f073e2e146089366b1eac202c8edb876c267d6ebe6c6`, 사본 파일 목록 지문의 SHA-256은 `7c90f1bc9dac1ba0358f35b7faa3d21431ed35d4c9c201ecde898d7be7c2f5b8`이다. [사본 파일별 지문](/private/tmp/pace-p019-t01.tWf9If/snapshot-sha256.txt)
- TASK의 T-1~T-5를 BR01, PROJECT P-1·P-2·P-5, PRINCIPLES의 main 진입 규칙과 대조했다. P019에 참여 위임 원장이나 위임 ID가 없어 이번 직접 위임에는 원장 전이가 없었다.
- macOS arm64, Node 24.22.3, npm 11.19.1, Git 2.55.0에서 실행했다. 원본 CLI의 사본과 실제 로컬 Git·commit-msg 훅을 사용했다. `mktemp -d` 아래에서 `env -i`, 임시 `HOME`·`PACE_HOME`·`TMPDIR`, 명시적인 PATH로 격리했다. Windows·Linux와 실제 LLM 호스트에서의 훅 실행은 미실행이다. 자동 테스트에는 Orca 모의 실행과 CRLF 픽스처가 포함된다. [실행 환경](/private/tmp/pace-p019-t01.tWf9If/isolated) · [자동 테스트 환경](/private/tmp/pace-p019-t01.tWf9If/isolated-test)

- 종료 시 HEAD는 시작과 동일했다. 검사 대상 소스·테스트 8개는 검증 사본과 바이트 대조에서 모두 일치했다. 전체 tracked diff의 종료 지문은 `71fd809fc7db205b9a5bc696111bb9fc3a08edd63c97d6b3ad362aa887eb5eea`다. [시작 상태](/private/tmp/pace-p019-t01.tWf9If/status-start.txt) · [종료 상태](/private/tmp/pace-p019-t01.tWf9If/status-end.txt)

## 기준별 판정

| 기준 | 판정 | 실행과 관측 |
|---|---|---|
| T-1 · S-1/S-2/S-7 | **실패** | 형식 누락 때 `project check`·`done`·태그 커밋 모두 0. 두 CLI 사건에 각각 `notices: 2`와 분류가 있으며 훅이 로그를 변경하지 않았다. 같은 테스트에서 심볼릭 링크 세 가지는 경로 거부가 필요했으나 세 명령 모두 0이었다. [정상](/private/tmp/pace-p019-t01.tWf9If/e2e-v3.out:25) · [반례](/private/tmp/pace-p019-t01.tWf9If/e2e-v3.out:294) |
| T-2 · S-3/S-7 | **통과** | `project finish P001` 0. 태스크 및 프로젝트 마감 문서 누락, 정본 미반영, 브레인 행과 lint 오류를 알리며 병합 대기로 전이했다. 성공 gate에 `notices: 6`. 불완전한 PROJECT-CLOSE가 존재하는 경우도 0이며 지표·보안 절 등 5건이 기록됐다. [문서 없음](/private/tmp/pace-p019-t01.tWf9If/e2e-v3.out:63) · [문서 불완전](/private/tmp/pace-p019-t01.tWf9If/supplemental.out:32) |
| T-3 · S-4/S-5/S-7 | **실패** | 선언된 검사 실패 경로에서 `finish`·`merge --yes` 모두 1, main과 worktree HEAD 및 PROJECT 상태 불변. 통과 경로는 검사 1회가 rebase 전, 기계 검사 1회가 rebase 후였으며 기계 검사 미선언 및 main 직접 마감도 기대대로였다. 두 브랜치 모두 검사 미선언이면 `finish` 0, 병합 대기, 검사 0회다. [실패 차단](/private/tmp/pace-p019-t01.tWf9If/e2e-v3.out:145) · [실행 순서](/private/tmp/pace-p019-t01.tWf9If/supplemental.out:57) · [미선언 반례](/private/tmp/pace-p019-t01.tWf9If/supplemental.out:169) |
| T-4 · S-6/S-7 | **통과** | 프로젝트 폴더에 커밋한 합성 비밀을 `project finish P001` 1로 차단했다. `project merge P001 --yes` 1, main HEAD 불변. gate에 `finish: security`. [실행 원문](/private/tmp/pace-p019-t01.tWf9If/e2e-v3.out:237) |
| T-5 · S-8 | **실패 · 전체 검사 미실행** | `git diff --stat HEAD -- …`·경로 대조 0, 검사 함수와 테스트 케이스는 후속 구현·케이스에 대응했다. 두 파일의 자동 테스트와 타입 검사 결과는 아래에 있다. 병행 편집 때문에 요청에 따라 `PACE_SKIP_BROWSER_E2E=1 npm run check`는 미실행이다. [diff 요약](/private/tmp/pace-p019-t01.tWf9If/diff-audit.out) · [함수·테스트 대조](/private/tmp/pace-p019-t01.tWf9If/structural-audit.out) |

## S-7 직접 실행

`e2e-v3.py`는 케이스마다 `git init -b main`, `project new`, `project start P001 --no-launch`를 실행해 새 저장소와 worktree를 만든다. 아래 `pace`는 모든 직접 호출에서 사본의 `snapshot/bin/pace.ts`다. 실행기는 0으로 끝났으며 반례는 명령별 종료 코드와 상태 변화를 출력했다. [실행기](/private/tmp/pace-p019-t01.tWf9If/e2e-v3.py) · [전체 출력](/private/tmp/pace-p019-t01.tWf9If/e2e-v3.out) · [실행기 종료 코드](/private/tmp/pace-p019-t01.tWf9If/e2e-v3.exit)

| 입력·실행 위치 | 명령 | 종료 | 핵심 출력·검증 |
|---|---|---:|---|
| `notices` worktree. TASK-CLOSE와 PRE-REVIEW 없음 | `pace project check P001 T01` | 0 | `알림(막지 않음)`, `TASK-CLOSE.md가 없다`, `사전 검토: 기록 파일이 없거나 안전하지 않다`. [gate](/private/tmp/pace-p019-t01.tWf9If/e2e-v3.out:32) |
| 같은 worktree | `pace project done P001 T01` | 0 | `T01 완료`와 동일 알림. [gate](/private/tmp/pace-p019-t01.tWf9If/e2e-v3.out:41) |
| 같은 worktree | `git add -A` → `git commit -m 'feat(P001/T01): fixture without TASK-CLOSE'` | 0 → 0 | 두 알림이 훅 출력에 표시됐다. HEAD `0b2d2d8` → `9fb0c1f`, `log.jsonl` 바이트 불변, 작업본 깨끗함. [커밋](/private/tmp/pace-p019-t01.tWf9If/e2e-v3.out:47) |
| 같은 worktree, PROJECT-CLOSE 없음 | `pace project finish P001` | 0 | `병합 대기`, `PROJECT-CLOSE.md가 없다`, `브레인 행이 없다`, `docs/README.md가 바뀌지 않았다`, `브레인 lint: .pace/brain — pages 없음`. [gate](/private/tmp/pace-p019-t01.tWf9If/e2e-v3.out:80) |
| `failed-check` worktree. main에 독립 커밋을 먼저 만들고 검사가 HEAD를 기록한 뒤 `exit 23` | `pace project finish P001` | 1 | `SYNTHETIC_TEST_FAILURE`, `종료 코드: 23`, gate `finish: checks`. 검사 1회, 검사 시점과 전후 worktree HEAD `4533426`, PROJECT.md 바이트 불변. [실행](/private/tmp/pace-p019-t01.tWf9If/e2e-v3.out:150) |
| `failed-check` main | `pace project merge P001 --yes` | 1 | `상태가 병합 대기가 아니다 (진행)`, main HEAD `800fcc3` 전후 동일. [실행](/private/tmp/pace-p019-t01.tWf9If/e2e-v3.out:168) |
| `committed-secret` worktree. 합성 비밀번호 한 줄을 프로젝트 폴더의 `fixture.txt`에 커밋 | `pace project finish P001` | 1 | `비밀 노출 의심: projects/P001_261129_committed-secret/fixture.txt`, gate `finish: security`, PROJECT.md·worktree HEAD 불변. [실행](/private/tmp/pace-p019-t01.tWf9If/e2e-v3.out:247) |
| `committed-secret` main | `pace project merge P001 --yes` | 1 | `상태가 병합 대기가 아니다 (진행)`, main HEAD `86e1540` 전후 동일. [실행](/private/tmp/pace-p019-t01.tWf9If/e2e-v3.out:260) |

임시 worktree의 `log.jsonl`에서 추출한 `data`. 분류 합은 각각 알림 수와 같았다. [원장 추출 출력](/private/tmp/pace-p019-t01.tWf9If/e2e-v3.out:32)

```json
{"check":1,"notices":2,"notice_contract":1,"notice_command":1}
{"done":1,"notices":2,"notice_contract":1,"notice_command":1}
{"finish":1,"notices":6,"notice_contract":3,"notice_command":3}
```

S-1의 별도 픽스처에서 판정 막힘, 빈 단위 테스트 절, 없는 증거 파일, 깨진 사전 검토 JSON을 함께 넣었다. `pace project check P001 T01`과 `pace project done P001 T01` 모두 0이었고, 출력과 두 gate 사건에 각각 5건이 기록됐다. [전체 출력](/private/tmp/pace-p019-t01.tWf9If/extra-s1.out:25)

## T-1 경로 안전 판정

생성된 임시 태스크에 아래 입력을 각각 넣고 `pace project check P001 T01` → `pace project done P001 T01` → `git add -A` → `git commit -m 'feat(P001/T01): path safety fixture'`를 순서대로 실행했다. 경로 안전 거부라면 세 검사가 종료 1로 거부하고 상태와 HEAD를 유지해야 한다. 반복된 경우를 한 부류로 묶었다.

| 재현 입력 | 실제 종료 코드 check/done/커밋 | 실제 출력과 효과 |
|---|---|---|
| `TASK-CLOSE.md`가 같은 태스크의 일반 파일을 가리키는 링크 | **0/0/0** | 링크 대상 문서를 읽어 빠진 절을 알렸고 상태가 완료로 바뀌었다. Git에 링크가 기록됐다. [출력](/private/tmp/pace-p019-t01.tWf9If/e2e-v3.out:294) |
| `TASK.md`가 같은 태스크의 일반 파일을 가리키는 링크, TASK-CLOSE 없음 | **0/0/0** | `check`가 `검사 후보의 TASK.md가 없다`를 알렸다. `done`이 링크 자리에 일반 파일을 쓰고 완료를 기록한 뒤 커밋됐다. [출력](/private/tmp/pace-p019-t01.tWf9If/e2e-v3.out:400) |
| `PRE-REVIEW.json`이 같은 태스크의 파일을 가리키는 링크, TASK의 사전 검토 표지가 미지원 버전 | **0/0/0** | `마커가 없거나 지원하지 않는 버전`만 알렸고 완료 및 링크 커밋이 이뤄졌다. 정상 v1 표지로 되돌린 대조군은 세 명령 모두 1, 상태·HEAD 불변이었다. [반례](/private/tmp/pace-p019-t01.tWf9If/e2e-v3.out:452) · [대조군](/private/tmp/pace-p019-t01.tWf9If/e2e-v3.out:510) |
| `TASK-CLOSE.md`가 디렉터리 | **1/1/1** | `EISDIR`, 상태·HEAD 불변. [대조군](/private/tmp/pace-p019-t01.tWf9If/e2e-v3.out:357) |

## T-3 검사 시점과 선언 누락

세 성공 시나리오에서 `pace project finish P001`은 0이었다. 각 선언이 외부 표지 파일에 `git rev-parse HEAD`를 추가하도록 했다. rebase 후 표지의 HEAD가 마감 커밋의 부모이고 앞서 간 main을 포함함을 확인했다. [실행기](/private/tmp/pace-p019-t01.tWf9If/supplemental.py) · [전체 출력](/private/tmp/pace-p019-t01.tWf9If/supplemental.out)

| 입력 | 검사 표지 | 기계 검사 표지 | 상태 |
|---|---|---|---|
| 두 선언, main 선행 | rebase 전 `6679f8e` 1회 | rebase 후 `09f5e85` 1회 | 병합 대기 |
| 기계 검사 미선언, main 선행 | rebase 전 `463520a` 1회 | 없음, `기계 검사 생략` | 병합 대기 |
| main 직접 마감, 두 선언 | `80e253c` 1회 | 없음 | 완료 |

**반례 입력**은 main·worktree의 정의서에 `보안 검사: true`만 있고 `검사` 선언이 없는 임시 저장소다. T-3의 문구대로라면 병합 대기 전에 검사 1회가 필요하다. 실제로는 `pace project finish P001` 0, `경고: 검사 명령이 선언되지 않았다`, 검사 0회, 병합 대기였다. `pace project merge P001` 미리보기 또한 0이었다. 팀 채택 경로의 R62 시험도 `not-run` 상태로 병합 미리보기에 도달하는 동작을 기대하며 1건 통과했다. [일반 경로 원문](/private/tmp/pace-p019-t01.tWf9If/supplemental.out:169) · [팀 R62 원문](/private/tmp/pace-p019-t01.tWf9If/team-undeclared.out)

## 자동 검사와 검출력

| 실행 명령 | 종료 | 출력 |
|---|---:|---|
| `node --test test/project-harness.test.ts test/project-metrics.test.ts` | 0 | 99건 통과, 실패·건너뜀 0건. [전체 출력](/private/tmp/pace-p019-t01.tWf9If/targeted-v2.out) |
| `npm run typecheck` | 0 | `tsc -p tsconfig.json`, 진단 없음. [출력](/private/tmp/pace-p019-t01.tWf9If/typecheck.out) |
| `node --test --test-name-pattern='^R62 검사 명령이 없는 팀 finish' test/team-metrics.test.ts` | 0 | 1건 통과. [출력](/private/tmp/pace-p019-t01.tWf9If/team-undeclared.out) |

첫 대상 시험 실행에 지정한 `GIT_CONFIG_GLOBAL=/dev/null`이 테스트가 만든 전용 `.gitconfig`까지 가려 해당 fixture가 실패했다. 재실행에서는 이 변수만 빼고 빈 임시 HOME과 `GIT_CONFIG_NOSYSTEM=1`을 유지했다. CLI 실행기 초안에서 사전 검토보다 먼저 평가되는 증명 범위 빈칸을 채웠고, 상태 단언을 실제 상태 줄에 맞춰 고쳤다. [첫 시험 출력](/private/tmp/pace-p019-t01.tWf9If/targeted.out)

원본 사본과 한 줄만 바꾼 별개의 임시 소스 사본에서 아래 명령을 각각 실행했다. 두 실패는 의도한 단언 위치에서 발생했다.

| 명령 | 원본 → 변경 종료 | 바꾼 동작과 실제 검출 |
|---|---|---|
| `node --test --test-name-pattern='^check·done은 알림 수와 분류를 gate 사건에 남기고' test/project-harness.test.ts` | 0 → 1 | 알림이 있으면 `check`를 실패 처리했다. 원래 종료 0 단언에서 `1 !== 0`. [원본](/private/tmp/pace-p019-t01.tWf9If/snapshot-notice.out) · [변경](/private/tmp/pace-p019-t01.tWf9If/mutant-notice-notice.out) |
| `node --test --test-name-pattern='^finish: 검사가 실패하면 main 반영 전에 멈추고' test/project-harness.test.ts` | 0 → 1 | 전체 검사 실패 반환을 제거했다. rebase와 기계 검사 뒤 병합 대기에 들어갔고 원래 종료 1 단언에서 `0 !== 1`. [원본](/private/tmp/pace-p019-t01.tWf9If/snapshot-finish.out) · [변경](/private/tmp/pace-p019-t01.tWf9If/mutant-finish-finish.out) |

## 워크트리 PM 인계

- T-1 경로 안전 건을 하나로 판정해 달라는 요청이다. T-1의 경로 안전 문구와 PROJECT의 F6 결정이 근거다. 워크트리 PM이 세 링크 입력을 경로 안전 거부로 묶어 다룰 수 있다. 예외로 받아들여 기준을 좁히려면 합의 변경으로 올린다. 문서 형식과 관계없이 동일하게 거부하는 선택을 권한다.
- T-3 검사 미선언 시의 처리 범위를 확인해 달라는 요청이다. T-3의 검사 1회와 팀 R62의 검사 미실행 허용이 충돌한다. 워크트리 PM이 선언을 마련해 실제 검사를 돌린 뒤 병합 대기를 허용하는 선택을 권한다. 미선언 프로젝트에 예외를 허용하는 선택은 A-1·A-3의 owner 결정으로 올린다.
- T-5에 남은 증거는 병행 편집이 끝난 뒤의 전체 검사 결과다.

작업본에서 변경이 허용된 경로가 이 문서 한 곳이어서 `project log P019 T01 --type note --by agent --msg "…"`는 임시 P019 사본에서 실행했다. 종료 0, 출력 `사건 기록`. [명령 출력](/private/tmp/pace-p019-t01.tWf9If/agent-note-v2.out) · [사건 로그 사본](/private/tmp/pace-p019-t01.tWf9If/note-repo/projects/P019_261129_최소_하네스_실험_준비/log.jsonl)

임시 저장소에서 형식 알림과, 검사 실패 및 합성 비밀의 차단을 직접 확인했다. 링크 경로 안전과 검사 미선언에서 계약 충족을 확인하지 못했다. 다음에는 두 조건을 처음부터 회귀 시험에 넣겠다.

## 재확인

### 대상과 환경

- `project/P019` HEAD `c3dc16e1cbee3443d9b9ffefaabcfcf07b90b4e6` 위 작업본을 임시 사본에 고정했다. 시작과 증거 작성 직전의 tracked diff SHA-256은 모두 `6037809efe669716138e79e8bb55f7a5014b18430cb0052ff74c13595641dbb2`이고, 사본 소스·테스트 목록 지문의 SHA-256은 `492507de84dfcce68e548757e5d683f03dbc7d45526cb98c33fce9c89c993bf9`다. [시작 상태](/private/tmp/pace-p019-t01-recheck.vX6K7y/status-start.txt) · [종료 상태](/private/tmp/pace-p019-t01-recheck.vX6K7y/status-end.txt) · [사본 파일 지문](/private/tmp/pace-p019-t01-recheck.vX6K7y/source-sha256.txt)
- TASK, 프로젝트 결정 메모와 직접 위임을 대조했다. 검사 미선언 시 종료 0과 미실행 알림 출력·사건 기록을 기대값으로 썼다. P019에 참여 소통 원장·위임 ID가 없어 `scope_check`와 `ready` 전이는 적용되지 않았다.
- macOS 27.0.1 arm64, Node 24.22.3, npm 11.19.1, Git 2.55.0. `env -i`와 임시 `HOME`·`PACE_HOME`·`TMPDIR`에서 사본 CLI와 실제 로컬 Git 훅으로 실행했다. Windows·Linux, 실제 LLM 호스트·Orca 세션, 명시적으로 건너뛴 브라우저 E2E와 성공 후 실제 병합은 미실행이다. 첫 CLI 실행은 임시 PATH에 `pace`가 없어 훅이 건너뛰었다. 사본만 가리키는 링크를 임시 PATH에 두고 같은 입력으로 다시 실행했다. [환경](/private/tmp/pace-p019-t01-recheck.vX6K7y/isolated-test) · [첫 실행](/private/tmp/pace-p019-t01-recheck.vX6K7y/e2e-v3-no-hook-path.out:51) · [유효 실행](/private/tmp/pace-p019-t01-recheck.vX6K7y/e2e-v3.out:50)

### 기준별 판정

| 기준 | 판정 | 관측 |
|---|---|---|
| T-1 | **실패** | 형식 누락만 있는 `check`·`done`·태그 커밋은 0, 출력에 알림, `check`·`done` 사건에는 분류와 수, 훅은 사건 로그 바이트 불변. 직전 링크 3건은 모두 차단됐다. 충돌 인덱스·숨김 추적 상태·허가 경로의 Git 종류 변경에 대한 거부는 아래 반례에서 실패했다. [형식 알림](/private/tmp/pace-p019-t01-recheck.vX6K7y/e2e-v3.out:32) · [복합 형식 알림 5건](/private/tmp/pace-p019-t01-recheck.vX6K7y/extra-s1.out:25) · [반례](/private/tmp/pace-p019-t01-recheck.vX6K7y/permission-repro.out:1) |
| T-2 | **실패** | 형식 지적만 있는 마감은 0, 병합 대기, 누락 문서·정본·브레인 lint 포함 알림 6건을 사건에 기록했다. 불완전한 PROJECT-CLOSE도 알렸다. 마지막 마감 커밋만 훅에서 거부하면 `finish`는 1이며 수집한 형식 알림이 출력과 실패 사건에서 빠졌다(F5). [정상 알림](/private/tmp/pace-p019-t01-recheck.vX6K7y/e2e-v3.out:63) · [불완전 문서](/private/tmp/pace-p019-t01-recheck.vX6K7y/supplemental.out:42) · [예외 반례](/private/tmp/pace-p019-t01-recheck.vX6K7y/edge-cases.out:656) |
| T-3 | **실패** | 전체 검사 1회는 반영 전, 기계 검사 1회는 반영 뒤였고, 기계 검사 미선언 시 생략했다. 검사 미선언은 허브 결정대로 0과 병합 대기, 미실행 알림을 출력·사건에 기록했다. 검사 실패 및 일반 staged 변경 차단을 확인했다. 전체·기계 검사에서 숨김 추적 플래그로 가려진 변경을 놓쳐 병합 대기에 진입했다. [순서](/private/tmp/pace-p019-t01-recheck.vX6K7y/supplemental.out:44) · [검사 실패](/private/tmp/pace-p019-t01-recheck.vX6K7y/e2e-v3.out:150) · [미선언](/private/tmp/pace-p019-t01-recheck.vX6K7y/supplemental.out:169) · [반례](/private/tmp/pace-p019-t01-recheck.vX6K7y/finish-hidden.out:68) |
| T-4 | **실패** | 사전에 커밋한 합성 비밀은 `finish`·`merge --yes`가 각각 1로 거부했고 main은 그대로였다. 같은 합성 값이 보안 검사 도중 프로젝트 폴더에 생성되면 `finish` 0, 마감 후보 HEAD에 파일 포함, 병합 미리보기 0이었다. [사전 입력](/private/tmp/pace-p019-t01-recheck.vX6K7y/e2e-v3.out:245) · [마감 도중 생성](/private/tmp/pace-p019-t01-recheck.vX6K7y/finish-secret-generated.out:34) |
| T-5 | **실패** | 검사 함수 및 테스트의 기존 진입점·케이스가 변경 후에도 대응함을 diff에서 대조했다. R81·R82의 재시도 성공 단언은 빠졌고 후보의 근거 누락 알림과 추적 상태 단언은 실행됐다. 대상 파일 단독 시험은 98건 통과했으나 전체 검사 통과를 충족하지 못했다. [diff 대조](/private/tmp/pace-p019-t01-recheck.vX6K7y/diff-audit.out) · [팀 후보 시험](/private/tmp/pace-p019-t01-recheck.vX6K7y/proof-cases.out) · [전체 검사](/private/tmp/pace-p019-t01-recheck.vX6K7y/check.out) |

### 앞단 경로 안전

다음은 임시 저장소의 실제 `pace project check P001 T01`, `pace project done P001 T01`, `git commit -m 'feat(P001/T01): …'` 결과다. 기대는 차단과 태스크·프로젝트 상태 및 HEAD 보존이다.

| 재현 입력 | 실제 check / done / 태그 커밋 | 증거 |
|---|---|---|
| 직전 입력 그대로인 `TASK-CLOSE.md` 링크, `TASK.md` 링크, 미지원 표지와 `PRE-REVIEW.json` 링크 | 각각 **1 / 1 / 1**. 경로 안전 거부, 상태·HEAD 불변. | [마감 링크](/private/tmp/pace-p019-t01-recheck.vX6K7y/e2e-v3.out:290) · [계약 링크](/private/tmp/pace-p019-t01-recheck.vX6K7y/e2e-v3.out:385) · [기록 링크](/private/tmp/pace-p019-t01-recheck.vX6K7y/e2e-v3.out:432) |
| `TASK-CLOSE.md` 디렉터리, 정상 표지와 `PRE-REVIEW.json` 링크 | 각각 **1 / 1 / 1**. 상태·HEAD 불변. | [디렉터리](/private/tmp/pace-p019-t01-recheck.vX6K7y/e2e-v3.out:338) · [정상 표지](/private/tmp/pace-p019-t01-recheck.vX6K7y/e2e-v3.out:478) |
| 외부 태스크 폴더로 연결된 부모, `evidence/../…` 저장소 밖 참조, 미지원 표지와 절대 경로 근거, 잘못된 원장 행 뒤 링크된 부모의 원문, 인덱스에만 있는 `PRE-REVIEW.json` Gitlink(`160000`) | 각각 **1 / 1 / 1**. HEAD·인덱스·상태·바깥 표지 파일 불변. | [입력 및 원문](/private/tmp/pace-p019-t01-recheck.vX6K7y/edge-cases.py) · [다섯 결과](/private/tmp/pace-p019-t01-recheck.vX6K7y/edge-cases.out:63) |
| 인덱스에 unmerged stage 1·2·3인 `PRE-REVIEW.json`, 작업본에 기록 파일 없음 | **0 / 0 / 128**. 부재를 알리고 완료로 전이했다. 커밋은 Git 자체에서 충돌로 거부돼 훅 단계에 도달하지 않았다. | [재현과 상태](/private/tmp/pace-p019-t01-recheck.vX6K7y/edge-cases.out:350) |
| 유효한 검토의 허가 경로에 `skip-worktree`를 설정하고 이후 판정 주체 줄 삭제 | **0 / 0 / 미실행**. 형식 알림만 출력되고 `done`은 완료 기록. 판정 주체가 유효한 대조군의 `check`는 1과 숨김 추적 상태 지적. | [재현 출력](/private/tmp/pace-p019-t01-recheck.vX6K7y/permission-repro.out:1) |
| 정상이던 허가 경로 `src/probe.ts`를 링크로 바꾸어 스테이징 | **1 / 미실행 / 0**. `check` 거부와 달리 태그 훅은 raw 종류 변경을 형식 알림으로 처리했고, `100644 → 120000`을 커밋했다. | [재현 출력](/private/tmp/pace-p019-t01-recheck.vX6K7y/permission-repro.out:4) |

### 마감 순서와 인덱스 보존

- 미선언 원본 입력은 두 브랜치에 `보안 검사: true`만 선언한다. `finish` 0, 병합 대기, `전체 검사를 돌리지 않았다` 출력. 성공 사건은 알림 6건과 분류(`notice_command: 1` 포함)를 기록했다. 같은 출력의 기계 검사 생략 줄에는 전체 검사를 돌렸다는 문구도 남아 있다. 팀 R62 미실행 표지 시험을 별도로 실행해 통과했다. [직접 실행](/private/tmp/pace-p019-t01-recheck.vX6K7y/supplemental.out:169) · [사건 원문](/private/tmp/pace-p019-t01-recheck.vX6K7y/supplemental/check-undeclared/app.wt/P001/projects/P001_261129_check-undeclared/log.jsonl:3) · [팀 시험](/private/tmp/pace-p019-t01-recheck.vX6K7y/selected.out)
- 전체 검사와 기계 검사 각각 성공 종료 직전에 파일 변경을 스테이징하고 작업본 바이트만 되돌렸다. 두 `finish` 모두 1과 `검사 뒤 staged/unstaged 자료가 바뀌었다`, 두 `merge --yes` 모두 1. staged blob·작업본·PROJECT 상태·main HEAD를 보존했다. 기계 검사 쪽에서는 main 선행 커밋의 rebase만 일어났다. [전체 검사](/private/tmp/pace-p019-t01-recheck.vX6K7y/edge-cases.out:438) · [기계 검사](/private/tmp/pace-p019-t01-recheck.vX6K7y/edge-cases.out:503)
- 두 검사 각각 `git update-index --skip-worktree AGENTS.md` 뒤 일반 파일 바이트를 변경했다. 기대는 1이었으나 두 `finish`와 병합 미리보기 모두 0이었다. Git 상태는 깨끗하게 표시됐고 마감 HEAD에는 옛 바이트, 임시 작업본에만 새 바이트가 남았다. 데이터 손실 위험이 있으며 미리보기까지 실행해 실제 삭제 여부는 확인하지 않았다. [입력](/private/tmp/pace-p019-t01-recheck.vX6K7y/finish-hidden.py) · [전체 검사](/private/tmp/pace-p019-t01-recheck.vX6K7y/finish-hidden.out:48) · [기계 검사](/private/tmp/pace-p019-t01-recheck.vX6K7y/finish-hidden.out:117)
- main 직접 마감에서 staged 메모와 미스테이징 마감 문서가 있는 채로 선언 검사가 `exit 23`을 반환했다. `finish` 1. 이전 HEAD에서 검사 1회, main HEAD·인덱스·PROJECT 상태·초안 보존. 대상이 없는 PROJECT-CLOSE 링크는 커밋 전에 거부됐다. 두 입력에서 데이터 손실은 관측되지 않았다. [main 직접](/private/tmp/pace-p019-t01-recheck.vX6K7y/edge-cases.out:564) · [끊긴 링크](/private/tmp/pace-p019-t01-recheck.vX6K7y/edge-cases.out:620)
- 보안 검사가 파일을 만들기 전에는 비밀 파일이 없었다. 검사 중 사전 차단 대조군과 같은 합성 값을 작성하는 입력은 마감 실행과 미리보기가 각각 0이다. 후보 트리에 해당 파일이 존재함을 `git ls-tree`로 확인했다. main에 실제 병합하거나 전송하지 않았다. [실행기](/private/tmp/pace-p019-t01-recheck.vX6K7y/finish-secret-generated.py) · [출력](/private/tmp/pace-p019-t01-recheck.vX6K7y/finish-secret-generated.out:34)

### 자동 검사와 검출력

| 실행 명령 | 종료 | 결과 |
|---|---:|---|
| `node --test test/project-harness.test.ts` | 0 | 98건 통과, 건너뜀 0. [원문](/private/tmp/pace-p019-t01-recheck.vX6K7y/targeted.out) · [종료 코드](/private/tmp/pace-p019-t01-recheck.vX6K7y/targeted.exit) |
| `PACE_SKIP_BROWSER_E2E=1 npm run check` | 실행 중 | 타입 검사 통과, Node 테스트 실행 중. [원문](/private/tmp/pace-p019-t01-recheck.vX6K7y/check.out) · [종료 코드](/private/tmp/pace-p019-t01-recheck.vX6K7y/check.exit) |
| `node --test --test-name-pattern='^경로 안전은 형식 지적과 함께\|^finish: 검사가 index\|^R62 검사 명령이 없는 팀 finish' test/project-harness.test.ts test/team-metrics.test.ts` | 0 | 3건 통과. [원문](/private/tmp/pace-p019-t01-recheck.vX6K7y/selected.out) |
| `PACE_SKIP_BROWSER_E2E=1 node --test --test-name-pattern='^R81 작업 폴더\|^R82 팀 후보\|^R80 rebase' test/team-metrics.test.ts` | 0 | 5건 통과. [원문](/private/tmp/pace-p019-t01-recheck.vX6K7y/proof-cases.out) |

별도 임시 소스 사본에서 앞단 경로 차단 반환과 전체 검사 뒤 지문 비교 반환만 제거하자 해당 기존 테스트 2건이 모두 실패했다(종료 1). 기대한 차단 코드 1 대신 0이 관측됐다. 충돌 인덱스·허가 경로의 Git 종류 변경·숨김 추적 상태·마감 중 비밀은 독립 추가 입력에서 드러났다. [원본 시험](/private/tmp/pace-p019-t01-recheck.vX6K7y/selected.out) · [차단 제거 시험](/private/tmp/pace-p019-t01-recheck.vX6K7y/mutant.out) · [추가 허가 시험](/private/tmp/pace-p019-t01-recheck.vX6K7y/permission-repro.out)

### PM 인계

- HANDOFF: pace-project-lead | 경로 안전 부류의 남은 입력을 한 번에 판정 | TASK T-1·PROJECT F6에 따른 기존 경계와 충돌 인덱스·숨김 추적 상태·허가 파일 종류 변경의 실행 증거. 워크트리 PM이 계약 안의 거부로 처리하거나, 예외가 필요하면 안전 기준 변경 결정(A-1·A-3)으로 올릴 수 있다. 실제 완료·태그 커밋 전이가 관측됐으므로 거부 범위에 포함하는 판정을 권한다.
- **보안** — 허가 경로의 링크가 실제 후보에 커밋됐고, 보안 검사 중 생성한 합성 비밀이 병합 후보에 포함됐다. 실패 검사 출력의 꼬리가 CLI에 그대로 붙는 F4 동작은 합성 진단으로 확인했다. [출력](/private/tmp/pace-p019-t01-recheck.vX6K7y/e2e-v3.out:151)
- **데이터 손실 위험** — 숨김 추적 플래그가 만든 작업본 전용 변경이 병합 미리보기에 드러나지 않는다. 성공 병합과 작업본 삭제는 미실행이다. main 검사 실패 뒤 커밋이 남던 직접 마감 입력은 수정됐고, 테스트 초안의 손실은 없었다.
- **사건 기록** — 작업본에서 수정할 수 있는 경로가 이 증거 문서 한 곳이므로 `pace project log P019 T01 --type note --by agent --msg "…"`는 임시 P019 사본에 실행했다. 종료 0, `사건 기록`. [출력](/private/tmp/pace-p019-t01-recheck.vX6K7y/agent-note.out) · [사건 로그](/private/tmp/pace-p019-t01-recheck.vX6K7y/note-repo/projects/P019_261129_최소_하네스_실험_준비/log.jsonl)

직전 입력과 검사 전후 상태를 같은 임시 환경에서 다시 대조했다. 이전 링크는 막혔지만, 숨겨진 파일 변경과 마감 중 새로 생긴 비밀은 지나갔다. 다음 검증에서는 이 재현들을 함께 돌리고 전체 검사에 필요한 격리 환경부터 확인하겠다.
