# T01 owner 결정 A-3 — 사전 범위 재검토 생략 (2026-11-29)

출처: Orca 허브 회신(허브 세션의 owner 응답을 전달). 원문(허브 회신 본문 그대로):

> owner 결정(A-3, 2026-11-29) 전달. 허브 질문 원문: "P018 T01: 계약 문서에 적은 3줄(오래된 Git은 빈칸)의 독립 검토를 어떻게 할까요? 검토 횟수가 소진돼 오디세우스 승인 기록이 있어야 진행돼요." 선택지: (1) "검토 1회를 더 연다 (추천)" (2) "검토 없이 진행한다". owner 선택 원문: "검토 없이 진행한다". 출처: 허브 세션의 owner 응답.
> [대상·범위] T01 TASK.md의 owner A-1 반영 최소 수정 3줄(T-1 끝 구절, T-2 사례 1항목, S-2 조건 1항목)에 한한 사전 범위 재검토 생략. 대상 해시는 보고한 aec9562f…(verify followup의 hash)이며, 입력 전에 현재 TASK 해시와 다시 대조한다. 그 3줄 밖의 TASK 변경에는 이 승인이 적용되지 않는다 — 다른 줄이 바뀌었으면 입력하지 말고 질문한다.
> [입력] 호출 정본(docs/AGENT-CALL.md 독립 검토 절)대로 review-note --request-waiver skip으로 열고 followup을 확인한 뒤, 이 원문을 근거 파일(evidence/)에 남겨 --decision --by user로 연결한다. PRE-REVIEW는 review-pre로 다시 만들고 현재 TASK와 맞는지 확인한다. 도구가 이 입력을 거부하면 임의 우회 없이 거부 원문을 허브에 보낸다.
> [이후] 전체 검사 → tester 11회차 판정 → 구현 후 reviewer R2(예산 2회 중 2회째) → TASK-CLOSE는 실제 결과와 한계(구형 Git 빈칸, replace 계약 밖, 사전 범위 재검토는 owner A-3으로 생략)로 다시 맞춘다 → check·done·커밋 뒤 보고. 같은 부류가 다시 나오면 수정하지 말고 반환한다.

입력 전 대조(워크트리 PM):
- 현재 TASK.md `reviewHash` = `aec9562fcc793d4408983636f146d4ca2665c5b2637a06c21816b8432260542e` — 승인 대상 해시와 같다.
- R4 pass 해시 `b26df1ed4f2a9b1800e1d2967a7b517553c22616332c59d354ab86d805ded0f1` 판본과의 차이는 45·46·56행(T-1, T-2, S-2) 세 줄뿐이다 — 승인 범위 안.
- A-1 근거: `evidence/owner-decision-old-git.md`.
