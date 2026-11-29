---
name: project new 번호 할당과 쓰기 경합
description: 동시 project new가 같은 번호를 받거나 같은 경로 문서를 덮어쓸 수 있다 — 번호 폴더 배타 생성으로 예약한다
type: issue
created: 2026-11-29
updated: 2026-11-29
---

근거: P018 T01 reviewer R2 F5·F6(tasks/T01_…/review-records/R2.json), 허브가 main에도 있는 기존 결함으로 분류. harness.ts newProject가 nextProjectNumber → brainCandidates → writeFileAtomic(rename) 순이고 번호를 예약하지 않는다. 같은 main에서 new 둘이 겹치면: 같은 날짜·이름은 뒤늦은 rename이 앞 문서(그 사이 사용자 편집 포함)를 덮어씀(데이터 손실), 이름이 다르면 같은 P### 두 폴더 — start는 앞 폴더 선택. 해결: 번호 폴더 mkdir 배타 생성 실패 시 다음 번호.
