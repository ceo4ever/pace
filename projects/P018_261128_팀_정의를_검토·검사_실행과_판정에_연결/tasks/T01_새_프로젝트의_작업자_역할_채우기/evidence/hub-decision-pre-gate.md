# T01 허브 결정 — 마감 게이트 사전 검토 1회 재개 (2026-11-29)

**owner 사전 위임(P018)에 따른 허브 결정 — owner가 이 건을 직접 답한 것이 아님.** 위임 원문: P018 프로젝트 폴더 evidence/owner-delegation-p018.md("검토 횟수 소진으로 생기는 절차 결정(검토 1회 더 열기 …)", "기존 구독 안 추가 검토·전문가 호출(태스크당 추가 2회까지)").

- 대상: TASK.md 현재 reviewHash `b26df1ed4f2a9b1800e1d2967a7b517553c22616332c59d354ab86d805ded0f1`(R4 pass 판본, 3줄 복원 뒤).
- 결정 요지(허브 회신 본문): 전문가(pace-troubleshooter, Codex gpt-6.2-astra·medium, 읽기 전용) 권고 (a)를 채택한다. 현재 TASK(R4 판본 해시 b26df1ed…)를 그대로 두고 사전 독립 검토 1회를 재개해 구현 허가를 받는다. 위임의 "태스크당 추가 검토 2회까지" 중 1회째다. 원인: R4가 pass를 주면서 R3(fail)의 probe+빈 paths를 그대로 계승했다. TASK 20·64~66행은 구현 위치를 이미 명시한다. R5 승인은 다른 해시의 1회로 이미 쓰였다.
- 전문가 반환: evidence/pre-gate-expert.md · 영수증 evidence/pre-gate-receipt.json.
