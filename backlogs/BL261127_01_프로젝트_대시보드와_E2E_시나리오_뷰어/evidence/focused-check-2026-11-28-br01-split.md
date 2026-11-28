# 한정 독립 확인: BR01 분할(D27·BR08)

- 일시: 2026-11-28
- 검토자: pace-reviewer 새 맥락(Anthropic, 읽기 전용). 작성자 pace-backlog-planner·허브와 다름. cross: false — 바뀐 곳만의 한정 확인.
- 대상: owner A-1 결정(owner-decision-2026-11-28-br01-split.md)에 따른 BACKLOG D27·D21·D10·D24 주석·진행 현황·목표 순서·분량 표, BR01·BR05·BR06·BR07 정합, 새 BR08, 함께 들어간 D22 토큰 예외(owner-decision-2026-11-28-token-recount.md).
- 대조: P017 T01 split-map.md, R4.json, 공동 시도 2 진단.

## 1차: fail (blocking 1)
- 분할 자체(owner 범위, D21~D23 의미 불변, R4 F1~F7 귀속, 선행·순서, BR08→T08)는 pass.
- B1 토큰 집계 시각을 화면에 보이는 BR 없음(owner 선택지에 '몇 시 기준을 같이 표시'). S1~S10(출력·경고 충돌, plan.json 귀속, 수동끼리 게시 순서, 첫 생성 토큰, BR01 완료 기준 누락 3, R4 귀속, 원본 표 정본 위치, 귀속 이중 기재, 토큰 원문 파일, BR02·BR08 겹침 문장).
- 조치(허브 판단): 화면 표시는 owner 선택지 범위 → BR02 범위·완료 기준. 토큰 원문 evidence 작성. S1~S10 기획자 반영.

## 2차: pass (blocking 0)
- 허브 판단 두 가지(토큰 표시 범위, D21 정본 위치 문장 A-1 아님)에 검토자 동의.
- 새 should_fix 3 → 허브 반영: D26에 토큰 집계 시각 예외 참조, BR01 계약에 토큰 '없음' 값과 계약 예시, BR02 표시 범위를 토큰 값을 보이는 모든 자리와 '없음' 표시로.
- note: BR08 동시 실행 시험에 '오래 전 수집한 수동이 나중에 게시' 경우는 T08 설계에서 시험에 넣는다.
