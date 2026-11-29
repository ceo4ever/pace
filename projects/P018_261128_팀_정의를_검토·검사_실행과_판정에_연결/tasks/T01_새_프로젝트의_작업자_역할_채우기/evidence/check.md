# T01 전체 검사 기록 (PM 실행)

| 회차 | 시각(KST) | 명령 | 결과 |
|---|---|---|---|
| 1 | 2026-11-28 23:26:15–23:34:33 | `PACE_SKIP_BROWSER_E2E=1 npm run check` | 종료 1 — tests 1562 · pass 1543 · fail 1 · skipped 18. 실패: `test/telegram-flow.test.ts` S-10b "generated asynchronous activity after the test ended … Error: aborted"(T01 변경과 무관한 Telegram daemon 경로). 같은 파일 단독 2회 40/40 통과 — 부하 시 불안정 |
| 2 | 2026-11-28 23:39:04–23:48:56 | 같은 명령 | **종료 0** — tests 1561 · pass 1543 · fail 0 · skipped 18(브라우저 E2E 끔) |

tester 1회차 샌드박스는 루프백 바인딩 EPERM으로 전체 검사를 끝내지 못했다(변경 전 HEAD 사본에서도 같은 실패 재현 — tester 보고). 시험 보강 뒤 재실행:

| 회차 | 시각(KST) | 명령 | 결과 |
|---|---|---|---|
| 3 | 2026-11-29 00:03:53–00:11:37 | 같은 명령(시험 보강 뒤) | **종료 0** — tests 1563 · pass 1545 · fail 0 · skipped 18 |
| 4 | 2026-11-29 00:19:07–00:28:29 | 같은 명령(tester 2회차 결함 수정 뒤) | 종료 1 — tests 1564 · pass 1545 · fail 1 · skipped 18. 실패: `test/daemon-process.test.ts` "daemon status·logs" — "이미 실행 중인 daemon이 있다(인스턴스 포트 …)" 준비 전 종료(T01과 무관한 daemon 경로). 같은 파일 단독 2회 8/8 통과 |
| 5 | 2026-11-29 00:29:23–00:37:59 | 같은 명령 | **종료 0** — tests 1564 · pass 1546 · fail 0 · skipped 18 |
| 6 | 2026-11-29 03:11:05–03:18:47 | 같은 명령(tester 3회차 반영 뒤) | **종료 0** — tests 1565 · pass 1547 · fail 0 · skipped 18 |
| 7 | 2026-11-29 03:29:01–03:38 | 같은 명령(tester 4회차 부류 단위 수정 뒤) | **종료 0** — tests 1567 · pass 1549 · fail 0 · skipped 18 |
| 8 | 2026-11-29 03:52:21–04:00:01 | 같은 명령(문제 해결자 해결안 ① 적용 뒤) | **종료 0** — tests 1572 · pass 1554 · fail 0 · skipped 18 |
| 9 | 2026-11-29 04:17:59–04:25:38 | 같은 명령(tester 6회차 반영 뒤) | **종료 0** — tests 1576 · pass 1558 · fail 0 · skipped 18 |
| 10 | 2026-11-29 04:47:06–04:54:43 | 같은 명령(최소 구현 후보) | 종료 1 — tests 1575 · pass 1556 · fail 1 · skipped 18. 실패: `test/changed-test.test.ts` "shell execution state distinguishes real timeout/overflow …"(T01 무관, 시간 민감). 같은 파일 단독 2회 25/25 통과 |
| 11 | 2026-11-29 04:55:45–05:03:23 | 같은 명령(최소 구현 후보) | **종료 0** — tests 1575 · pass 1557 · fail 0 · skipped 18 |
| 12 | 2026-11-29 07:14:13–07:22:39 | 같은 명령(지연 가져오기 차단 — 허브 채택안 적용 뒤) | **종료 0** — tests 1583 · pass 1565 · fail 0 · skipped 18 |
| 13 | 2026-11-29 07:39:04–07:47:11 | 같은 명령(구현 후 reviewer R1 반영 뒤) | **종료 0** — tests 1586 · pass 1568 · fail 0 · skipped 18 |
| 14 | 2026-11-29 08:16:06–08:24:59 | 같은 명령(허브·owner 결정 적용 뒤 — replace 되돌림, 미지원 Git 빈칸) | **종료 0** — tests 1584 · pass 1566 · fail 0 · skipped 18 |
| 15 | 2026-11-29 08:29:58–08:37:55 | 같은 명령(tester 11회차 허브 결정 적용 뒤 — 목록 버퍼 8MiB, 채움 시험 지원 Git 한정) | **종료 0** — tests 1585 · pass 1567 · fail 0 · skipped 18 |
| 16 | 2026-11-29 08:48:50–08:56:40 | 같은 명령(R2 허브 결정 적용 뒤 — 역할 탐색을 번호 할당 앞으로) | **종료 0** — tests 1586 · pass 1568 · fail 0 · skipped 18 |
