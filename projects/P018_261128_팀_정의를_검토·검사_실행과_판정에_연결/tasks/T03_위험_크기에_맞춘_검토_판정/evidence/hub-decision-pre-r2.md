# T03 사전 R2 뒤 허브 결정 (owner 사전 위임에 따른 허브 결정 — owner가 이 건을 직접 답한 것이 아님)

- 위임 원문: P018 프로젝트 폴더의 owner-delegation-p018.md. 표기 "(main 판단)".
- 상황: 사전 R2 fail, 예산 소진(pre rounds 2/2). R2 F1(사전 관측 지시가 검출력을 계속 물음 — R1 F1과 같은 부류), F6(T-1 문장이 첫 검토 분기에만 있음), F7 note(PROJECT P-4 문구).
- 결정 1(msg_ab0bade1b804): 추천 (1)+(5) — T-1을 첫·재검토 모두로, 검출력을 묻던 다섯 곳(사전 checks `detection`, `verify.ts:107`, `structured-review.ts:78`, `:148`, `.pace/team/agents/pace-reviewer.md:18`)을 위치와 함께 모두 바꾼다. pace-reviewer 정의 본문 수정(팀 원본·sync)은 `--call-agent` 사전 검토가 필수 기능의 실제 경로라 T03 범위에 넣는다. P-4 정정. 공동 시도 전 허브가 문제 해결자 1회.
- 결정 2(허브 전달, 문제 해결자 반환 `pre-r2-expert.md` 뒤): 반환 추천 1~4를 그대로 채택 — 표시용 목록에서만 `detection` 제외(판독 보존), tester 인계 문장은 첫 검토·기준 유무 분기 밖, impact 한 줄은 세 단계 모두 Q1 문구, 구현 후 역할·12항목·tester 지시 보존, T-1 단언은 도구 조립 지시문과 역할 접두부로 한정하고 음성 대조(직전 원문 보존·사후/tester 보존·옛 기록 재계산), 고정 문구 시험 478행 교체.
- 진행: TASK 수정 → `review-note --joint` → 공동 검토 1회. fail이면 수정하지 않고 부류·추천과 함께 허브에 보낸다.

## 공동 시도 R3 뒤 (msg_95c17dac60d9)

- R3 fail: 남은 지적 F8 하나 — 구현 후 reviewer 생략 판단(팀 sync가 영속 파일을 갱신해 상태(B) 예).
- 결정: 선택지 1 — TASK의 구현 후 reviewer 줄을 "필요 — 상태(B) 예: 팀 원본 수정과 pace team sync가 호스트 생성물을 갱신한다"로, 주석의 상태(B) 답을 고치고 공동 시도 2회차로 확인한다. permission 있는 pass가 필요하므로 waiver 경로는 쓰지 않는다. 다른 줄은 건드리지 않는다. 전문가 호출은 하지 않는다(사실 답 한 줄 갱신, 원인 분명 — 허브 판단, 비용).
