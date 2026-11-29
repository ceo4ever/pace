# T03 변형 검출 (PM 재현)

임시 사본(`src`·`test`·`.pace`·`projects` 등 복사)에서 한 줄씩 바꿔 `node --test test/agent-structured-review.test.ts test/agent-verify.test.ts`를 돌렸다(스크래치패드 `mut-t03.py`). 2026-11-29 13:5x KST.

| # | 변형 | 결과 |
|---|---|---|
| M1 | 사전 프롬프트에 `detection`을 다시 묻는다(`unasked` 비움) | 검출 — S-1, P017 S-6(바이트 대조) |
| M2 | tester 인계 문장을 기준이 있을 때만 넣는다 | 검출 — S-1(기준 없는 사전 프롬프트) |
| M3 | 사전 관측 지시를 옛 문장("시험이 그 조건의 실패를 잡는지")으로 | 검출 — S-1, T04 관측 시험 |
| M4 | 판독에서 `detection`을 질문 밖(note)으로 | 검출 — S-3(옛 기록 재계산 판정) |
| M5 | impact minor 문장 삭제 | 검출 — S-2, P017 S-6 |
| M6 | 첫 사전 검토 지시를 옛 문장(검출력)으로 | 검출 — S-1, agent-verify 사전 지시 시험 |
| M7 | reviewer 정의 본문을 옛 문장으로 | 검출 — S-1(역할 접두부) |
