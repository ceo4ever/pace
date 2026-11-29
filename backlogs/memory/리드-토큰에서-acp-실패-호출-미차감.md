---
name: 리드 토큰에서 ACP·실패 호출 미차감
description: 리드 몫에서 빼는 Claude 호출이 성공한 -p 세션 기록뿐이라 ACP·실패 호출 토큰이 리드에 남는다 — 지표 정확도만 영향
type: issue
created: 2026-11-30
updated: 2026-11-30
---

P020 교차 검토(Claude) minor. src/project/tokens.ts. 이전엔 아무것도 빼지 않았으므로 회귀 아님.
