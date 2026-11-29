**허브 PM에게 추천하는 안은 TASK.md 9개 행의 부분 교체입니다.** 반복 지적의 원인은 계약 설계에 있습니다. 46·56행은 미지원 Git에서 **읽고 버린 경우**와 **처음부터 읽지 않은 경우**를 구별하지 못하고, 48행은 `new`를 거치지 않는 기존 PROJECT를 변경 경로의 수용 기준으로 둡니다. 64행만 보강하거나 R4 문장을 다시 쓰면 각각 한 문제가 남습니다. 목적·상위 합의 절을 고칠 필요는 없습니다.

### TASK.md 정확한 교체안

행 번호는 현재 R4 판본 기준입니다. 아래에서 지정한 문자열이나 표 셀만 교체하고 같은 행의 나머지 문구는 유지합니다.

| 행 | 교체 대상 | 넣을 문구 |
|---|---|---|
| 45 · T-1 | 첫머리 `커밋된 팀 원본` | `git --no-lazy-fetch --version`이 종료 0인 Git에서, 커밋된 팀 원본 |
| 46 · T-2 | 끝의 `) (P-1)` | `). 정상 lead가 정확히 하나 커밋되어 있어도 옵션 미지원 Git에서는 new의 역할 탐색이 객체를 읽지 않으며(역할 객체 조회 0), new는 종료 0이고 칸은 빈칸이다 (P-1)` |
| 48 · T-4 | 첫 문장 `lead가 있는 팀에서도`부터 `꺼져 있다. `까지 | 삭제. 행 본문은 기존의 «`new`가 채운 칸 + claude·codex가 아닌 도구(cursor) start는»으로 시작합니다. |
| 55 · S-1 | 조건 셀의 `임시 저장소에` | `git --no-lazy-fetch --version` 종료 0인 Git(그 밖은 지원 전제 미확보로 SKIP)의 임시 저장소에 |
| 56 · S-2 | 조건 셀 끝에 추가 | `. 별도로 정상 lead 하나를 커밋한 일반 저장소와 역할 객체가 로컬에 있는 부분 클론에서 PATH의 Git 래퍼로 옵션 미지원을 모사한다. 이 모사는 Windows 또는 실제 Git의 옵션 미지원 시 사유를 남기고 SKIP한다` |
| 56 · S-2 | 기대 결과 셀의 `각 사례마다`와 셀 끝 | `각 사례마다`를 `원본·미커밋 사례마다`로 교체. 끝에 추가할 문장 **“미지원 모사 두 건은 new만 실행해 종료 0·빈칸을 확인한다. 준비 직후 비운 git.log에 래퍼가 옵션 거부 전부터 인자를 기록한다. new 동안 ls-tree·cat-file 호출 행 0건(roleReads가 빈 배열), upload-pack 호출 0건을 단언한다. 어느 한 조회라도 시도한 뒤 결과를 버리면 칸이 비어도 roleReads 단언이 실패한다.”** |
| 57 · S-3 | 조건 셀의 `lead 1 커밋` | `git --no-lazy-fetch --version` 종료 0인 Git(그 밖은 지원 전제 미확보로 SKIP)에 lead 1 커밋 |
| 58 · S-4 | 검증 기준 셀 `T-4` | `cursor는 T-4, 기존 빈칸은 BR01:26 필수 회귀` |
| 58 · S-4 | 조건 셀 전체 | `기존 빈칸 회귀는 Git 옵션 지원과 무관하게 빈칸 PROJECT를 준비한 뒤 lead 1명을 커밋 / cursor는 git --no-lazy-fetch --version 종료 0인 Git에서 new가 채운 칸 + 가짜 Orca(지원 전제 미확보 시 cursor만 SKIP)` |
| 59 · S-5 | 조건 셀의 `격리 임시 Git 저장소` | 실제 launch에 쓸 Git에서 `git --no-lazy-fetch --version` 종료 0을 확인한 격리 임시 저장소(지원 전제 미확보 시 사유와 함께 S-5 미실행·미확인으로 기록하고, 지원 환경의 실제 launch 증거로 판정) |
| 64 · 접근 | 불릿 전체 | `- project new 전용 soleLeadRole(root)는 역할 탐색의 어떤 객체 조회보다 먼저 git --no-lazy-fetch --version으로 옵션 지원을 확인한다. 확인 실패 시 역할 객체를 읽지 않고 undefined를 반환해 new는 빈칸·종료 0이다. 지원 시 HEAD 커밋을 한 번 확정하고, 그 조회부터 팀 목록·경로·blob 판독까지 모든 역할 객체 조회에 --no-lazy-fetch를 붙인다. agents·legacy의 .md 후보(legacy의 resources.md 제외)를 refText·findTeamSource·parseTeamSource로 엄격히 읽어 안전한 이름의 lead가 정확히 하나면 그 이름을 반환한다. 필요한 객체가 누락되면 재시도 없이 빈칸으로 두며, 다른 판독 예외도 new를 막지 않는다.` |

### 코드 대조와 남은 증거 한계

- **64행의 순서는 구현과 일치합니다.** `newReadOptions()`가 `HEAD^{commit}` 확정보다 먼저 실행되고, 같은 옵션이 목록·별칭 검사와 `refText`의 크기·본문 조회까지 전달됩니다. 실패는 `undefined`로 회수됩니다. 이 보장은 **`new`의 역할 탐색**에 한정해야 합니다. `newProject` 전체나 이후 `start`의 모든 Git 호출로 넓히면 구현과 어긋납니다. [worker-role.ts:78](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/team/worker-role.ts:78) · [worker-role.ts:101](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/team/worker-role.ts:101) · [harness.ts:522](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/project/harness.ts:522)
- **46·56행은 보장과 계측을 구분합니다.** 래퍼는 옵션을 거부하기 전에 호출 인자를 기록하고, 시험은 `new` 직전 로그를 비운 뒤 `ls-tree`·`cat-file` 두 명령만 `roleReads`로 셉니다. `rev-parse` 선행 여부는 이 단언만으로 검출할 수 없어 64행의 호출 순서로 대조해야 합니다. 일반 실패 사례는 `start --no-launch`까지 실행하지만 미지원 모사는 `new`에서 끝납니다. 기존 실행 기록에서도 미지원 분기의 무옵션 판독 변형 M24는 두 저장소에서 실패했습니다. [시험:543](/Volumes/Data/AiStudio/workspace/pace.wt/P018/test/project-role.test.ts:543) · [래퍼·집계:691](/Volumes/Data/AiStudio/workspace/pace.wt/P018/test/project-role.test.ts:691) · [모사 단언:719](/Volumes/Data/AiStudio/workspace/pace.wt/P018/test/project-role.test.ts:719) · [변형 기록:79](/Volumes/Data/AiStudio/workspace/pace.wt/P018/projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/tasks/T01_새_프로젝트의_작업자_역할_채우기/evidence/mutation.md:79)
- **55·57·58행은 실제 skip 조건과 맞습니다.** 기본 S-1·S-3·cursor에는 `fillsOnly`가 걸리고 기존 빈칸 회귀에는 없습니다. **59행은 수동 증거의 판정 방법을 제안한 것**입니다. 기존 S-5 원문에는 실제 칸 채움과 launch가 기록돼 있지만 당시 옵션 확인 명령의 종료 코드는 명시되지 않았습니다. 당시 명령을 실행했다고 소급 기재할 근거는 없습니다. [조건:471](/Volumes/Data/AiStudio/workspace/pace.wt/P018/test/project-role.test.ts:471) · [S-3:552](/Volumes/Data/AiStudio/workspace/pace.wt/P018/test/project-role.test.ts:552) · [S-4 두 사례:573](/Volumes/Data/AiStudio/workspace/pace.wt/P018/test/project-role.test.ts:573) · [실제 launch 원문:3](/Volumes/Data/AiStudio/workspace/pace.wt/P018/projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/tasks/T01_새_프로젝트의_작업자_역할_채우기/evidence/real-launch.md:3)

### 재개 목적 파일에 넣을 문구

> 현재 해시의 TASK 전체를 독립 검토한다. A-1의 객체 미조회 범위는 `new`의 역할 탐색이다. 옵션 확인과 첫 커밋 조회의 순서, 미지원 모사의 `ls-tree`·`cat-file` 0건, 지원 Git에서 누락 객체를 가져오거나 재시도하지 않는 경로를 각각 대조한다. T-3·T-4의 채워진 칸은 T-1의 지원 Git 전제를 따른다. S-4 기존 빈칸은 BR01:26 필수 회귀로서 옵션 지원과 무관하게 실행한다. S-5의 전제와 기존 호스트 증거의 실제 관찰을 구별한다. Q1은 사전 검출력 질문의 경계를 정하며 실제 보안 경로의 누락은 계속 검토한다.
>
> 이번 재개 근거는 수정본 해시에 대한 **owner 사전 위임(P018)에 따른 허브 결정**이다. 이전 복원 결정은 당시 R4 해시에 적용됐다. 읽기 전용 검토와 후속 구현 허가를 구분해, `pre-gate-expert.md`의 구현 3개·부수 파일 5개를 용도별로 대조하고 합당한 저장소 상대 경로와 수정본의 보호 행을 반환한다.

**계약 영향과 마감 확인.** A-1은 이미 승인된 구형 Git 예외이고 Q2의 단일 lead 채움·팀 측정 목적은 유지됩니다. 특히 (마)는 BR01:26을 S-4에서 독립적으로 실행하고 역할·팀 측정 부재를 계속 단언하므로 **요구의 위치 이동**입니다. 비용은 계약 해시 변경과 마지막 검토 1회입니다. 문장은 복원할 수 있지만 검토 횟수는 복원되지 않습니다. 이번에는 읽기 전용으로 원문과 코드를 대조했고 시험·게이트를 재실행하지 않았습니다.

**HANDOFF: 허브 PM | 9개 행 부분 교체와 마지막 독립 검토 1회 추천 |** 해소 관찰은 수정본 해시의 독립 pass, `implementation` 허가, 실제 변경 경로를 포괄하는 목록, `project check` 범위 오류 0건입니다. 음성 대조는 S-2에서 조회 후 빈칸을 반환해도 `roleReads`가 실패하고, S-4에서 기존 빈칸 회귀만은 구형 Git에서도 실행되는 것입니다. 다시 막히면 누락 경로·관측·결정 근거 중 어느 것인지 원문과 함께 허브에 반환합니다.
