# T03 사전 R2 뒤 문제 해결자 반환

- 호출: 허브 PM이 main에서 `pace agent run --agent codex --mode p --call-agent pace-troubleshooter --call-scope P018 --call-task T03`(읽기 전용) · 모델 gpt-6.2-astra(reported) · effort medium · 출력 토큰 65158 · 75792 ms · 프로세스 정리 verified
- 기회: T03 사전 R2 fail(예산 소진)·같은 부류(검출력 질문 잔존) 2회 재발 — 공동 시도 전 1회(허브 결정 msg_ab0bade1b804). 세션 원문 ID는 남기지 않는다.
- 허브 결정: 반환의 추천을 그대로 채택(허브 전달 2026-11-29).

## 반환 원문

**결론 — PM이 찾은 다섯 곳과 `reviewer.md:21` 외에, 사전 reviewer에게 검출력 확인을 요구하는 독립 원문은 찾지 못했습니다.** 다만 reviewer 역할 원문 한 줄이 두 호스트의 설명과 본문에 각각 복제됩니다. R1 F1·R2 F1의 원인은 질문 목록과 기준별 관측 지시가 따로 조립되는 설계이고, R2 F6의 원인은 첫 검토 지시가 재검토 분기에 도달하지 않는 것입니다. 검출력 확인을 구현 뒤 tester에게 맡기는 목표는 `BACKLOG.md:108`의 owner Q1 및 `BR03:16–25`와 일치합니다.

**전달 경로와 재현**

| 위치 | 실제 전달 조건 |
|---|---|
| `src/agent/structured-review.ts:43` | `pre`의 `detection` 하위 질문. 기준 유무와 무관하게 `:126,138`에서 삽입됩니다. |
| `src/agent/verify.ts:107` | `kind=task` 첫 검토에만 들어갑니다. 예산 밖 `--kind task`도 해당합니다. 재검토는 `:96`에서 갈라집니다. |
| `src/agent/structured-review.ts:78,148` | `:146–158`에서 기준 배열이 있으면 빈 배열이어도 삽입됩니다. `:78`은 사전 관측 지시, `:148`은 백로그·사전·사후 공통 impact 지시입니다. |
| `.pace/team/agents/pace-reviewer.md:18` | `--call-agent pace-reviewer`가 있으면 첫 검토·재검토 모두 실행기 프롬프트 앞에 붙습니다. `src/agent/call-context.ts:95,104`, `src/agent/verify.ts:154,163`. |
| 호스트 생성물 | 같은 역할 문장이 `.claude/agents/pace-reviewer.md:7,24`와 `.codex/agents/pace-reviewer.toml:6,9`의 설명·본문에 있습니다. 원본 수정 후 `pace team sync`로 재생성할 대상입니다. `src/team/sync.ts:15–25`. |
| 스킬 문서 | 역할 원본 `:20`이 가리키는 `skills/pace-project-dev/references/reviewer.md:21`은 사전 reviewer에게 직접 요구하며, R2 원문에도 해당 문서 열람이 기록됐습니다. 여기서 참조하는 `task-steps.md:5`는 설계 작성자 지시, `goal-review.md:33`은 tester 지시입니다. 이 문서들의 본문을 `verify`가 자동 삽입하지는 않습니다. |

- 관리 대상 루트 `TASK.md`는 `--kind goal`로 요청해도 `pre/task`가 됩니다. 예산 밖 일반 `goal`은 별도 목표 대조입니다. 중립 입력으로 **실제 `buildVerifyPrompt`를 실행**한 결과, 역할 본문을 붙이기 전 기준 있는 `pre/task`의 검출력 요구는 첫 검토 **4건**, 재검토 **3건**이었습니다. 예산 밖 `task`는 **1/0건**, 일반 `goal`은 **0/0건**이었습니다. `src/agent/review-budget.ts:67–68`, `src/agent/verify-cli.ts:296–302`.
- 공동 검토는 직전 기준점을 고르고, 한정 확인·상위 해결안 재검증은 `focus`를 더해 같은 조립기를 씁니다. 이 분기에 추가 검출력 요구는 없습니다. 상위 근본 검토 자체는 허브의 별도 자문입니다. `review-hand`는 일반 첫 검토·재검토에서 같은 조립 결과를 역할 접두부 없이 고정하고, 공동·복구 경로는 `verify`로 보냅니다. `src/agent/verify-cli.ts:368–389,401–404`, `src/agent/review-hand.ts:185–205`, `reviewer.md:66`.

**추천과 검증 계획**

1. 사전 **표시용** 목록에서만 `detection`을 제외하고 판독 목록은 보존하십시오. 사전 관측 지시와 역할 원문의 사전·사후 책임을 명시하고, 모든 사전 호출에 필요한 문장은 첫 검토·기준 유무 분기 밖에 두십시오. 첫 분기만 바꾸는 안은 수정량은 작지만 재검토 3건이 남습니다. 추천안은 프롬프트·문서·호스트 재생성 범위라 저장 기록 이관 없이 같은 변경 단위로 되돌릴 수 있습니다. `src/agent/structured-review.ts:125,181`.
2. **사후 보존의 예외는 공통 impact 한 줄**입니다. BR03대로 `:148`의 “검출력 없는 필수 시험”은 세 단계 모두에서 빼고, 회귀 문구와 Q1의 “안전 쪽 과잉 거부(정상 입력을 막는 쪽)와 실제 사용 경로에서 닿지 않는 입력에만 기대는 지적은 minor다”를 확인하십시오. 사후 reviewer의 역할 문구와 12항목, tester의 실행 검출력 지시는 보존합니다. `structured-review.ts:59–65,150–154`, `tester.md:21`, `testing.md:31`.
3. **T-1의 최소 단언은 중립 자료를 넣은 최종 입력에 같은 검사 하나를 적용하는 것입니다.** 첫·재검토·공동·한정·상위 재검증의 실행기 입력과 일반 `review-hand` 고정문에서 검출력을 **요구하는** 네 원문 및 역할 원문의 무조건 요구가 0건인지 봅니다. 구조화 `pre`는 하위 ID가 정확히 네 개이고, “항상”으로 정한 인계 문장은 해당 경로마다 있는지도 확인합니다. `test/agent-structured-review.test.ts:478`은 현재 반대 문구를 요구하므로 교체 대상입니다.
4. 현재 `TASK.md:48`의 “입력 전체에서 … 두 고정 문장뿐”은 인용 자료까지 세면 성립하지 않습니다. 목적·직전 R1/R2·diff·산출물은 원문 그대로 붙고, `review-hand`에는 역할 접두부가 없습니다. **음성 대조**로 직전 원문에 `detection`을 넣어 그대로 보존되는지, 사후 역할·tester에는 검출력 지시가 남는지, 옛 `detection` 단독 fail이 그대로 재계산되는지 확인하십시오. 실패하면 같은 입력의 조립 결과·역할 접두부·호스트 생성물을 차례로 대조하면 잔존 위치를 특정할 수 있습니다. `src/agent/verify.ts:122–126,140–144,163`.

**미확인** — 이번 실행은 현재 코드의 조립 함수까지입니다. 실제 호스트의 추가 주입, 수정 뒤 실행기 호출·`review-hand` 고정 결과·전체 시험은 검증하지 않았습니다. 파일 변경은 없습니다.

HANDOFF: 허브 PM | 해결안·검증 계획 | owner Q1·BR03, R1 F1·R2 F1/F6, 현재 조립 함수 실행 결과
