**main Codex에 권고합니다. T01의 목표는 적정하고, 반복 실패의 원인은 T-3·S-5의 시험 설계에 있습니다.** 실제 P018 Claude 작업자 transcript를 읽어 보니, 워크트리 PM이 제안한 두 관측을 모두 뒷받침하는 기록이 있었습니다. 가장 작은 해결안은 `TASK.md` 47행과 59행에서 작업자 응답의 값 대조를 **같은 세션의 훅 첨부·lead 읽기 결과·시작 응답 대조**로 바꾸는 것입니다.

### 1. 목표와 F4의 원인

owner Q2는 새 PROJECT의 역할 칸을 채워 기존 제우스 프로필에 lead 정의를 더해 실행하도록 정했습니다. BR01은 `new`로 만든 프로젝트의 실제 launch 한 번에서 그 결합을 관측하고 팀 측정 v1을 확인하도록 명시합니다. 따라서 실제 launch를 유지할 근거가 있습니다. 호스트의 일반적인 부트 신뢰성이나 모델·effort 실적재까지 증명하는 것은 이 계약을 넘어갑니다. [BACKLOG.md 109행](/Volumes/Data/AiStudio/workspace/pace.wt/P018/backlogs/BL261128_01_팀_정의를_검토·검사_실행과_판정에_연결/BACKLOG.md:109) · [BR01 25행](/Volumes/Data/AiStudio/workspace/pace.wt/P018/backlogs/BL261128_01_팀_정의를_검토·검사_실행과_판정에_연결/BR01_새_프로젝트의_작업자_역할_채우기.md:25) · [PROJECT.md 48행](/Volumes/Data/AiStudio/workspace/pace.wt/P018/projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/PROJECT.md:48)

**F4가 짚은 결함은 값이 맞아도 그 출처를 가릴 수 없다는 점입니다.** 시작 지시 자체에 정규화 SHA256이 들어 있어 응답에서 같은 지문을 얻을 수 있습니다. 프로필 이름·호칭도 작업자가 로컬 파일에서 읽을 수 있고, PM이 가정한 기본 홈과 실제 훅의 `PACE_HOME`이 다를 수 있습니다. R1 뒤 인용할 값을 늘렸지만 이 두 경로는 그대로였습니다. 이는 시험 설계의 반례이며, 실제 세션에서 프로필이 누락됐거나 작업자가 지문을 복사했다는 관측은 없습니다. [R2.json 65행](/Volumes/Data/AiStudio/workspace/pace.wt/P018/projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/tasks/T01_새_프로젝트의_작업자_역할_채우기/review-records/R2.json:65) · [worker-role.ts 80행](/Volumes/Data/AiStudio/workspace/pace/src/team/worker-role.ts:80) · [paths.ts 42행](/Volumes/Data/AiStudio/workspace/pace/src/core/paths.ts:42)

### 2. 실제 호스트 자료로 가능한가

기존 P018 작업자의 로컬 Claude transcript JSONL을 읽기 전용으로 확인했습니다. 세션 식별자와 프로필 본문은 생략합니다.

| 원문 위치 | 실제 확인한 내용 | S-5에서 쓸 관측 |
|---|---|---|
| JSONL 6–8행 | 6행은 `hook_success`, 8행은 `hookEvent=SessionStart`인 `hook_additional_context`였습니다. 8행의 `content`에 프로필 표지, 제우스, `## SOUL`, `## USER`가 있었습니다. | 훅 성공 여부와 별도로 **호스트가 세션 맥락에 첨부한 내용**에서 기대 프로필의 식별 가능한 내용을 확인할 수 있습니다. |
| JSONL 38–39행 | `Bash`가 lead 원본을 열어 UTF-8로 읽고 CRLF를 LF로 정규화한 뒤 SHA256을 계산했습니다. 같은 도구 호출에 연결된 성공 결과가 있었습니다. | 시작 지시에 적힌 지문과 독립적으로 원본을 읽은 경로와 계산 결과를 확인할 수 있습니다. |
| JSONL 54–55행 | `Bash`가 해당 lead 파일을 `cat`했고, 연결된 성공 결과에 정의 본문의 `## 정체성`이 있었습니다. | `Read`라는 도구 이름을 고정할 필요 없이 작업자에게 실제로 돌아간 정의 본문을 확인할 수 있습니다. |

이 세션은 **관측 방법의 실현 가능성**을 입증합니다. P018의 칸은 허브가 채웠으므로 새 구현의 `new → start` 증거는 구현 뒤 별도 실행에서 얻어야 합니다. 그 실행에서도 같은 형식이 보존될지, 훅이 어느 프로필 홈을 사용할지는 아직 미확인입니다. Claude 기록은 계정별 설정 폴더에도 있으며, PACE의 기존 탐색 코드도 설정 루트와 작업 디렉터리를 함께 확인합니다. [PROJECT.md 88행](/Volumes/Data/AiStudio/workspace/pace.wt/P018/projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/PROJECT.md:88) · [tokens.ts 62행](/Volumes/Data/AiStudio/workspace/pace/src/project/tokens.ts:62) · [boot.ts 86행](/Volumes/Data/AiStudio/workspace/pace/src/boot.ts:86)

### 3. 최소 수정과 독립 재검증

- **T-3 47행**에는 실제 세션 하나에서 기존 제우스 프로필 맥락과 지정한 lead 본문 수신을 확인한다는 결과를 둡니다. **S-5 59행**에는 관측 방법을 둡니다. PM이 `new`가 쓴 칸, 같은 작업트리의 실제 시작 지시 첫 줄, `SessionStart` 첨부의 프로필 식별 내용, 지정 lead 경로의 도구 호출과 성공 결과, 작업자의 짧은 시작 응답, start 사건의 `teamMetricsVersion: 1`과 `settingsStatus: arguments`를 연결합니다. 프로필 파일을 기대값으로 쓸 때는 실제 훅이 사용한 홈을 확인합니다. `evidence/real-launch.md`에는 로컬 원문의 행 위치·최소 발췌·지문만 남깁니다. [TASK.md 47행](/Volumes/Data/AiStudio/workspace/pace.wt/P018/projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/tasks/T01_새_프로젝트의_작업자_역할_채우기/TASK.md:47) · [TASK.md 59행](/Volumes/Data/AiStudio/workspace/pace.wt/P018/projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/tasks/T01_새_프로젝트의_작업자_역할_채우기/TASK.md:59)
- **음성 대조는 같은 기록으로 충분합니다.** 프로필 첨부를 가리고 훅 성공·작업자 응답만 보여 주면 프로필 수신은 미확인이어야 합니다. lead 읽기 결과를 가리고 시작 지시의 지문과 응답만 보여 주면 정의 수신도 미확인이어야 합니다. 두 대조 모두 추가 launch 없이 F4가 되살아나는지 확인합니다.
- **재검토 범위**는 최신 TASK 해시에서 R2 F4의 두 반례와 47·59행 수정 영향입니다. R2가 해소로 기록한 F1–F3과 S-3의 인자·측정 검증은 기존 근거를 참조합니다. 사전 독립 검토에서는 계획의 검출력을 확인하고, 구현 후 tester가 새 launch 원문을 대조합니다. 비용은 TASK 두 행 수정과 예정된 launch 한 번의 기록 판독입니다. 주요 위험은 다른 세션과의 혼동과 프로필 원문 과다 보존이므로, 로컬에서 작업트리·시작 지시·도구 호출 ID를 맞추고 Git에는 최소 증거만 둡니다. 문구 수정은 두 행 단위로 되돌릴 수 있습니다. [decision-rights.md 11행](/Users/lucas/.agents/skills/pace-project-dev/references/decision-rights.md:11)

### 4. 실제 launch 기록이 비었을 때

먼저 실제 Claude 설정 루트와 임시 작업트리 경로를 맞추고, 같은 세션의 다른 호스트 원문에서 **전달된 초기 맥락** 또는 **연결된 도구 결과**를 찾습니다. 이 방법은 파일 판독 비용만 들고 기존 launch를 보존합니다. 그래도 한쪽이 비면 해당 관측을 미확인으로 기록합니다. 기록이 빠진 이유와 다음 실행에서 확보할 방법이 확인된 경우에만, 허브가 격리 실행 한 번의 재시도 비용을 판단하는 편이 좋습니다. 훅을 별도로 실행한 출력은 부트 진단에 쓸 수 있지만 해당 작업자 세션의 수신 공백은 남습니다. 필수 관측을 줄이거나 미확인 상태로 진행하려는 경우에는 허브가 A-1/A-3에 따라 owner에게 선택지를 올립니다. [decision-rights.md 13행](/Users/lucas/.agents/skills/pace-project-dev/references/decision-rights.md:13)

호출 이력상 기본 Claude `fable/high`는 `agent_failed`(종료 1)로 분석을 반환하지 못했습니다. 이번 응답은 같은 공동 시도 1의 Codex 복구 자문입니다. 실제 수행은 계약·검토·구현 원문과 기존 호스트 기록의 읽기 전용 대조까지입니다. 새 launch와 독립 재검증은 남아 있습니다.

HANDOFF: main Codex | T-3·S-5 두 행 수정 권고와 F4 독립 재검증 계획 | BR01 25행, R2 F4, 기존 P018 Claude transcript 8·38–39·54–55행
