# T01 허브 결정 — 계약 문장 정리 + 사전 검토 마지막 1회 (2026-11-29)

**owner 사전 위임(P018)에 따른 허브 결정 — owner가 이 건을 직접 답한 것이 아님.** 위임 원문: P018 프로젝트 폴더 evidence/owner-delegation-p018.md. owner 확인 원문(허브 세션, 2026-11-29): "제우스 이런 상황은 제우스가 진행이 가능한데". 앞선 "R5 지적 미반영·3줄 되돌림" 결정(evidence/owner-decision-revert-contract.md)은 이 결정으로 대체한다.

- 대상: 수정본 TASK.md reviewHash `18901c119024197228bb095f55f3414deea8ecc662edc77c5f07043eaab8f0ae`(R4 판본 `b26df1ed…`에서 45·46·48·55~59·64행 부분 교체).
- 원인 층(전문가, evidence/pre-r6-expert.md): 계약 설계 — 46·56행이 미지원 Git에서 읽고 버린 경우와 읽지 않은 경우를 구별하지 못하고, 48행이 new를 거치지 않는 기존 PROJECT를 수용 기준에 둔다.
- 적용: 전문가 "TASK.md 정확한 교체안" 9개 행 그대로. T-4 첫 문장은 BR01:26 필수 회귀로 S-4에 남는 위치 이동이며 기준의 실질 변경이 아니다. S-5(59행)는 기존 real-launch 증거에 옵션 확인 명령의 종료 코드를 소급해 적지 않는다(없으면 한계).
- PM 적용 전 대조: 각 문장이 현재 구현·시험과 일치함을 확인했다(newReadOptions가 HEAD^{commit}보다 먼저, 미지원 모사 래퍼가 거부 전 인자 기록·roleReads/fetches 0 단언, 기존 빈칸 회귀에 지원 Git 조건 없음, S-1·S-3·cursor에 fillsOnly).
- 재개: 위임의 추가 검토 2회 중 2회째(마지막). fail이거나 경로가 빠진 pass면 수정 없이 허브로 반환.
- 영수증: evidence/pre-r6-receipt.json.
