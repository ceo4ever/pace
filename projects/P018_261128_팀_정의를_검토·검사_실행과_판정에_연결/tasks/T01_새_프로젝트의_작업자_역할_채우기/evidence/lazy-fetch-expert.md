**추천은 `project new`의 역할 탐색에서 실행하는 각 Git 객체 조회에 전역 옵션 `--no-lazy-fetch`를 직접 붙이는 것입니다.** 이 방식이면 조회를 수행하는 Git이 옵션을 지원해야만 `ls-tree`나 `cat-file`이 실행됩니다. 지원하는 Git은 부분 클론에서도 필요한 객체가 이미 로컬에 있으면 lead를 채울 수 있습니다. 별도 버전표나 `cat-file --filters` 예측은 필요하지 않습니다. 다만 **옵션을 지원하지 않는 일반 로컬 저장소까지 일괄 빈칸으로 만드는 것은 T-1 회귀**이므로, 구형 Git의 일반 저장소 경로는 따로 구분해야 합니다. [BR01:14](/Volumes/Data/AiStudio/workspace/pace.wt/P018/backlogs/BL261128_01_팀_정의를_검토·검사_실행과_판정에_연결/BR01_새_프로젝트의_작업자_역할_채우기.md:14)

**1. 신규 경계와 관측 한계.** `newProject`는 `soleLeadRole`을 호출하면서 프로젝트 생성 시점에 처음으로 팀 트리와 구성원 blob을 자동 조회합니다. `soleLeadRole`의 `catch`는 판독 오류를 빈칸으로 바꿀 수 있지만, Git이 오류를 반환하기 전에 시작한 fetch는 취소할 수 없습니다. 원인 층은 역할 파서보다 앞선 **Git 객체 판독의 실행 설계**입니다. 기존 `start`가 같은 판독기를 쓰는 사실은 `new`에서 늘어난 호출을 해소하지 않습니다. 8회차에서 직접 관측한 것은 Git 2.55.0의 차단 성공과, 같은 바이너리에서 환경 차단만 제거했을 때 로컬 대조에서 fetch 자식이 시작되고 칸이 채워진 결과입니다. 구형 버전에 대한 근거는 8회차에 기록된 소스 대조이며, 구형 실행 파일로 같은 결과를 관측한 기록은 없습니다. 실제 Orca launch와 직전 PM 전체 검사 통과는 정상 경로의 별도 근거입니다. [harness.ts:536](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/project/harness.ts:536) · [worker-role.ts:89](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/team/worker-role.ts:89) · [SECURITY.md:11](/Volumes/Data/AiStudio/workspace/pace.wt/P018/docs/SECURITY.md:11) · [round8.md:10](/Volumes/Data/AiStudio/workspace/pace.wt/P018/projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/tasks/T01_새_프로젝트의_작업자_역할_채우기/evidence/tester-post/round8.md:10)

**2. 최소 설계와 대안.**

- 역할 탐색에 도달하면 객체를 읽지 않는 `git --no-lazy-fetch --version`으로 기능을 판별할 수 있습니다. 이번 읽기 전용 조사에서는 `/usr/bin/git`이 이 명령에 `2.54.0 (Apple Git-157)`을 반환했습니다. 지원 경로에서는 디렉터리 자체와 내용 열거, 경로 별칭 검사, 개별 파일의 경로·크기·본문 조회 **모두**에 옵션을 전달합니다. 실제 조회가 실패하면 빈칸으로 끝냅니다. 누락 객체 오류를 옵션 미지원으로 해석해 옵션 없이 재시도하면 방어가 풀립니다. `refText`는 `start`도 쓰므로 `new` 호출에서만 이 정책을 전달하는 편이 작고 되돌리기 쉽습니다. [worker-role.ts:15](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/team/worker-role.ts:15) · [worker-role.ts:39](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/team/worker-role.ts:39) · [worker-role.ts:77](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/team/worker-role.ts:77) · [worker-role.ts:112](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/team/worker-role.ts:112)
- **구형 호환 분기는 옵션 미지원이 확인된 경우에만** 엽니다. 같은 실행 파일·저장소·환경에서 객체를 읽지 않는 Git 설정 조회로 유효 설정을 확인합니다. include와 상속 설정을 반영하고 `extensions.partialClone`, `remote.*.promisor`, `remote.*.partialCloneFilter` 등 부분 클론 표지가 있거나 설정 판독 결과가 불명확하면 **첫 객체 조회 전에** 빈칸으로 끝냅니다. 일반 저장소임을 확인한 경우에만 기존 로컬 판독을 허용합니다. 설정 조회의 정상적인 ‘일치 없음’과 구문 오류·실행 실패는 구별해야 합니다. 여러 Git이 설치된 환경에서는 지원 여부를 프로세스 전체에 캐시하지 말고, 특히 옵션 없는 호환 분기에서는 판별한 실행 파일과 실제 판독 파일을 일치시킵니다. 이 보장의 범위는 `new`의 역할 탐색입니다. 저장소 설정 오류 때문에 `new`의 다른 선행 단계에서 이미 실패하는 경우까지 종료 0을 보장하는 변경은 별도입니다.
- 더 작은 대안은 기능 탐지 없이 모든 조회에 옵션을 붙이고 실패하면 빈칸으로 끝내는 것입니다. 변경·복구 비용은 가장 낮지만 구형 일반 저장소의 정상 lead도 잃습니다. 반대로 부분 클론 표지만 보고 모든 버전에서 빈칸 처리하면 최신 부분 클론의 로컬 정상 원본을 잃습니다. 두 비용 때문에 **지원 경로 우선, 확인된 구형에서만 설정 분기**를 추천합니다. [TASK.md:45](/Volumes/Data/AiStudio/workspace/pace.wt/P018/projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/tasks/T01_새_프로젝트의_작업자_역할_채우기/TASK.md:45)

**3. tester 인수는 실제 `project new`의 결과와 자식 프로세스 관찰을 함께 봅니다.** 아래는 제안한 검증이며 이번 자문에서 실행하지 않았습니다. 로컬 fixture만 쓰고 관찰 구간을 `new` 한 번으로 한정하면 준비 단계나 후속 `start`의 Git 호출과 섞이지 않습니다. [test/project-role.test.ts:483](/Volumes/Data/AiStudio/workspace/pace.wt/P018/test/project-role.test.ts:483)

| 구분 | 인수 관찰 |
|---|---|
| 일반 로컬 긍정 | 종료 0, 주석 유지, 단일 lead 기입, fetch 자식 0건. 이어서 기존 `start --no-launch`가 `role.source: project`를 기록합니다. 구형 호환 분기에서도 일반 저장소 긍정을 확인합니다. |
| 지원 Git의 부분 클론 긍정 | 부분 클론 설정을 유지하고 필요한 트리·blob을 모두 로컬에 둡니다. 종료 0, lead 기입, fetch·전송 자식 0건입니다. 부분 클론 일괄 빈칸 회귀를 가릅니다. |
| 지원 Git의 누락 객체 음성 | 역할 blob 누락과 경로상의 tree 누락을 따로 둡니다. 각각 종료 0, 빈칸, fetch·전송 자식 0건입니다. 접속 실패만 관찰하면 이미 시작된 fetch를 놓칩니다. |
| 구형·불명 모사 | 옵션 미지원과 설정 판독 오류를 각각 모사합니다. 부분 클론·불명 분기에서 **역할 객체 조회 자체가 0건**이고 종료 0·빈칸이어야 합니다. 모사 결과와 실제 구형 바이너리 실측은 별도 표기합니다. |

실패하면 첫 객체 조회의 실행 파일·인자와 최초 fetch 자식을 대조하십시오. 정상 부분 클론만 빈칸이면 지원 판별이나 과도한 설정 분기를, 누락 tree에서만 fetch가 보이면 디렉터리 열거·별칭 검사 호출을 먼저 좁힐 수 있습니다. 기존 `start`의 빈 역할·명시 역할 선택과 실제 launch 근거는 그대로 회귀 비교에 쓸 수 있습니다. [test/project-role.test.ts:494](/Volumes/Data/AiStudio/workspace/pace.wt/P018/test/project-role.test.ts:494) · [round8.md:12](/Volumes/Data/AiStudio/workspace/pace.wt/P018/projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/tasks/T01_새_프로젝트의_작업자_역할_채우기/evidence/tester-post/round8.md:12)

**4. 결정 권한.** 이 방어와 로컬 재검증은 합의한 자동 채움·빈칸 기준을 달성하는 작업이므로 허브 PM이 선택할 수 있습니다. 추가 owner 승인이 필요한 실제 사유는 현재 없습니다. 구형 일반 저장소의 자동 채움을 포기하거나 남은 필수 증거를 면제하고 마감하려는 경우에는 각각 A-1·A-3 판단이 생깁니다. 구형 바이너리 실측은 여전히 미확인이며, 이번 자문은 로컬 원문 조사와 옵션 인식 확인까지만 수행했습니다. [결정 권한 A:11](/Volumes/Data/AiStudio/workspace/pace.wt/P018/skills/pace-project-dev/references/decision-rights.md:11)

HANDOFF: P018 T01 허브 PM | `new` 전용 Git 판독 방어와 tester 인수 계획 | BR01·T-1/T-2·8회차 로컬 대조
