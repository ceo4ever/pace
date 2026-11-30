---
name: 메모리 slug 장치명 예약
description: Windows 장치 이름 slug(con·nul·aux·com1 등)가 메모리 파일로 만들어지고 git add가 실패한다 — 예약어로 막는다
type: issue
created: 2026-11-30
updated: 2026-11-30
---

BL261129_04 12행에서 분리(owner 승인 2026-11-30). 재현(Windows 11, main 99243a7): 임시 저장소에서 pace memory add --project --name con/nul/aux/com1이 모두 성공하고 git add -A가 'unable to index file backlogs/memory/aux.md'로 실패. 대상 src/memory/memory.ts:296-302 RESERVED_SLUGS. 같은 정규식이 src/intent/preview.ts:62, src/team/model.ts:19에 있다. 코드 작업은 어느 PC에서나.
