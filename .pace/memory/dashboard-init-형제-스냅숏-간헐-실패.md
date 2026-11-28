---
name: dashboard-init-형제-스냅숏-간헐-실패
description: dashboard-init의 형제 저장소 불변 스냅숏이 전체 검사에서 간헐 실패하면 원문·단독·무변경 재실행을 대조해 원인을 찾는다
type: issue
created: 2026-11-24
updated: 2026-11-29
---

test/dashboard-init.test.ts:129 '상위 정션 아래 형제 저장소 불변' treeSnapshot 엄격 비교가 전체 검사 부하에서 간헐 실패, 이름 한정 단독은 통과. 관측 3회(2026-11-24): P005 worktree(비교 문자열 31자 차이, .git/hooks 뒤 — .git/index 등 git 갱신 파일 추정), P009 T02/T03 마감 증거, P009 T09 evidence/check-first.txt·dashboard-*.jsonl(파일 단독도 1회 실패). 생산 코드 무변경·원인 미확정. 재현 시 바뀐 파일·Git 메타데이터를 잘리지 않는 차이로 수집. BL261124_01 BR01 대상
