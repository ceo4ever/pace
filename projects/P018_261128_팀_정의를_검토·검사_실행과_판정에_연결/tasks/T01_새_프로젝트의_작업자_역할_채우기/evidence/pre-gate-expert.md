**권고는 (a)입니다. 현재 TASK를 그대로 두고, 허브가 P018 위임에 따라 사전 독립 검토 1회를 열어 정확한 8개 경로의 구현 허가를 요청하세요.** T01은 owner Q2의 단일 lead 채움 목적에 맞습니다. 마감을 막은 직접 원인은 R4가 계획을 통과시키면서도 이전 회차의 `probe + paths: []`를 그대로 반환한 데 있습니다.

### 원인과 재현

- **검토 응답에서 허가를 잘못 계승했습니다.** R4 원문은 “권한은 직전 기록의 `probe`와 빈 `paths`를 적용했습니다”라고 밝힙니다. R3 응답에도 같은 값이 있습니다. R3는 fail이어서 실제 허가가 생기지 않았고, R4 pass 때 그 값이 처음 유효한 허가가 됐습니다. 공동 재검토가 직전 결과를 공급하는 구조와 `probe` 출력 예시는 계승을 유도했을 가능성이 있습니다. R4 당시 목적 파일 전문은 확인하지 못해 PM이 `probe`를 지시했다고 단정할 수 없습니다. [R4 응답 원문](/Volumes/Data/AiStudio/workspace/pace.wt/P018/projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/tasks/T01_새_프로젝트의_작업자_역할_채우기/review-records/R4.json:6) · [재검토 입력 선택](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/agent/verify-cli.ts:370) · [출력 예시와 허가 지침](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/agent/structured-review.ts:135)
- **TASK에는 구현 위치가 있습니다.** 20행이 `harness.ts`의 `newProject`를 지정하고, 64~66행이 `worker-role.ts`의 함수 추가, `newProject` 변경, `test/project-role.test.ts` 시험을 명시합니다. 구현 파일을 몰라서 빈 허가가 필요했다는 설명은 원문과 맞지 않습니다. [TASK.md:20](/Volumes/Data/AiStudio/workspace/pace.wt/P018/projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/tasks/T01_새_프로젝트의_작업자_역할_채우기/TASK.md:20) · [TASK.md:64](/Volumes/Data/AiStudio/workspace/pace.wt/P018/projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/tasks/T01_새_프로젝트의_작업자_역할_채우기/TASK.md:64)
- **읽기 전용으로 8건을 재현했습니다.** 현재 TASK의 `reviewHash`는 R4의 `b26df1ed…`와 같고 HEAD도 허가 기준 `0b8bb3c…`와 같습니다. 인덱스·작업본·미추적 파일에 게이트의 경로 규칙을 대조하니 제보된 8건만 남았고 모두 단일 링크 일반 파일이었습니다. `review-pre`의 waiver는 최신 실패를 수용해도 마지막 pass의 허가 범위를 다시 검사합니다. 일반 `project check`는 원장을 쓰므로 이번 조사에서는 재실행하지 않았습니다. [waiver 처리](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/project/pre-review.ts:284) · [경로 판정](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/project/harness.ts:1303) · [check 기록](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/project/harness.ts:2232)

### 선택지와 비용

| 안 | 계약 영향·비용·재실패 시 대응 |
|---|---|
| **(a) 같은 TASK로 재개** | 계약 변경 없이 검토 1회. owner 재개는 도구상 새 전체 검토여서 `TASK.md:48`의 F3가 다시 blocking이 될 수 있습니다. BR01:26의 기존 빈칸 PROJECT 회귀 요구와 3줄 복원 결정을 목적 파일에 제시하세요. F3는 실제 기존 프로젝트에 대한 `breadth` 지적이므로 Q1으로 자동 면제할 근거가 없습니다. 재발하면 원문과 실제 계약 영향을 허브에 반환하고, 위임 밖의 기준 변경·추가 횟수는 owner가 결정합니다. |
| **(b) 경로 추가 또는 F3 수정 후 재개** | 검토 1회에 새 계약 해시와 변경 영향 확인이 추가됩니다. 경로는 목적 파일로 전달할 수 있습니다. 특히 F3 수정은 “다른 줄은 건드리지 않고 F1~F3은 TASK에 반영하지 않는다”는 owner 결정과 직접 충돌합니다. 원문 복원은 가능해도 사용한 검토 횟수는 돌아오지 않습니다. [복원 결정:6](/Volumes/Data/AiStudio/workspace/pace.wt/P018/projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/tasks/T01_새_프로젝트의_작업자_역할_채우기/evidence/owner-decision-revert-contract.md:6) |
| **(c) 더 작은 조치** | waiver 재생성이나 증거 이동만으로는 구현 3개가 계속 막힙니다. 새 pass에서 `implementation + []`를 받으면 기준 커밋 확인 뒤 경로 검사 전체를 건너뜁니다. 도구 지침은 구현 전체가 계약에 명시된 경우에 이를 허용하지만, 이번에는 부수 파일 5개의 근거를 개별 대조할 수 있어 명시적 8경로가 적합합니다. [허가 지침:165](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/agent/structured-review.ts:165) · [빈 배열 처리:1279](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/project/harness.ts:1279) |

### 재개 목적 파일과 검증 계획

목적 파일에는 **“검토자는 읽기 전용으로 현재 TASK 전체를 독립 판정한다. `permission`은 후속 작업본에 허용할 변경 범위다. Q2·BR01과 아래 각 파일의 용도를 대조하고, 합당하면 `implementation`과 정확한 저장소 상대 경로, 현재 TASK의 보호 행을 반환한다. 근거가 부족한 경로는 특정한다”**라고 적으세요. 구형 Git에 대한 owner 결정, R5 지적 미반영 결정, Q1의 적용 경계도 함께 제시하세요. 새 재개 근거에는 현재 해시와 **P018 사전 위임에 따른 허브 결정**을 연결하세요. R5 승인은 다른 해시의 1회에 사용됐습니다. [위임 범위와 기록 방법](/Volumes/Data/AiStudio/workspace/pace.wt/P018/projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/evidence/owner-delegation-p018.md:7)

| `paths`에 넣을 파일 | 근거 |
|---|---|
| `src/project/harness.ts`, `src/team/worker-role.ts`, `test/project-role.test.ts` | 새 문서 역할 칸 쓰기, 단일 lead 판독, 계약 시험 |
| `.pace/memory/project-new-번호-할당과-쓰기-경합.md`, `.pace/memory/INDEX.md` | 구현 후 발견한 기존 경합의 이슈와 생성 목차. 메모리에서 자동 제외되는 파일은 `status.md`입니다. |
| 프로젝트의 `evidence/owner-delegation-p018.md` | 위임 원본. 프로젝트 수준 `evidence/`는 태스크 증거 허용 규칙 밖입니다. |
| T01의 `REVIEW-FOLLOWUPS.jsonl`, `evidence/s5check.py` | 도구가 쓰는 원장은 `.jsonl`인데 게이트 예외는 `.json`입니다. `.py`도 태스크 증거 허용 확장자 밖이며 S-5 증거가 현재 위치를 참조합니다. 두 파일 모두 현 위치의 전체 경로를 넣으세요. [원장 파일명](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/agent/review-followup.ts:13) · [게이트 예외 목록](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/project/harness.ts:1283) |

**해소 관찰**은 새 독립 pass 원문·원장·`review-pre` 최종 시도의 해시, 모드, 8경로, 보호 행이 일치하고 `pace project check P018 T01`에서 범위 오류가 0건인 것입니다. 이어 `done` 성공과 T01 완료 상태를 확인하세요. **음성 대조**는 격리 사본에서 허용 목록 밖 일반 파일 하나를 추가했을 때 그 경로가 차단되는지 보는 것입니다. 새 판정과 `check → done` 결과는 미확인입니다. 새 pass에도 경로가 빠지면 해당 파일의 용도와 거부 원문을 허브에 돌려보내세요.

HANDOFF: 허브 PM | 현 TASK 유지·8경로 독립 재검토 1회 및 검증 계획 | R4 허가 계승 원문, owner 복원 결정, 현재 작업본 8건 재현
