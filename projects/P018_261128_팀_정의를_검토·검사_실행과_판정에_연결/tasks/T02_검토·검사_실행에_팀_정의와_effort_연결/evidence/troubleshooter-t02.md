# 문제 해결자 반환 — T02 tester 2회차 같은 부류 재발 (2026-11-29 12:15:22–12:17:51 KST)

- 호출: 워크트리 PM, 설치본 `pace agent run --agent codex --mode p --model gpt-6.2-astra --effort medium --prompt-file <정의 본문+요청> --call-agent pace-troubleshooter --call-scope P018 --call-task T02`(설치본은 라벨 동작이라 정의 본문을 요청 앞에 PM이 붙였다 — `docs/TEAM.md` 기존 절차), 읽기 전용
- 보고: model `gpt-6.2-astra`, effort `medium`, 148613ms
- 허브 결정(msg_d72cc504b101): 같은 부류(시험 검출력) 재발이라 수정 전 1회 호출, 묻는 것은 (A)(B) 같은 부류 추가 목록과 (A)(B)(C) 수정안 평가

## 반환 원문

**T02의 목표는 BR02의 상위 목적과 맞습니다. 추천은 A를 run과 무지정 회귀까지 확장하고, B는 호출 종류별 귀속 규칙으로 나누며, C는 두 지표가 같은 병합 결과를 소비하도록 적용하는 것입니다.** 특히 B의 “verify도 worktree 정의를 싣는다”는 기대값은 **대상 파일이 worktree에 있을 때** 성립합니다. main 산출물을 검토하면 main 정의를 싣고 main 원장에 기록하는 것이 현재 계약과 경로에 맞습니다. 여기서 발생한 실제 결함은 stats가 그 완료 행을 팀 참여에서 누락한 것입니다. [범위 선택 코드](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/agent/call-context.ts:44) · [기존 교차 체크아웃 시험](/Volumes/Data/AiStudio/workspace/pace.wt/P018/test/agent-calls.test.ts:321)

**원인 층은 시험 설계와 지표 구현입니다.** T-2는 도구 프롬프트 *전체* 보존을 요구하지만 S-2의 기대값은 첫 줄과 몇 개의 표식입니다. S-1·S-2의 기본 fixture에서는 호출 위치, 정의를 읽는 위치, 원장 위치가 모두 같아 잘못된 경로를 골라도 같은 값이 나옵니다. 반면 stats의 누락은 실제 구현 차이입니다. `agentCalls`는 조회 모드에 따라 두 원장을 병합하고 팀 지표는 한 원장을 직접 읽습니다. run·verify가 현재 잘못된 정의를 읽는다는 증거는 발견하지 못했습니다. [T02 계약](/Volumes/Data/AiStudio/workspace/pace.wt/P018/projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/tasks/T02_검토·검사_실행에_팀_정의와_effort_연결/TASK.md) · [시험 fixture](/Volumes/Data/AiStudio/workspace/pace.wt/P018/test/agent-team-call.test.ts:18) · [stats 원장 선택](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/project/metrics-report.ts:88) · [팀 지표 판독](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/project/team-metrics.ts:356)

### 1. A와 같은 부류의 단언

아래의 ‘놓치는 변형’은 해당 단언에서 구별할 수 없는 구체적인 예입니다. 이번 조사에서는 **본문 중복, `-c` 없는 effort와 중복 `-m`, 내용이 빈 `대안:`** 세 가지를 메모리에서 현행 단언식에 직접 넣어 모두 통과함을 확인했습니다. 나머지는 소스 대조 결과입니다. 전체 시험이나 변형 사본은 이번에 재실행하지 않았습니다. 2회차 tester가 임시 사본에서 실제 재현한 항목은 질문·판정 형식 삭제, 대체 프롬프트 잘림, run의 정의 루트 치환이며, main 완료 호출의 팀 참여 누락은 변형 없는 구현에서 재현했습니다. [2회차 원문](/Volumes/Data/AiStudio/workspace/pace.wt/P018/projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/tasks/T02_검토·검사_실행에_팀_정의와_effort_연결/evidence/tester-post/round2.md)

| 위치 | 놓치는 변형 | 보완할 관찰 |
|---|---|---|
| [S-1 run stdin 77–78행](/Volumes/Data/AiStudio/workspace/pace.wt/P018/test/agent-team-call.test.ts:77), [maker 108행](/Volumes/Data/AiStudio/workspace/pace.wt/P018/test/agent-team-call.test.ts:108) | `본문 + 본문 + 사용자 입력`이 앞뒤 검사를 만족합니다. maker는 본문만 보내고 사용자 입력 전체를 버려도 해당 단언을 만족합니다. | Codex의 모든 경우에 여러 줄 사용자 입력을 써서 `본문 + 정해진 빈 줄 + 입력 전체`와 정확히 비교합니다. Claude의 91–92행은 이미 시스템 파일과 stdin을 각각 전체 비교합니다. |
| [옵션 판독 69행](/Volumes/Data/AiStudio/workspace/pace.wt/P018/test/agent-team-call.test.ts:69), [S-1 79–82행](/Volumes/Data/AiStudio/workspace/pace.wt/P018/test/agent-team-call.test.ts:79), [S-2 134–159행](/Volumes/Data/AiStudio/workspace/pace.wt/P018/test/agent-team-call.test.ts:134) | `model_reasoning_effort="high"` 토큰만 남기고 바로 앞 `-c`를 지워도 통과합니다. `-m 기대값 -m 다른값`이나 상충하는 두 번째 sandbox도 첫 값 검사로 놓칩니다. | 캡처한 argv에서 옵션과 값을 쌍으로 읽고, model·effort·sandbox의 값과 출현 횟수를 검사합니다. Claude 임시 파일 경로처럼 매번 달라지는 값은 파일 내용으로 확인합니다. |
| [등급 fixture 14행](/Volumes/Data/AiStudio/workspace/pace.wt/P018/test/agent-team-call.test.ts:14), [명시 model 및 대체 시도 143–161행](/Volumes/Data/AiStudio/workspace/pace.wt/P018/test/agent-team-call.test.ts:143) | 두 제공자의 reviewer effort가 모두 `high`라서 Claude 시도에 Codex effort를 써도 같습니다. `--model` 분기에서만 본문이 빠지거나, 대체 시도의 argv는 맞지만 원장의 `effort.requested`가 틀려도 이 단언은 통과합니다. | 기본 `high` 사례를 유지하고 별도 fixture에서 두 제공자의 effort를 다르게 설정합니다. 시도별 **개수·순서·stdin·옵션·대응 원장 행**을 함께 비교합니다. `--model`과 대체가 겹친 경우에도 같은 검사를 씁니다. |
| [S-3 거부 166–174행](/Volumes/Data/AiStudio/workspace/pace.wt/P018/test/agent-team-call.test.ts:166) | 대안 명령을 지우고 `대안:`만 남겨도 통과합니다. 오류 코드 검색도 stdout과 stderr를 합치므로, 잘못된 코드와 진단 본문 속 `invalid_request`를 구별하지 못합니다. | 명령의 실제 오류 출력 형식에 맞춰 코드를 확인하고, 금지 조합마다 빠져야 할 옵션과 제시될 실행 대안을 확인합니다. 실행기 호출 수와 원장·예산 불변 검사는 유지합니다. |
| [S-3 무지정 회귀 197–211행](/Volumes/Data/AiStudio/workspace/pace.wt/P018/test/agent-team-call.test.ts:197) | plain verify가 첫 줄만 보내도 통과합니다. 무지정 경로에서만 `--ignore-user-config`가 빠지거나 sandbox가 달라져도 이 회귀 단언은 잡지 못합니다. 또한 plain과 member **양쪽에서 같은 부분이 잘리면 A의 상호 비교도 통과**합니다. | 무지정 호출 자체에 독립 기대값을 둡니다. 고정 입력으로 만든 도구 프롬프트 전체와 기존 CLI 옵션을 확인한 뒤, A에서 그 기준에 정의만 추가됐는지 비교합니다. |
| [S-4 원장 225–228행](/Volumes/Data/AiStudio/workspace/pace.wt/P018/test/agent-team-call.test.ts:225), [PM 보강 240–246행](/Volumes/Data/AiStudio/workspace/pace.wt/P018/test/agent-team-call.test.ts:240) | 실패·중단 행에 다른 구성원의 유효한 64자리 지문을 넣어도 ‘존재’ 검사를 만족합니다. 또 새 ID에 지문을 넣는 경우는 거부하지만, **이미 존재하는 무지문 ID**에 PM이 뒤늦게 지문을 넣는 변형은 현재 호출 순서로 검사하지 않습니다. | 행별 구성원 원문에서 계산한 해시를 비교합니다. 무지문 행을 먼저 저장한 뒤 같은 ID에 지문 추가를 시도해 거부와 원장 바이트 불변을 확인합니다. |
| [S-4 후보 262–263행](/Volumes/Data/AiStudio/workspace/pace.wt/P018/test/agent-team-call.test.ts:262), [손상 원장 269–272행](/Volumes/Data/AiStudio/workspace/pace.wt/P018/test/agent-team-call.test.ts:269) | 필수 역할 `pace-late`의 이름을 유지하면서 `status`나 `refs`를 바꿔도 통과합니다. 손상 시 tester만 후보로 복원하고 다른 역할 일부를 계속 참여로 세더라도 `some(tester)`는 참입니다. | 원장이 없는 동일 상태를 대조군으로 두고 일반 후보와 필수 비참여 분류의 **전체 항목**을 비교합니다. 손상 경고와 `agentCalls.state`는 별도로 확인합니다. |

`test/agent-calls.test.ts`의 **변경된 후보 단언**에는 1회차와 같은 덮어쓰기 문제가 남아 있지 않습니다. 233–234행은 이름을 보지만, 236행에서 reviewer 한 명을 제외한 나머지 **객체 전체**를 먼저 비교한 다음 238행에서 나머지 팀 지표까지 비교합니다. 다만 양쪽에서 똑같이 잘못된 설명을 만드는 변형은 이 차분 시험의 검출 대상에 들지 않습니다. 고정 설명이나 필수 역할 분류값의 정확성은 해당 값을 정하는 시험에서 기대값을 고정하는 편이 맞습니다. [변경된 단언](/Volumes/Data/AiStudio/workspace/pace.wt/P018/test/agent-calls.test.ts:232) · [M14 기록](/Volumes/Data/AiStudio/workspace/pace.wt/P018/projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/tasks/T02_검토·검사_실행에_팀_정의와_effort_연결/evidence/mutation.md)

### 2. B가 구분해야 하는 경로

**기대 루트를 fixture의 `cwd`에서 계산하면 구현의 실수를 시험도 반복합니다.** 아래 표의 각 행에 기대 체크아웃·원장 디렉터리·`task`를 직접 지정하고, 두 체크아웃에 같은 이름이지만 본문과 지문이 다른 구성원을 두는 방식이 적합합니다.

| 호출 조건 | 구현이 고르는 위치 | 현재 시험과 빠진 대조 |
|---|---|---|
| run, main에서 명시 `--call-scope P001 [--call-task T01]` | `namedCallTarget → statsRepo`가 소유 worktree를 선택합니다. 소유 worktree가 없으면 현재 저장소입니다. [구현](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/agent/call-context.ts:31) | S-1은 단일 체크아웃과 명시 T01만 사용합니다. 두 체크아웃에서 **본문·지문·원장 위치**, task 생략 시 `null`을 대조합니다. `--cwd`가 가리키는 프로젝트와 명시 scope가 다를 때도 명시 scope가 우선합니다. [S-1](/Volumes/Data/AiStudio/workspace/pace.wt/P018/test/agent-team-call.test.ts:68) |
| run, 프로젝트·태스크 하위 `--cwd`에서 자동 범위 | 경로로 P번호와 task를 정하고 다시 `namedCallTarget`을 거칩니다. main의 태스크 디렉터리에서 시작해도 소유 worktree에 기록합니다. [구현](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/agent/call-context.ts:50) | 기존 시험은 main 프로젝트 하위에서 worktree **행 수**를 보지만 `--call-agent`가 없습니다. main의 `tasks/T01_…`에서 호출해 worktree 본문·지문과 `task=T01`을 함께 봐야 합니다. [기존 시험](/Volumes/Data/AiStudio/workspace/pace.wt/P018/test/agent-calls.test.ts:327) |
| run, `project/P001` worktree 루트에서 자동 범위 | 프로젝트 디렉터리 밖이라도 브랜치에서 P번호를 얻습니다. 진행 태스크가 정확히 하나면 그 번호, 그 밖에는 `null`입니다. main 루트에서 무지정이면 이 추론이 성립하지 않습니다. [구현](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/agent/call-context.ts:57) | S-1의 명시 범위는 이 분기를 타지 않습니다. worktree 루트 성공과 main 루트 `--call-agent`의 실행 전 거부를 짝지으면 범위를 과도하게 추론하는 변형도 구분됩니다. [구성원 거부 조건](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/agent/call-context.ts:90) |
| run, 명시 `--call-scope BL…` 또는 백로그 하위 자동 범위 | 백로그가 있는 해당 체크아웃에 귀속하며 task는 `null`입니다. 명시 BL과 `--call-task` 조합은 거부합니다. [구현](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/agent/call-context.ts:37) | 기존 백로그 시험에는 PM 입력과 백로그 대상 verify가 있지만, 서로 다른 원본을 둔 **run 명시·자동** 대조는 없습니다. 프로젝트 소유 worktree로 백로그까지 보내는 변형을 구분해야 합니다. [기존 백로그 시험](/Volumes/Data/AiStudio/workspace/pace.wt/P018/test/agent-calls.test.ts:295) |
| verify, 호출 cwd와 대상 체크아웃이 다름 | `realTarget`의 디렉터리에서 저장소를 열고 **대상 체크아웃**에 귀속합니다. verify에는 `--call-scope` 옵션이 없습니다. 대상이 프로젝트·백로그 밖이면 호출 worktree의 범위를 상속하지 않습니다. [진입점](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/agent/verify-cli.ts:284) · [경로 선택](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/agent/call-context.ts:47) | **main → worktree 대상**, **worktree → main 대상** 양방향이 필요합니다. 프로젝트 일반 파일과 태스크 파일은 각각 `task=null`, `T01`을 확인합니다. 백로그 대상은 대상 쪽 BL 원장, 범위 밖 대상에 `--call-agent`를 붙이면 실행기·양쪽 호출 원장 불변이 음성 대조입니다. 기존 교차 시험의 verify는 main 대상이지만 구성원을 지정하지 않습니다. [기존 시험](/Volumes/Data/AiStudio/workspace/pace.wt/P018/test/agent-calls.test.ts:332) |

각 성공 사례에서는 **선택한 쪽 정의 본문과 같은 쪽에서 독립 계산한 지문, 해당 원장의 새 행 한 개, 반대쪽 원장 불변**을 함께 보기를 권합니다. 두 트리에 정의를 모두 두는 사례에 더해, 선택돼야 할 쪽에만 구성원이 없고 반대쪽에는 있는 사례 하나면 잘못된 체크아웃으로 재시도하는 동작까지 구분할 수 있습니다. 현재 구현은 선택한 `target.root`에서 한 번 읽어 본문과 지문을 함께 반환합니다. [정의 판독](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/agent/call-context.ts:90)

### 3. 수정안 평가와 검증 순서

| 수정안 | 추천 적용 방식 | 비용·위험·되돌리기 |
|---|---|---|
| **A — 확장 적용** | 같은 초기 검토 상태에서 plain과 member를 각각 실행합니다. 일반·명시 model·대체 각각에서 시도 수와 순서를 고정하고 모든 stdin을 비교합니다. plain 자체의 독립 기대값을 두고, run에도 같은 전체 입력 비교를 적용합니다. 구분자는 제품의 `withDefinition`을 시험에서 재사용하지 않고 계약한 빈 줄로 조립합니다. [조립 규칙](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/agent/call-context.ts:103) | 시험 변경 비용은 작습니다. 절대경로·임시 파일명·직전 검토 상태까지 무조건 고정하면 정상 호출도 실패하므로, 산출물명과 초기 원장 상태를 맞추고 변동 필드만 정규화합니다. 시험 변경만 독립적으로 되돌릴 수 있습니다. |
| **B — 귀속표로 적용** | 위 표에서 서로 다른 루트 선택 분기를 대표하는 사례를 고릅니다. run의 명시 프로젝트 범위와 verify의 물리적 대상에 **반대 기대값**이 나오는 쌍을 우선합니다. | 임시 Git worktree 생성으로 시험 시간이 늘어납니다. 모든 제공자와 모든 경로의 곱을 만들 필요는 없습니다. 경로표는 한 가짜 실행기로 검증하고, 제공자 전송 차이는 A에서 검증하면 됩니다. fixture와 시험을 독립적으로 되돌릴 수 있습니다. |
| **C — 병합된 행을 공유하도록 적용** | 호출 판독을 한 곳에서 수행하고 `없음 / 판독 불가 / ID별 병합된 행`을 두 소비자에 전달합니다. `agentCalls`는 전체 시도를 집계하고 팀 지표는 병합 **후**에 기간·`completed`·지문을 적용합니다. 같은 ID는 기존 `enrich`로 보강·충돌 검사합니다. `InputTrace`와 `InputSnapshotError` 전파도 보존합니다. [기존 병합·오류 정책](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/project/agent-calls.ts:263) | 세 안 중 제품 변경 비용이 가장 큽니다. 단순 ID 집합은 한쪽의 지문 보강을 잃고, 두 파일을 따로 순회하면 충돌 전에 읽은 행만 참여로 셀 수 있습니다. 변경을 판독 결과와 두 소비자에 한정하면 원장 형식·데이터 이행 없이 되돌릴 수 있습니다. |

**C의 결정적인 검증**은 같은 프로젝트에서 조회와 결산을 짝지어 실행하는 것입니다.

1. 팀을 채택한 소유 worktree를 만들고, main 대상 verify로 해당 기간 안에 지문 있는 reviewer 완료 행 하나를 만듭니다. `project stats`에서 `agentCalls.attempts=1`이고 reviewer가 미사용 후보에서 빠져야 합니다. 같은 상태에서 finish·METRICS는 기존 worktree 단독 범위로 결산하므로 **main에만 있는 행**이 결산의 참여 판정을 바꾸면 안 됩니다. stats만 `includeMainCalls: true`를 넘기는 현재 경계를 그대로 검증할 수 있습니다. [stats 진입점](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/cli.ts:826) · [결산 진입점](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/project/harness.ts:1588)
2. 같은 ID를 양쪽에 두고 한쪽에는 `completed`, 다른 쪽에는 호환되는 지문 보강값을 둡니다. 관찰값은 **시도 한 건·참여 한 명**입니다. 이어 같은 ID의 지문을 상충시키거나 한쪽 원장을 손상시키면 `agentCalls`는 `unreadable`, 팀은 경고를 남기고 **호출 원장에서 얻은 참여만** 제외해야 합니다. 기존 start·소통 참여는 유지돼야 합니다. [같은 ID 보강 규칙](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/project/agent-calls.ts:115)
3. 음성 대조는 지문 없는 완료, 지문 있는 실패·중단, 기간 **시작 전과 종료 후**, 팀 미채택에 호출 행만 있는 경우입니다. 현재 S-4는 종료 후만 만들고 시작은 `null`입니다. 경계 시각 자체는 포함하는 현행 규칙도 고정된 시각으로 구별할 수 있습니다. [기간 조건](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/project/team-metrics.ts:160) · [기존 S-4 기간](/Volumes/Data/AiStudio/workspace/pace.wt/P018/test/agent-team-call.test.ts:255)
4. 보강 후 임시 사본에서 **질문 한 줄 삭제, 중복 옵션, cwd로 정의 루트 치환, ID 첫 행만 채택**을 각각 단독 적용합니다. 원본은 통과하고 해당 변형에서 대응 시험이 실패하는지 확인합니다. 살아남은 변형이 있으면 먼저 가짜 실행기 입력, 시도별 원장, ID 병합 결과, 최종 분류 중 **처음으로 기대값과 갈리는 지점**을 찾습니다. 그 관찰을 추가한 뒤 T-7 전체 검사를 실행하는 순서입니다.

`HANDOFF: P018 워크트리 PM | A 확장·B 귀속표·C 공통 병합 결과와 검증 계획 | T02 계약, tester 1·2회차 원문, PM 변형 기록, 현재 소스·시험 대조`
