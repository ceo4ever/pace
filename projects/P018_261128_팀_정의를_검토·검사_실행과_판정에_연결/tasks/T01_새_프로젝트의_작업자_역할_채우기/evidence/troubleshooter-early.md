**T-2를 유지하는 것이 owner Q2의 목적에 맞습니다.** 정상 팀에서는 자동으로 채운 칸을 통해 실제 Orca 세션이 lead 정의를 받았고 팀 측정도 켜졌습니다. 반면 5회차의 두 경로 별칭 사례에서는 자동으로 채운 칸 때문에 첫 `start`가 worktree를 만든 뒤 종료 1이 됐고, 같은 입력에서 칸만 비우면 종료 0이었습니다. 막힌 목표는 모든 `start`의 성공을 예측하는 일이 아니라, **같은 커밋과 체크아웃 조건에서 기존 판독기가 사용할 수 없는 역할을 `new`가 써 넣는 일을 막는 것**입니다. [BR01:14](backlogs/BL261128_01_팀_정의를_검토·검사_실행과_판정에_연결/BR01_새_프로젝트의_작업자_역할_채우기.md#L14) · [TASK.md:45](projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/tasks/T01_새_프로젝트의_작업자_역할_채우기/TASK.md#L45) · [tester 5회차:6](projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/tasks/T01_새_프로젝트의_작업자_역할_채우기/evidence/tester-post/round5.md#L6)

### 반복 원인과 Q1 적용

**주원인은 `new`의 설계 층입니다.** `soleLeadRole`은 Git 트리에서 이름을 열거하고 blob을 읽어 단일 lead를 확정합니다. 첫 `start`의 생성 전 검사도 같은 ref 판독을 쓰므로 이 결정을 독립적으로 검증하지 못합니다. 실제 차이는 `git worktree add` 뒤에 드러납니다. `launchWorker`는 새 파일시스템에서 정본·legacy 경로를 모두 열고, 실제 파일 크기를 검사하고, 선택된 원본 경로와 지문도 다시 대조합니다. 2~4회차 수정은 Git 트리에서 식별할 수 있는 손상 범위를 넓혔지만, **Git에서 보이는 원본과 체크아웃에서 열리는 원본이 동등한지**는 여전히 확인하지 않습니다. 템플릿 기록 오류나 Orca 실행 오류라는 설명은 `--no-launch` 재현과 맞지 않습니다. [worker-role.ts:80](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/team/worker-role.ts:80) · [harness.ts:836](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/project/harness.ts:836) · [harness.ts:889](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/project/harness.ts:889) · [harness.ts:735](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/project/harness.ts:735)

| 5회차 입력 | 생성 전후 판단이 갈리는 이유 | Q1의 ‘실제 경로에서 닿지 않는 입력’ 여부 |
|---|---|---|
| `agents/pm.MD` + legacy `pm.md` | `.md` 열거가 `pm.MD`를 제외합니다. 두 파일은 부모가 달라 전체 경로 접기 검사에도 충돌이 없습니다. 그러나 대소문자 비구분 볼륨에서 `findTeamSource("pm")`가 여는 두 경로는 모두 존재합니다. | **해당 없음.** tester가 일반 `git add`와 실제 CLI로 재현했고 빈칸 대조가 성공했습니다. |
| `agentſ`가 `agents`를 가림 | `NFC`와 `toLowerCase()`로 만든 키가 해당 볼륨의 경로 조회 결과와 다릅니다. legacy lead를 읽을 때도 판독기는 먼저 정본 경로의 조상이 디렉터리인지 확인합니다. | **해당 없음.** 해당 macOS 볼륨에서 실제 CLI 실패와 빈칸 대조가 기록됐습니다. 다른 볼륨에서도 같다고 일반화할 근거는 없습니다. |
| `eol=crlf`, lead blob 65,536바이트 | ref 판독은 상한과 같아 통과합니다. 체크아웃 파일은 65,579바이트이고, `readTeamFile`은 텍스트 정규화 전에 파일 크기로 거부합니다. | **해당 없음.** tester가 체크아웃 후 크기와 실패를 기록했습니다. 빈칸 대조 성공은 호출 PM의 요약에 있으며, 5회차 원문에 그 대조 결과가 명시된 것은 앞의 두 사례입니다. |

세 사례 모두 `new`가 역할 사용을 허용한 뒤 실제 실행 경로에서 실패하므로 Q1의 ‘안전 쪽 과잉 거부’에도 해당하지 않습니다. 이번 진단에서는 코드·계약·tester 원문을 읽기 전용으로 대조했습니다. 위 수치와 CLI 종료 코드는 tester의 실행 결과입니다. [worker-role.ts:55](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/team/worker-role.ts:55) · [worker-role.ts:70](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/team/worker-role.ts:70) · [store.ts:44](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/team/store.ts:44) · [store.ts:62](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/team/store.ts:62) · [tester 5회차:11·16](projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/tasks/T01_새_프로젝트의_작업자_역할_채우기/evidence/tester-post/round5.md#L11)

### 해결안 비교

| 선택지 | 목표 달성 방식 | 비용·위험·범위·되돌리기 |
|---|---|---|
| **① `new`가 동등성을 확인할 수 있는 입력에서만 채움 — 추천** | HEAD에서 기존 방식으로 팀 전체를 판독한 뒤, 정본·legacy **양쪽 조회 경로와 조상**에 대해 체크아웃 결과를 보수적으로 확인합니다. 팀 원본 디렉터리에서 해석을 보장할 수 없는 이름·종류가 조회를 가릴 수 있으면 빈칸으로 둡니다. 내용은 적용되는 Git 속성·설정에서 변환 후에도 UTF-8·크기·정규화 지문이 유지되는 경우에만 채웁니다. LF→CRLF는 실제 개행 수로 상한을 계산할 수 있고, 결과를 보장할 수 없는 필터는 실행하지 않고 빈칸으로 둡니다. | 중간 비용, **T01 범위 안**. 정상 팀을 과도하게 비울 위험이 있으므로 정본·legacy 정상 팀과 작은 CRLF 파일을 양성 대조로 둡니다. `.pace` 전체를 제한하면 관련 없는 파일 때문에 Q2가 약해집니다. `new` 전용 판정만 되돌릴 수 있습니다. |
| **② `new`에서 격리 체크아웃을 만들고 두 판독 결과를 대조** | 대상과 같은 파일시스템·유효 Git 설정에서 같은 커밋을 체크아웃하고, 팀 전체와 선택된 lead의 이름·원본 경로·정규화 지문을 기존 함수로 대조합니다. | 높은 비용. 볼륨이나 설정이 다르면 증명력이 떨어지고, 실제 체크아웃은 외부 필터 실행과 임시 상태 정리 문제를 `new`에 들여옵니다. 판독기 수정 없이 가능하지만 민감 경로의 실행 효과가 커집니다. 코드 복원과 임시 상태 정리는 별개입니다. **독립 시험의 기준 동작**으로 쓰는 편이 적합합니다. |
| **③ 이번 세 입력을 개별 차단** | `.MD`, long s, CRLF 경계를 기존 검사에 각각 추가합니다. | 낮은 비용, **T01 범위 안**, 개별 변경을 쉽게 되돌릴 수 있습니다. 다음 이름 별칭이나 다른 체크아웃 변환에도 같은 판단 기준을 적용할 근거가 없어 반복 원인이 남습니다. |

①의 기준은 **커밋된 팀**이어야 합니다. 현재 main 작업본을 그대로 읽는 방식은 더 간단해 보이지만, HEAD에 유효한 lead가 있고 main에서만 그 파일을 지운 경우에도 역할을 채워야 한다는 기존 회귀 시험을 깨뜨립니다. 또한 ①이 보장하는 시점은 `new`가 관찰한 커밋과 설정까지입니다. 이후 HEAD·설정 변경이나 `worktree 준비` 명령이 역할 파일을 바꾸는 경우까지 보장하려면 계약이 달라집니다. [project-role.test.ts:590](/Volumes/Data/AiStudio/workspace/pace.wt/P018/test/project-role.test.ts:590) · [harness.ts:893](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/project/harness.ts:893) · [TASK.md:33](projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/tasks/T01_새_프로젝트의_작업자_역할_채우기/TASK.md#L33)

### 검증 계획

1. **실패가 해소됐다는 관찰.** 격리 저장소·`PACE_HOME`에서 세 입력을 각각 일반 커밋하고 `new → start --agent codex --no-launch`를 실행합니다. 세 경우 모두 `new=0`, 역할 칸 빈칸, `start=0`, 시작 사건에 역할·팀 측정 없음까지 확인합니다. 별칭 두 건은 실제 경로가 같은 이름으로 열리는 볼륨에서 실행하고, CRLF는 blob과 체크아웃의 바이트 수를 각각 남깁니다.
2. **정상 팀을 계속 쓰는지 확인.** 정본 단일 lead, legacy 단일 lead, CRLF 변환 뒤 정확히 65,536바이트인 유효 원본은 역할이 채워지고 `role.source=project`여야 합니다. 65,537바이트인 짝은 빈칸이어야 합니다. main에서만 lead를 삭제한 기존 시험과 팀 원본이 없는 저장소도 함께 실행합니다. 정상 실제 launch의 프로필·lead 수신 관찰은 T-3 기준에 연결합니다. [project-role.test.ts:495](/Volumes/Data/AiStudio/workspace/pace.wt/P018/test/project-role.test.ts:495) · [project-role.test.ts:592](/Volumes/Data/AiStudio/workspace/pace.wt/P018/test/project-role.test.ts:592)
3. **음성 대조와 재발 시 다음 수.** 격리 사본에서 경로 동등성 검사만 제거하면 별칭 시험이, 변환 후 크기 검사만 제거하면 CRLF 경계 시험이 실패해야 합니다. 늘 빈칸을 쓰는 변형에서는 정상 단일 lead 시험이 실패해야 합니다. 새 반례가 나오면 같은 커밋에서 *조회한 두 경로, 파일 종류, 변환 전후 바이트, 정규화 지문* 중 처음 달라진 값을 남깁니다. ①의 허용 조건으로 그 차이를 설명할 수 없으면 ②를 시험 기준으로 대조한 뒤 PM이 설계를 재검토합니다. 마지막으로 계약의 전체 검사 `PACE_SKIP_BROWSER_E2E=1 npm run check`를 실행합니다. [TASK.md:49](projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/tasks/T01_새_프로젝트의_작업자_역할_채우기/TASK.md#L49)

**HANDOFF: P018 워크트리 PM | ① 적용 추천 및 검증 계획 |** 현재 근거로 세 지적을 Q1의 도달 불가 예외로 돌릴 수 없습니다. ①의 적용은 호출 PM이 결정할 수 있습니다. `start`·판독기를 변경하거나 T-2 완료 기준을 좁히는 선택은 계약 변경이므로 허브를 통해 owner에게 A-1 결정을 요청할 사안입니다. [decision-rights.md:19](/Volumes/Data/AiStudio/workspace/pace.wt/P018/skills/pace-project-dev/references/decision-rights.md:19)