# P019 프로젝트 대시보드와 E2E 시나리오 뷰어

- 상태: 진행
- 규모: L(태스크 7개)
- 출처: [BL261127_02_프로젝트_대시보드와_E2E_시나리오_뷰어](../../backlogs/BL261127_02_프로젝트_대시보드와_E2E_시나리오_뷰어/BACKLOG.md)
- 브랜치: `project/P019` · worktree: `../pace.wt/P019/`
- 작업자: claude
- 작업자 역할: pace-project-lead
- 팀 측정: v1
- 시작: 2026-11-28

## 목적

owner가 여러 프로젝트를 동시에 돌릴 때 각 프로젝트의 진행·막힘·검증 상태를 한눈에 보고, 자비스(허브)가 owner 의도와 실제 기록을 대조해 근거 있는 다음 행동을 먼저 제안하게 한다([백로그 목표](../../backlogs/BL261127_02_프로젝트_대시보드와_E2E_시나리오_뷰어/BACKLOG.md#목표)). 한 저장소의 P###마다 프로젝트 대시보드(SC01)를 만들고, E2E 시나리오를 PACE 공통 형식과 기록 명령으로 남겨 스텝 뷰어(SC02)로 보며 대시보드와 잇는다.

## 재료

- 백로그: [BACKLOG.md](../../backlogs/BL261127_02_프로젝트_대시보드와_E2E_시나리오_뷰어/BACKLOG.md) — 확정된 결정 D1~D26, 가정 A1~A4, 범위 밖·후속. 브리프 BR01~BR07이 같은 번호 태스크의 계약이다.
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
| P-1 | BR01~BR07 각 브리프의 `## 완료 기준`이 같은 번호 태스크에서 충족된다 | 태스크별 TASK-CLOSE 기준 대조, `pace project check P019 T0n` |
| P-2 | 한 저장소의 P### 프로젝트마다 SC01에서 현황 KPI·칸반·간트·로그 분석·자비스 제안을 진행 중에도 보고, 화면 값이 원본 기록(log.jsonl·calls·METRICS·scenarios.json)과 맞는다 | BR06 통합 관찰 생성 규칙(D23)의 셀별 기대값 대조 증거 |
| P-3 | E2E 시나리오를 `pace e2e record`·`capture`로 기록하면 SC02에서 스텝별 캡처·마커·검증 항목을 보고 SC01 E2E 타일과 같은 집계로 연결된다 | BR05 완료 기준 증거, 실측 캡처 |
| P-4 | 자비스 제안이 대시보드와 세션 시작(boot) 양쪽에 같은 규칙·근거로 나오고 boot는 어떤 오류에도 종료 코드 0이다 | BR06 단위·boot 회귀 시험 |
| P-5 | 새 화면은 D26대로 키트 토큰 CSS 변수를 쓰고 기존 백로그 대시보드는 회귀하지 않는다 | 변수 사용 검색, Canvas 렌더·구현 캡처 비교, 기존 화면 변경 전후 캡처 비교(BR02·BR05) |
| P-6 | 전체 검사·보안 검사·독립 검토를 통과한다 | `pace project finish P019` |

## 설계

브리프가 태스크 계약이다. 각 태스크는 BR의 범위·설계에서 정할 것·완료 기준을 TASK.md로 옮기고 구현 전 검토를 받는다. 결정 정의는 BACKLOG의 D 한 곳을 정본으로 두고 TASK.md에 되풀이하지 않는다(D21~D26 구조 원칙).

**태스크 순서(D24)**: T01 → T02 → T03 → T04 → T05 → **T07 → T06**. T06(BR06)은 T07(BR07)을 선행으로 가지므로 T05 다음에 `pace project task P019 "질문·답 추적"`으로 T07을 먼저 연다(계획 행 이름으로 열림). T01·T03은 둘 다 `src/cli.ts` 최상위 명령 분기를 건드릴 수 있어 같은 worktree에서 직렬로 둔다.

**보안 영향**: 민감 경로를 건드린다 — `src/project/harness.ts`(T01 기록 함수 뒤 재생성, T07 지침), `src/boot.ts`(T06), 셸 실행·화면 캡처(T04, `docs/SECURITY.md` 행 추가 제안). T03 새 CLI의 민감 경로 여부는 설계에서 확정한다. 각 태스크 설계에 보안 영향을 적고 finish 보안 검사를 받는다.

**공용 자산 주의**: `src/dashboard/backlog/style.css`는 모든 설치 저장소 백로그 대시보드가 불러온다(`src/project/dashboard-layout.ts:54`~`:62`). 새 화면 규칙만 토큰 변수를 쓰고 기존 규칙은 바꾸지 않는다(D26). 어두운 모드는 범위 밖(idea `대시보드-어두운-모드`).

**실행 규칙**: 파일 수정은 Write/Edit, 셸 heredoc·복합 명령 금지. Orca 안 전체 검사는 `PACE_SKIP_BROWSER_E2E=1`(브라우저 동작을 바꾼 태스크만 켠다). fin-link 저장소는 읽기 전용. 구판 호환 장치를 만들지 않는다.

**바꿀 정본 목록**

| 정본 | 바뀌는 것 |
|---|---|
| `src/project/dashboard.ts`·새 프로젝트 대시보드 생성 모듈 | 프로젝트별 자료 생성·원본 표(T01) |
| `src/project/harness.ts`·`src/cli.ts` | 기록 함수 뒤 재생성, 수동 재생성 명령(T01), `pace e2e` 명령(T03·T04), 질문·답 추적(T07) |
| `src/dashboard/**` | SC01 화면(T02), SC02 뷰어(T05), 공용 `style.css` 토큰 변수 |
| `src/project/event-log.ts` | requestId·답 기록(T07) |
| `src/boot.ts`·제안 규칙 모듈 | 자비스 제안(T06) |
| `docs/DASHBOARD.md`·새 E2E 문서·`docs/SECURITY.md` | 자료·화면·기록 명령·캡처 보안 |
| `skills/pace-project-dev/references/e2e.md`·`coordinator.md` 등 | E2E 기록 절차(T03), 질문·답 지침(T07) |

## 태스크

| T | 이름 | 상태 | 커밋 |
|---|---|---|---|
| T01 | 대시보드 데이터 생성 | 대기 | |
| T02 | 대시보드 화면 | 대기 | |
| T03 | E2E 시나리오 기록 형식과 명령 | 대기 | |
| T04 | Orca 캡처와 마커 | 대기 | |
| T05 | E2E 스텝 뷰어 | 대기 | |
| T06 | 자비스 제안 규칙 | 대기 | |
| T07 | 질문·답 추적 | 대기 | |

## 결정·진행 메모

| 작성일시 | 내용 |
|---|---|
| 2026-11-28 19:34 | 정의 작성 |
| 2026-11-28 19:45 | 착수 결정: owner "A로 하고, 프로젝트를 진행해줘"·"응 커밋하고 진행해줘"(2026-11-28). 출처 BL261127_02(R6 pass, D25·D26 한정 확인 pass, 커밋 bdd08cd). 순서 T01→T02→T03→T04→T05→T07→T06(D24). 작업자 claude, 역할 pace-project-lead |
