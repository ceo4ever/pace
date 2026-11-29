# 전체 검사 기록 (T-7)

| 회차 | 시작–끝(KST) | 명령 | 종료 | tests · pass · fail · skipped | 대상 |
|---|---|---|---|---|---|
| 1 | 2026-11-29 11:34:58–11:43:06 | `PACE_SKIP_BROWSER_E2E=1 npm run check` | 0 | 1590 · 1572 · 0 · 18 | 구현·시험·문서 정렬 뒤 작업본 |
| 2 | 2026-11-29 11:57:37–12:06:41 | `PACE_SKIP_BROWSER_E2E=1 npm run check` | 0 | 1590 · 1572 · 0 · 18 | tester 1회차 반영(손상 원장 경고 처리·시험 보강) 뒤 작업본 |
| 3 | 2026-11-29 12:33:01–12:40:57 | `PACE_SKIP_BROWSER_E2E=1 npm run check` | 1 | 1592 · 1573 · 1 · 18 | 허브 결정 (A)(B)(C) 반영 뒤 작업본 — 실패 1: `test/dashboard-init.test.ts:129` "상위 정션 아래 모호한 cwd도 형제 저장소를 바꾸지 않는다"(형제 저장소 `.git` 스냅숏 차이, `hooks/post-update.sample`). T02 변경(src 7파일)은 대시보드 코드를 건드리지 않고, 같은 파일 단독 재실행 3회 모두 33 pass · 0 fail → 전체 실행 중 경합성 일시 실패로 보고 4회차로 다시 확인 |
| 4 | 2026-11-29 12:43:10–12:51:38 | `PACE_SKIP_BROWSER_E2E=1 npm run check` | 0 | 1592 · 1574 · 0 · 18 | 3회차와 같은 작업본(코드 변경 없음) — 3회차의 dashboard-init 실패가 재현되지 않음 |
| 5 | 2026-11-29 13:2x–13:3x (508 s) | `pace test changed`(미분류 변경 → 선언된 전체 검사로 전환) | 0 | fail 0 · skipped 18 — 판정 "전체 검사 통과"(tests·pass 수는 출력 꼬리만 받아 미기록) | tester 3회차 뒤 허브 결정(msg_891c4081d0e1)의 S-2 보강 시험 1건 추가 작업본 — 구현 후 검토 요청 직전 전체 검사 1회(지시 msg_8cdb697ef10a 3항) |
