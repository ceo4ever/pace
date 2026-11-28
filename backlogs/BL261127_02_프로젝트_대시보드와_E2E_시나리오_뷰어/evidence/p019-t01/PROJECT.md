# P019 프로젝트 대시보드와 E2E 시나리오 뷰어

- 상태: 진행
- 규모: L(태스크 8개)
- 출처: [BL261127_02_프로젝트_대시보드와_E2E_시나리오_뷰어](../../backlogs/BL261127_02_프로젝트_대시보드와_E2E_시나리오_뷰어/BACKLOG.md)
- 브랜치: `project/P019` · worktree: `../pace.wt/P019/`
- 작업자: claude
- 작업자 역할: pace-project-lead
- 팀 측정: v1
- 시작: 2026-11-28

## 목적

owner가 여러 프로젝트를 동시에 돌릴 때 각 프로젝트의 진행·막힘·검증 상태를 한눈에 보고, 자비스(허브)가 owner 의도와 실제 기록을 대조해 근거 있는 다음 행동을 먼저 제안하게 한다([백로그 목표](../../backlogs/BL261127_02_프로젝트_대시보드와_E2E_시나리오_뷰어/BACKLOG.md#목표)). 한 저장소의 P###마다 프로젝트 대시보드(SC01)를 만들고, E2E 시나리오를 PACE 공통 형식과 기록 명령으로 남겨 스텝 뷰어(SC02)로 보며 대시보드와 잇는다.

## 재료

- 백로그: [BACKLOG.md](../../backlogs/BL261127_02_프로젝트_대시보드와_E2E_시나리오_뷰어/BACKLOG.md) — 확정된 결정 D1~D27, 가정 A1~A4, 범위 밖·후속. 브리프 BR01~BR08이 같은 번호 태스크의 계약이다.
- 독립 검토: 백로그 R1~R6(R6 pass, `review-records/`), D25·D26 한정 독립 확인 pass(`evidence/focused-check-2026-11-28-d25-d26.md`).
- 화면: SC01·SC02 — 의미 정본 [docs/plan.json](../../backlogs/BL261127_02_프로젝트_대시보드와_E2E_시나리오_뷰어/docs/plan.json)(설계 미결 Q-1~Q-3), 구성 정본 [Canvas v8](../../backlogs/BL261127_02_프로젝트_대시보드와_E2E_시나리오_뷰어/docs/canvas/dashboard-e2e-v8.canvas.json), 모양 기준 D26(basic-kit 토큰 밝은 모드 → `src/dashboard/backlog/style.css` CSS 변수, 새 화면 규칙만).
- 코드 위치: 백로그 대시보드 `src/dashboard/backlog/`, 자료 생성 `src/project/dashboard.ts`·`dashboard-layout.ts`, 재생성 연결 `src/cli.ts:723`·`:1241`, `src/project/harness.ts:2211`·`:2216`·`:2225`, 사건 기록 `src/project/event-log.ts`, 부트 `src/boot.ts`.
- 브레인:
  - `.pace/brain/pages/concept/백로그-대시보드-자동-갱신과-git-경계.md` — 대시보드 생성과 Git 자료 갱신 경계(BR01·D13)
  - `.pace/brain/pages/synthesis/프로젝트-지표-해석과-세션-기록-함정.md` — 사건 우선 시간·토큰 의미(BR02 로그 분석)
  - `.pace/brain/pages/flow/작업-하네스-흐름.md` — 기록 함수·커밋 훅(BR01 재생성 연결, BR07)
  - `.pace/brain/pages/concept/playbook-주행-복구-함정.md` — Orca 캡처·가림·동기 호출 함정(BR04)

## 기준

| # | 합격 기준 | 확인 방법 |
|---|---|---|
| P-1 | BR01~BR08 각 브리프의 `## 완료 기준`이 같은 번호 태스크에서 충족된다 | 태스크별 TASK-CLOSE 기준 대조, `pace project check P019 T0n` |
| P-2 | 한 저장소의 P### 프로젝트마다 SC01에서 현황 KPI·칸반·간트·로그 분석·자비스 제안을 진행 중에도 보고, 화면 값이 원본 기록(log.jsonl·calls·METRICS·scenarios.json)과 맞는다 | BR06 통합 관찰 생성 규칙(D23)의 셀별 기대값 대조 증거 |
| P-3 | E2E 시나리오를 `pace e2e record`·`capture`로 기록하면 SC02에서 스텝별 캡처·마커·검증 항목을 보고 SC01 E2E 타일과 같은 집계로 연결된다 | BR05 완료 기준 증거, 실측 캡처 |
| P-4 | 자비스 제안이 대시보드와 세션 시작(boot) 양쪽에 같은 규칙·근거로 나오고 boot는 어떤 오류에도 종료 코드 0이다 | BR06 단위·boot 회귀 시험 |
| P-5 | 새 화면은 D26대로 키트 토큰 CSS 변수를 쓰고 기존 백로그 대시보드는 회귀하지 않는다 | 변수 사용 검색, Canvas 렌더·구현 캡처 비교, 기존 화면 변경 전후 캡처 비교(BR02·BR05) |
| P-6 | 전체 검사·보안 검사·독립 검토를 통과한다 | `pace project finish P019` |

## 설계

브리프가 태스크 계약이다. 각 태스크는 BR의 범위·설계에서 정할 것·완료 기준을 TASK.md로 옮기고 구현 전 검토를 받는다. 결정 정의는 BACKLOG의 D 한 곳을 정본으로 두고 TASK.md에 되풀이하지 않는다(D21~D26 구조 원칙).

**태스크 순서(D24·D27)**: T01 → **T08** → T03 → T02 → T04 → **T07** → T05 → T06. 번호 순서와 다르므로 각 태스크는 계획 행 이름으로 연다(예: `pace project task P019 "기록 뒤 자동 갱신"`). T08(BR08)은 설계 우선이고 T01 완료 뒤 연다 — 입력은 T01 `evidence/troubleshooter-2026-11-28-joint2/`·`evidence/split-map.md`(R4 귀속). T01·T08·T03은 `src/cli.ts`를 건드릴 수 있어 같은 worktree에서 직렬로 둔다.

**보안 영향**: 민감 경로를 건드린다 — `src/project/harness.ts`(T08 기록 뒤 재생성 표시, T07 지침), `src/boot.ts`(T06), 셸 실행·화면 캡처(T04, `docs/SECURITY.md` 행 추가 제안). T03 새 CLI의 민감 경로 여부는 설계에서 확정한다. 각 태스크 설계에 보안 영향을 적고 finish 보안 검사를 받는다.

**공용 자산 주의**: `src/dashboard/backlog/style.css`는 모든 설치 저장소 백로그 대시보드가 불러온다(`src/project/dashboard-layout.ts:54`~`:62`). 새 화면 규칙만 토큰 변수를 쓰고 기존 규칙은 바꾸지 않는다(D26). 어두운 모드는 범위 밖(idea `대시보드-어두운-모드`).

**실행 규칙**: 파일 수정은 Write/Edit, 셸 heredoc·복합 명령 금지. Orca 안 전체 검사는 `PACE_SKIP_BROWSER_E2E=1`(브라우저 동작을 바꾼 태스크만 켠다). fin-link 저장소는 읽기 전용. 구판 호환 장치를 만들지 않는다.

**바꿀 정본 목록**

| 정본 | 바뀌는 것 |
|---|---|
| `src/project/dashboard.ts`·새 프로젝트 대시보드 생성 모듈 | 프로젝트별 자료 생성·원본 표(T01) |
| `src/cli.ts`·기록 함수 모듈(`event-log.ts`·`agent-calls.ts`·`handoff-store.ts`·`backlog.ts` 등) | 수동 재생성 명령 `pace project dashboard`(T01), 기록 뒤 재생성 표시와 CLI 끝 1회 재생성(T08), `pace e2e` 명령(T03·T04), 질문·답 추적(T07) |
| `src/project/harness.ts` | PROJECT.md·백로그 원본 쓰기 지점의 갱신 표시(T08, 민감 경로), 질문·답 지침(T07) |
| `src/dashboard/**` | SC01 화면(T02), SC02 뷰어(T05), 공용 `style.css` 토큰 변수 |
| `src/project/event-log.ts` | requestId·답 기록(T07) |
| `src/boot.ts`·제안 규칙 모듈 | 자비스 제안(T06) |
| `docs/DASHBOARD.md`·새 E2E 문서·`docs/SECURITY.md` | 자료·화면·기록 명령·캡처 보안 |
| `skills/pace-project-dev/references/e2e.md`·`coordinator.md` 등 | E2E 기록 절차(T03), 질문·답 지침(T07) |

## 태스크

| T | 이름 | 상태 | 커밋 |
|---|---|---|---|
| T01 | 대시보드 데이터 생성 | 진행 | |
| T02 | 대시보드 화면 | 대기 | |
| T03 | E2E 시나리오 기록 형식과 명령 | 대기 | |
| T04 | Orca 캡처와 마커 | 대기 | |
| T05 | E2E 스텝 뷰어 | 대기 | |
| T06 | 자비스 제안 규칙 | 대기 | |
| T07 | 질문·답 추적 | 대기 | |
| T08 | 기록 뒤 자동 갱신 | 대기 | |

## 결정·진행 메모

| 작성일시 | 내용 |
|---|---|
| 2026-11-28 19:34 | 정의 작성 |
| 2026-11-28 19:45 | 착수 결정: owner "A로 하고, 프로젝트를 진행해줘"·"응 커밋하고 진행해줘"(2026-11-28). 출처 BL261127_02(R6 pass, D25·D26 한정 확인 pass, 커밋 bdd08cd). 순서 T01→T02→T03→T04→T05→T07→T06(D24). 작업자 claude, 역할 pace-project-lead |
| 2026-11-28 20:31 | T01: 토큰은 수동 재생성 때만 새로 세고 기록 뒤 재생성은 직전 값 이월·집계 시각 표시(D22 토큰 예외, owner 답 '가끔만 세기') |
| 2026-11-28 20:31 | T01: (main 판단) K-13 METRICS.md는 같은 원천 collectDashboard로 계산, K-1 자료는 자기 제외 .gitignore 폴더 backlogs/dashboard/projects/ |
| 2026-11-28 20:34 | T01: 정정: 직전 K-13·K-1 결정은 코디네이터 회신이 아니므로 '(main 판단)'이 아닌 자체 판단이다 — finish 전 자체 판단 대조 대상 |
| 2026-11-28 20:34 | T01: 자체 판단: BR06 기대값 출처에 D22 토큰 예외(기록 뒤 이월·집계 시각 불변, 수동 재생성 새 값) 참조 추가 — 코디네이터 지시 반영 |
| 2026-11-28 20:46 | T01: 자체 판단: 구현 전 검토 2회차 fail(blocking 7, recurrence same_class·superficial_fix) — 조기 신호 기회 1회로 pace-troubleshooter 호출 |
| 2026-11-28 21:08 | T01: (main 판단) 코디네이터: 문제 해결자 진단을 공동 시도 1 자문으로 채택, P4 잠금 대기 상한 초과=자료 생성 실패(경고·원 명령 성공, 경고에 '다음 재생성 때 반영'), 공동 시도 개시. 수정은 규칙 A~D·장치 3개 제거·264줄 이하·D21/D22 참조 |
| 2026-11-28 21:08 | T01: 정정: 20:46 문제 해결자 호출은 조기 신호가 아니라 예산 소진 상태였다(절차상 허브 인계 대상) — 진단 파일 첫 절에 경위 유지 |
| 2026-11-28 21:45 | T01: 정정: 이전 (main 판단) P4 '대기 상한 초과=생성 실패(경고)' 동의는 철회됨 — 정상 경합 누락 금지(D21) |
| 2026-11-28 21:46 | T01: (main 판단) 공동 시도 2: P4 철회, 순번·잠금 밖 수집·게시 때 순번 비교·절대 기한(Q1~Q4) 채택, 지적 줄만 수정·관측 삭제 0·보존 대조표, gitTime 기한 따름, MainDeps.now 추가 |
| 2026-11-28 22:33 | owner A-1 BR01 분할(D27): BR01 자료·수동 재생성, BR08 기록 뒤 자동 갱신(설계 우선, T08). 순서 T01→T08→T03→T02→T04→T07→T05→T06 |
| 2026-11-28 23:07 | T01: (main 판단) 상위 근본 검토 slot 1 기록: 원인 설계 층, 안 1(잠금을 Git 공통 폴더로, 전칭 기준 시험), contract_reset 불필요. TASK 테스트·접근·재료 절만 수정 |
| 2026-11-28 23:42 | T01: (main 판단) 상위 근본 검토 slot 2 기록(root_review) — 선택지는 owner 결정 대기, TASK 무변경 |

