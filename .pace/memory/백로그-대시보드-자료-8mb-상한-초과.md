---
name: 백로그 대시보드 자료 8MB 상한 초과
description: "backlogs/dashboard/data.js가 텍스트 상한 8MB에 닿아 파일 1,296개가 빠진다 — 제외 정책·분할을 검토한다"
type: issue
created: 2026-11-27
updated: 2026-11-29
---

2026-11-29 재생성(커밋 파일만): 상한 8MB에 닿아 제외 계속 발생(11-28 refresh 기준 1113개 7999994B, 제외 1323개). 새 백로그 문서·시안 HTML·evidence가 늘수록 다른 파일이 밀려남. 근거: pace backlog refresh 출력, BL261127_02 기획자 보고.
