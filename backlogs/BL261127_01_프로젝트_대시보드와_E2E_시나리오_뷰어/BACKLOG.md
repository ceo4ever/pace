# BL261127_01 프로젝트 대시보드와 E2E 시나리오 뷰어

- 상태: 진행
- 작성: 2026-11-27
- 프로젝트 기준 경로: projects/

<!-- 개발 업무의 예시 형식. 형식·추적 정본: pace-project-dev의 references/document-shape.md. -->

## 목표

한 저장소 안의 프로젝트(`projects/P###_…`)마다 **프로젝트 대시보드**를 만든다. 대시보드는 현황 KPI, 태스크 칸반·간트, 수행 로그 분석, **자비스 제안**을 한 화면에 보여 준다. 각 프로젝트의 사건 기록(`log.jsonl`)과 호출 원장(`calls/log.jsonl`), 지표(`METRICS.md`)를 데이터로 쓴다. E2E 시나리오는 PACE 공통 형식(`scenarios.json`)과 기록 명령(`pace e2e record`·`capture`)으로 남긴다. 스텝마다 큰 캡처와 마커, 검증 항목을 보는 **E2E 스텝 뷰어**를 만들고 대시보드와 연결한다.

- **상위 목적**: owner가 여러 프로젝트를 동시에 돌릴 때 각 프로젝트의 진행·막힘·검증 상태를 한눈에 본다. 자비스(허브)가 owner의 의도에 맞춰 다음 행동을 근거와 함께 먼저 제안한다.
- **owner 원문(2026-11-27)**:
  - "여러 프로젝트를 하면서 프로젝트별 대시보드가 필요함을 생각했어, 현황을 볼 수 있고, 실시간 태스크별로 간트차트, 칸반보드 등 시각화를 하고, 수행 로그 분석 등도 하고 나의 의도를 생각해서, 자비스가 제안을 해줘."
  - "B, 프로젝트 별 log.jsonl로 조회를 해서 작업을 해주면 될듯 하고, /Volumes/Data/StoreLinkStudio/fin-link/AGENTS.md 보면, 테스트 시나리오를 작업을 했는데, 이것을 검토를 해줘. 프로젝트 관리 대시보드에 연결이 되었으면 함."
  - "테스트 시나리오는 기존 템플릿처럼, 스텝별로 캡처하고, 검증한 내용을 쉽고 편하게 볼 수 있는 UI/UX 를 원해."
  - "테스트한 결과를 설명을 하려면 캡처 위 마커가 필요하지 않나?" / "e2e 테스트시에 orca 브라우저로 하지 않나?"
- **고른 길**: [확정된 결정](#확정된-결정) D1~D9.
- **버린 길**:
  1. 저장소를 가로지르는 통합 대시보드 — owner가 범위를 한 저장소 안의 P### 단위로 정했다(D1).
  2. 화면이 스스로 주기 갱신 — 이번 범위 밖으로 정했다(D2, idea `프로젝트-대시보드-주기-자동-갱신`).
  3. fin-link 템플릿 그대로 복제(HTML 안에 JSON 내장) — 데이터가 복사본마다 갇히고 프로젝트 로그와 연결되지 않는다([재료](#재료) fin-link 검토).
  4. 모델 호출로 만든 문장형 제안 — 1차는 규칙 기반이다. 비용·지연·비결정성을 피한다(D6, idea `자비스-문장형-제안`).
- **관련·순서**: [백로그 간 점검](#백로그-간-점검)을 본다.
  - 착수 순서는 **BR01 → BR08 → BR03 → (BR02 ∥ BR04 ∥ BR07) → BR05 → BR06**이고 진행 현황의 선행 칸과 같다(D24·D27).
  - BR08은 BR01만 기다리고 BR05·BR06·BR07이 BR08을 기다리므로 BR01 바로 뒤에 둔다. BR01·BR08·BR03은 모두 `src/cli.ts`(최상위 명령 분기 `:208`~`:240`, BR08은 명령 끝 재생성)를 건드릴 수 있어 같은 worktree에서 직렬로 둔다.
  - BR02의 선행은 BR01뿐이다. BR08과 함께 고치는 파일은 `docs/DASHBOARD.md` 하나이고 절이 다르다(BR02 프로젝트 화면 절, BR08 기록 뒤 갱신 절). 그래서 허브 판단으로 BR08보다 먼저 둘 수 있다.
  - BR06이 마지막에 닫히며 통합 관찰 생성 규칙(D23)을 맡는다.
- **구조 원칙(2026-11-28 다시 쓰기)**: 세부 시점·경우를 문장으로 하나씩 나열하지 않는다. 대신 세 장치를 둔다.
  - 갱신 불변식: D21, BR01 원본 표, BR08 갱신 장치
  - PACE 밖 변경 경계: D22
  - 통합 관찰 생성 규칙: D23
  - 설계가 필요한 하위 체계(질문·답 추적, 기록 뒤 자동 갱신)는 설계 우선 브리프 BR07·BR08로 뗀다(D24·D27).

## 진행 현황

| 브리프 | 상태 | 선행 | 프로젝트 | 비고 |
|---|---|---|---|---|
| [BR01 대시보드 데이터 생성](BR01_대시보드_데이터_생성.md) | 대기 | — | — | 코드(생성기·수동 재생성 명령·게시와 공유 잠금, `src/cli.ts`, 민감 경로 여부 설계에서 확정) + `docs/DASHBOARD.md`. 자료 계약·원본 표 소유, 단독으로는 D22 (b)만 충족(D27) |
| [BR02 대시보드 화면](BR02_대시보드_화면.md) | 대기 | BR01 | — | 화면(`src/dashboard/**`, SC01) + `docs/DASHBOARD.md` |
| [BR03 E2E 시나리오 기록 형식과 명령](BR03_E2E_시나리오_기록_형식과_명령.md) | 대기 | — | — | 코드(새 CLI `pace e2e record`, 민감 경로 여부 설계에서 확정) + 새 E2E 문서·`skills/pace-project-dev/references/e2e.md` |
| [BR04 Orca 캡처와 마커](BR04_Orca_캡처와_마커.md) | 대기 | BR03 | — | 코드(셸 실행 `orca`·화면 캡처 — 민감 경로 행 추가 제안) + E2E 문서. 캡처 결과는 BR03 기록 경로로만 쓴다(D15) |
| [BR05 E2E 스텝 뷰어](BR05_E2E_스텝_뷰어.md) | 대기 | BR01, BR02, BR03, BR08 | — | 화면(SC02) + `e2e` 키 + E2E 원본의 재생성 연결(D21, BR08 방법) + E2E 문서. 분량 큼 — D16 |
| [BR06 자비스 제안 규칙](BR06_자비스_제안_규칙.md) | 대기 | BR01, BR02, BR03, BR04, BR05, BR07, BR08 | — | 코드(민감 경로 `src/boot.ts`) + `docs/DASHBOARD.md`. 통합 관찰 생성 규칙 소유(D23) |
| [BR07 질문·답 추적](BR07_질문·답_추적.md) | 대기 | BR01, BR08 | — | 설계 우선(설계 결정 → 구현). 코드(`src/cli.ts`·`src/project/event-log.ts`·`harness.ts` 지침, 소통 원장 판독 재사용 여부는 설계) + 스킬·docs 안내. 화면 없음(D24) |
| [BR08 기록 뒤 자동 갱신](BR08_기록_뒤_자동_갱신.md) | 대기 | BR01 | — | 설계 우선(설계 결정 → 구현). 코드(민감 경로 `src/project/harness.ts` 기록 함수 뒤 재생성·`src/agent/call-hook.ts` 훅 한도, `src/cli.ts`, 원본 표 행의 기록 함수) + `docs/DASHBOARD.md`. D21 연결·D22 (a)·순번·실패 격리·시간 한도. 화면 없음(D27) |

## 화면 설계

| BR | 화면 ID | Canvas 파일 | 화면 이름 |
|---|---|---|---|
| BR02, BR06 | SC01 | [docs/canvas/dashboard-e2e-v8.canvas.json](docs/canvas/dashboard-e2e-v8.canvas.json) | 프로젝트 대시보드 |
| BR05 | SC02 | [docs/canvas/dashboard-e2e-v8.canvas.json](docs/canvas/dashboard-e2e-v8.canvas.json) | E2E 스텝 뷰어 |
| BR07 | 없음 | 해당 없음 — 화면 없는 브리프(결과는 SC01 제안 영역이 BR06을 거쳐 표시) | — |
| BR08 | 없음 | 해당 없음 — 화면 없는 브리프(결과는 SC01 데이터 기준 시각·값 변화로 보임) | — |

IA·화면 ID·흐름·상태 연결은 [docs/plan.json](docs/plan.json)(화면 ID는 `SCR-SC01`·`SCR-SC02`)에, 화면 Canvas는 [docs/canvas/dashboard-e2e-v8.canvas.json](docs/canvas/dashboard-e2e-v8.canvas.json)(SC01 3상태·SC02 9상태, basic-kit 1.4.0)에, 이미지 미리보기는 [docs/preview.html](docs/preview.html)에 있다. 기획 문서 목차는 [docs/index.html](docs/index.html)이다. 아래 시안은 owner가 확인한 디자인 캔버스이고 참고일 뿐이다. 구현의 화면·모양 기준은 D26이다.

## 재료

- **시안(owner 확인, 2026-11-27)**: [docs/mock/Main.dc.html](docs/mock/Main.dc.html)(프로젝트 대시보드), [docs/mock/E2E.dc.html](docs/mock/E2E.dc.html)(E2E 시나리오), [docs/mock/canvas.json](docs/mock/canvas.json)(보드 배치). 시안의 프로젝트 번호(P045 등)·시각·건수·토큰·제안 문장은 **모두 예시 데이터**다. 실제 값이나 기준으로 쓰지 않는다.
- **fin-link 검토(읽기 전용, 2026-11-27)**:
  - 표준: `fin-link/docs/E2E-SCENARIOS.md`(착수와 작성·실행과 증거·허브 PM 검수). 공용 템플릿 `docs/templates/e2e-scenario-timeline.html`은 `<script type="application/json" id="scenario-data">`(:47)에 데이터를 넣고 프로세스 맵·타임라인·상세를 그린다. 증거는 `evidence/`에 둔다.
  - 선례: P032 T04 `e2e/S-1.md`~`S-4.md`(단계·행동·기대·실제·캡처 표). S-1은 8단계에서 결함을 찾고(`S-1.md:14`) 수정·재빌드 뒤 8′로 다시 확인했다(`:15`·`:19`). 실행 환경은 하네스 백엔드 + production Next + Orca 내장 브라우저이고 값은 모두 합성 값이다(`S-1.md:3`, `fin-link/docs/README.md:113`). P035 `p035-scenario-timeline.html`과 P039 `p039-scenario-concepts.html`은 파일 이름부터 다르다. "형태가 서로 다르다"는 허브 검토 결과이고 기획자는 내용을 열어 보지 않았다(미확인).
  - 한계: 데이터가 복사한 HTML 안에 있다. 프로젝트 `log.jsonl`과 연결되지 않는다. 표준이 fin-link 전용이다. 결과물 형태가 프로젝트마다 다르다.
- **PACE 기존 장치(현재 main 확인)**:
  - 백로그 대시보드는 `src/dashboard/backlog/`의 공용 자산과 저장소별 `backlogs/dashboard/data.js`로 이뤄진다(`docs/DASHBOARD.md:5`·`:9`). 진입 HTML은 `<script defer src="dashboard/data.js">`로 자료를 읽는다(`src/dashboard/backlog/page.html:2`, `app.js:3`). 별도 웹서버는 쓰지 않는다(`docs/DASHBOARD.md:15`).
  - 기존 data.js는 이미 `projects/**`의 `.md`·`.jsonl`(파일당 500KB, 합계 8MB)과 그림(파일당 500KB, 합계 2MB)을 담는다(`src/project/dashboard.ts:90`·`:122`·`:127`). 화면은 `.jsonl`을 사건 목록으로 파싱한다(`src/dashboard/backlog/core.js:56`). 생성은 현재 체크아웃의 Git 인덱스 기준이다. 진행 중인 worktree의 로그는 main 화면에 들어오지 않는다.
  - 지표: `pace project stats`는 main에서도 소유 worktree를 찾아 읽는다(`statsRepo`, `src/project/harness.ts:2245`; 호출 `src/cli.ts:826` `collectDashboard(statsRepo(r, ref), ref, { includeMainCalls: true })`). 호출 원장 판독은 `readAgentCalls`(`src/project/agent-calls.ts:129`)다.
  - 기존 E2E 규칙: 프레임워크가 없는 저장소는 태스크 `e2e/S-n.md`(YAML do/expect)와 `evidence/`를 쓴다(`skills/pace-project-dev/references/e2e.md`, 템플릿 `templates/project/E2E-SCENARIO.md`). 판정 값은 통과·실패·막힘이다.
  - Orca 선례: 플레이북 도구가 `orca eval --page … --expression`, `orca screenshot --page … --format jpeg`를 `--json`으로 부른다(`skills/pace-playbook-maker/tools/orca-adapter.mjs:51`·`:60`·`:61`). 같은 도구에 요소 좌표(`getBoundingClientRect`)와 가림 처리도 있다(`capture-core.mjs:47`·`:137`).
- 근거 대조 상세는 [근거 대조](#근거-대조)에 있다.

## 확정된 결정

| # | 결정 | 근거 |
|---|---|---|
| D1 | 범위는 한 저장소 안의 P### 프로젝트 단위다. 각 `projects/P###_…/log.jsonl`과 `calls/log.jsonl`, `METRICS.md`를 읽는다 | 사용자 결정 2026-11-27 |
| D2 | 갱신은 이벤트 때 데이터를 다시 만들고, 화면은 사용자가 새로고침 버튼으로 다시 연다. 주기 자동 갱신은 범위 밖이다(idea). "이벤트"의 범위는 D21, PACE 밖 변경은 D22로 정한다 | 사용자 결정 2026-11-27 |
| D3 | E2E 기록은 PACE 명령(`pace e2e record`)이 결과와 로그 사건을 쓴다. fin-link 템플릿(HTML에 JSON 내장)을 PACE 공통 형식 `scenarios.json`과 PACE 제공 뷰어로 일반화한다. 사건을 쓰는 원장 위치는 D12 | 사용자 결정 2026-11-27 |
| D4 | 뷰어 UX: 스텝별 큰 캡처, 검증 항목(화면/API/DB 층, 기대·실제·판정), 실제/기대(와이어)/나란히/회차 비교, 분기 스텝, 기준 매트릭스, 실행 이력 | 사용자 결정 2026-11-27, 시안 `docs/mock/E2E.dc.html` |
| D5 | 마커: `pace e2e capture`가 Orca CLI(`orca screenshot`, `orca eval`로 `getBoundingClientRect`·뷰포트)로 캡처와 요소 위치를 함께 기록한다. 위치는 비율 좌표로 회차에 저장한다. Orca가 없거나 화면이 아닌 단계는 마커 없이 기록한다(마커는 선택). Orca 격리 프로필(`orca tab profile create --scope isolated`)을 가정한다 | 사용자 결정 2026-11-27 |
| D6 | 자비스 제안은 규칙 기반이다. PROJECT.md 기준·미결과 log·E2E를 대조한다(예: 게이트 실패 뒤 재검증 없음, 답 없는 질문 N시간(시간 기준은 D19로 대체), 기준에 E2E 미연결, 코드 변경으로 낡은 캡처). 제안마다 근거 링크가 필수다. 데이터를 다시 만들 때 미리 계산한다. `pace boot`는 결과 파일만 읽어 상위 1~3개를 전달한다(boot는 어떤 오류에도 0 종료, 세션 비차단) | 사용자 결정 2026-11-27 |
| D7 | 마감 위험 제안은 이번 범위에서 제외한다. PROJECT.md에 마감 칸이 없다(idea `마감-위험-제안`) | 사용자 결정 2026-11-27 |
| D8 | 범위 밖 후속: fin-link 문서·템플릿을 PACE 형식으로 이전, fin-link P035·P039 결과물 변환 | 사용자 결정 2026-11-27 |
| D9 | 런타임 의존성을 추가하지 않는다. Orca는 셸 명령으로 부른다 | 사용자 결정 2026-11-27, `AGENTS.md` |
| D10 | 브리프 구성은 BR01~BR08이다(승인 당시 BR01~BR06, BR07은 D24로·BR08은 D27로 추가. 선행은 진행 현황 표). 각 BR 완료 기준에 관련 문서 갱신(`docs/DASHBOARD.md`, 새 E2E 문서, `docs/README.md` 문서 표)을 넣는다 | 사용자 승인 2026-11-27 |
| D11 | 캡처 그림은 대시보드 data 파일에 넣지 않고 경로로 참조한다. 커밋 파일이면 상대 경로만 쓴다. 이 PC 절대 경로는 Git 밖 자료(D13)에만 쓴다(`docs/DASHBOARD.md:7`). 기존 그림 상한이 파일당 500KB, 합계 2MB이기 때문이다(`src/project/dashboard.ts:127`) | 자체 판단(조사 2026-11-27) |
| D12 | e2e 기록 사건은 루트 `log.jsonl`이 아니라 별도 원장 `projects/P###_…/e2e/log.jsonl`에 쓴다. 팀 채택 프로젝트의 엄격 판독이 모르는 type 한 행에 로그 전체를 거부하고(`src/project/team-input.ts:335`~`:350`), 호출 원장도 같은 이유로 분리했다(`docs/WORK-PROCESS.md:32`) | 허브 결정 2026-11-27(decision-rights A 비해당) |
| D13 | 프로젝트 대시보드 자료와 제안 결과는 Git 밖(`.gitignore`) main 체크아웃 한 곳에 둔다. 진입 HTML만 PC 경로 없이 커밋한다. worktree에서 실행한 명령도 main 쪽 자료를 갱신한다. 백로그 data.js 정책(`harness.ts:162`~`:168`)은 바꾸지 않는다 | 허브 결정 2026-11-27(decision-rights A 비해당) |
| D14 | BR01이 자료 계약에 선택 키 `e2e`·`suggestions`를 정의하고 BR02는 키가 없을 때 빈 상태를 그린다. BR05가 `e2e` 키와 `pace e2e record`·`capture` 뒤 재생성을, BR06이 `suggestions`를 채운다 | 허브 결정 2026-11-27(decision-rights A 비해당) |
| D15 | `scenarios.json`과 `e2e/S-n.md`: S-n.md는 계획, `scenarios.json`은 실행 기록·뷰어 자료다. 같은 시나리오 ID로 연결하고 소급 이전은 하지 않는다. 낡은 캡처는 BR03이 한 번 계산하고 BR05가 표시하고 BR06이 읽는다. capture는 BR03 기록 경로로만 결과를 쓴다. 그래서 BR05가 그 경로에 붙인 재생성이 capture에도 적용되고 BR04 ↔ BR05 순환이 생기지 않는다 | 허브 결정 2026-11-27(decision-rights A 비해당), 순환 해소는 자체 판단 |
| D16 | BR05 분량은 승인 구성대로 유지한다. 설계에서 한 태스크를 넘으면 회차·와이어 비교를 분리하자고 허브에 제안한다 | 허브 결정 2026-11-27(decision-rights A 비해당) |
| D17 | (BR06 선행은 D24로 갱신 — BR07 추가. BR05·BR06 선행은 D27로 갱신 — BR08 추가) 선행 조정: BR05 ← BR01·BR02·BR03, BR06 ← BR01·BR02·BR03·BR04·BR05. 이유: BR05는 BR01 계약에 값을 쓰고 BR02 타일에서 열리며, BR06은 SC01 표시와 통합 관측(D18)을 판정해야 한다. 허브 지시는 BR06 ← BR01·BR02·BR03이었다. BR04·BR05는 통합 관측이 실제 capture·뷰어를 열어야 해서 기획자가 더했다 | 허브 결정 2026-11-27(독립 검토 F2·F7), BR04·BR05 추가는 자체 판단 — 허브 확인 |
| D18 | **D23으로 대체(2026-11-28)** — 아래 실행 조건만 D23에 흡수됐다. 당시 문장: 통합 관측은 필수이고 BR06이 소유한다. 시점은 BR06 완료 전·프로젝트 finish 전이고, 이 프로젝트 worktree의 코드(`./bin/pace.ts`)로 한다. 환경은 임시 `PACE_HOME`·임시 시험 저장소이고, 그 안의 미병합 worktree를 가진 합성 시험 프로젝트를 쓴다. 진입 화면은 시험 저장소 main 쪽 생성본이다. 흐름: 실제 `pace e2e record`·`capture` → 새로고침 → 타일에서 맞는 회차·캡처·마커·검증 열기 → 질문·답변·check 실패 각각 뒤 새로고침 1회로 칸반·간트 변화 확인 → 대시보드 제안 영역과 `pace boot`에서 같은 대상의 근거 있는 제안 확인 | 허브 결정 2026-11-27(독립 검토 F2), 구조 진단 2026-11-27(F1·F10) |
| D19 | (결과 요구) 답 없는 질문은 시간 기준(N) 없이 경과 시간과 함께 항상 표시하고 오래된 순으로 정렬한다. 대상은 닫히지 않은(미마감) 프로젝트에서 `requestId`로 연결된 질문만이다. `requestId`가 없는 옛 기록은 "연결 확인 안 됨" 라벨만 단다. 대시보드와 boot가 같은 결과를 보이고, boot는 결과 파일만 읽어 상위 1~3건을 전달한다. 판정·계산 방법은 BR07 설계에서 정한다 | 사용자 결정 2026-11-27(Q4 해소) |
| D20 | (결과 요구) 기록 단계에서 식별자를 강제한다. question은 PACE가 `requestId`를 자동 발급해 출력하고(명시 `--request-id`도 허용), answer는 `--request-id`가 없으면 거부한다. 구판 호환 장치는 만들지 않는다. 전달·중계 질문의 식별, 기존 호출자 갱신 같은 구현 문장은 BR07로 옮겼다 | 사용자 결정 2026-11-27. 허브 확인 근거: `requestId` 사용 프로젝트는 P009뿐, 질문·답 수 불일치(P001 25/18, P013 1/15), `src/cli.ts:184`·`:702`·`:808`, `docs/HANDOFF.md:80` |
| D21 | **갱신 불변식**: 생성기가 읽는 모든 원본은 그 원본을 쓰는 PACE 기록 함수 뒤에 다시 만든다. 원본마다 쓰는 명령·함수와 재생성 연결 지점은 BR01의 [원본 표](BR01_대시보드_데이터_생성.md#원본-표)가 정본이다. BR01 완료 뒤 정본은 BR01이 옮긴 `docs/DASHBOARD.md`의 원본 표이고 BR01의 표는 그 출발점 기록이 된다(D27로 위치 명시). 새 원본을 더하는 BR(BR03·BR07 등)은 그 표에 행을 더하고 연결한다. E2E 원본만 예외다. BR03이 원본과 공통 기록 함수를 만들고 BR05가 원본 표 행을 채워 연결한다(D14). 연결 위치(명령 래퍼 또는 기록 함수 안)는 BR08 설계에서 정한다(D27로 갱신 — 연결 장치와 행별 시험은 BR08). 이 원칙이 이전의 시점별 나열(BR01 재생성 지점, 1~3회차 F1·F11·F13 반영 문장)을 대체한다 | 사용자 결정 2026-11-28(문제 해결자 안 1, [원문](evidence/owner-decision-2026-11-28-rewrite-plan1.md)) |
| D22 | **경계 선언(정의는 이곳 한 곳)**: PACE 밖에서 생긴 변경(PROJECT.md 기준 직접 편집, 백로그 `## 미결` 직접 편집, git 커밋 — 낡은 캡처 판정 입력, 도구 세션 토큰 파일 등)은 **다음 재생성 때** 반영된다. **재생성은 두 가지뿐이다**: (a) 원본 표의 PACE 기록 명령 뒤 재생성(D21), (b) 수동 재생성 명령 — 자료를 다시 만들고 화면을 연다. 이름은 BR01 설계에서 정한다. 재생성 범위는 저장소 단위다(기존 `refreshDashboard(root)` `src/project/dashboard.ts:214`와 같은 단위). 읽기 전용 명령과 화면 새로고침 버튼은 재생성이 아니다. 버튼은 이미 만든 최신 자료를 다시 열기만 한다(D2). 화면과 boot는 데이터 기준 시각(자료 생성 시각)을 보인다. 더블클릭 아이콘, `pace://` 앱 열기 링크, daemon 감시 자동 재생성은 범위 밖이다(idea). **토큰 예외**: 도구 세션 토큰은 (b) 수동 재생성 때만 새로 센다. (a) 기록 뒤 재생성은 직전 토큰 값을 이월하고 그 집계 시각을 함께 보인다(전체 집계 9~14초, P017 T01 실측) | 사용자 결정 2026-11-28(A-1 owner 승인 "1", [원문](evidence/owner-decision-2026-11-28-d22-regeneration.md) — 안 1 근거의 "새로고침 때 반영" 문구를 대체). 토큰 예외: 사용자 결정 2026-11-28(P017 T01, 질문 "토큰 숫자는 언제 새로 셀까요?" 답 "가끔만 세기", [원문](evidence/owner-decision-2026-11-28-token-recount.md) — 선택지 문구에 집계 시각 화면 표시 포함, 표시는 BR02) |
| D23 | **통합 관찰 생성 규칙**: 통합 관찰 항목은 단계 나열이 아니라 **원본 × 기록 경로 × 두 표면(대시보드 화면·세션 시작 boot) × 전·후**로 생성한다. 셀은 그 원본이 그 표면에 보이는 값에 쓰일 때만 만든다. 셀 유형은 둘이다. PACE 원본 행은 기록 셀, 기록 명령이 없는 PACE 밖 행(D22)은 경계 셀이다. 유형별 관찰 절차와 기대값 사전 고정의 정의는 BR06 범위의 '통합 관찰 생성 규칙' 한 곳이고 이 칸에 되풀이하지 않는다. 생성된 항목의 상세 시험은 이 백로그 프로젝트의 E2E 시나리오(`e2e/`)로 넘긴다. 실행 조건(이전 D18 흡수): BR06 완료 전·프로젝트 finish 전, 프로젝트 worktree 코드(`./bin/pace.ts`), 임시 `PACE_HOME`, 미병합 worktree를 가진 합성 시험 프로젝트가 있는 임시 시험 저장소, 그 저장소 main 쪽에서 생성한 진입 화면. 소유는 BR06이다 | 사용자 결정 2026-11-28(문제 해결자 안 1). 셀 유형 명시와 정의 위치 단일화는 허브 판단(R5 F15, 상위 검토) |
| D24 | **BR07 분리**: 질문·답 추적(requestId 발급·강제, 전달·중계 질문 식별, 답 판정, 옛 기록 라벨, 기존 `collectHandoffs`·`relayOf`·`ProjectEvent`와의 관계)을 설계 우선 브리프 BR07로 뗀다. 선행: BR07 ← BR01(원본 표·재생성 연결), BR06 ← BR01·BR02·BR03·BR04·BR05·BR07(D17의 BR06 선행을 갱신). (선행은 D27로 갱신 — 재생성 연결은 BR08, BR07·BR06에 BR08 추가. 선행 정본은 진행 현황 표) BR06의 "답 없는 질문" 제안은 BR07 결과 계약 키를 읽기만 한다 | 사용자 결정 2026-11-28(문제 해결자 안 1) |
| D25 | **Canvas 디자인 키트**: 화면 Canvas는 basic-kit 1.4.0으로 그린다. 글을 받는 Button·Select·Badge·List item은 키트 부품을 쓰고, 탭·비교 모드는 Button으로 그린다(선택만 Primary). 키트 견본 내용이 고정된 표·카드 틀·빈/오류 상자는 기본 프레임으로 그리고 판정 칸에는 Badge를 둔다(Q-K1=A). 키트 밖 기본 프레임 영역은 칸반 보드, 간트, 캡처 이미지·비교 영역, 표, 카드 틀, 빈/오류 안내 상자다. 최종 Canvas는 [docs/canvas/dashboard-e2e-v8.canvas.json](docs/canvas/dashboard-e2e-v8.canvas.json)이다 | 사용자 결정 2026-11-28([원문](evidence/owner-decision-2026-11-28-design-kit.md)) |
| D26 | **구현 기준(정의는 이곳 한 곳)**: 화면 구성·영역·요소·상태·이동은 D25의 Canvas v8이 정본이다(예외: D22 토큰 집계 시각 표시는 Canvas v8 밖에서 더하고 Canvas 반영은 T02 설계 때 제안 — BR02 범위 '토큰 집계 시각'). 의미 정본은 기존대로 [docs/plan.json](docs/plan.json)이다. 모양(색·모서리·간격·글자 크기·굵기·줄 간격)은 Canvas에 링크된 basic-kit 변수(토큰, 문서 `doc.variables`의 `Basic kit/...` 68개 중 글꼴 계열 `font/*`·`typography/*` 7개 제외)의 밝은 모드 값을 `src/dashboard/backlog/style.css`의 CSS 변수로 옮겨 쓴다. 어두운 모드 전환은 범위 밖이다(idea). 적용 범위: CSS 변수를 정의하고 새 화면(SC01·SC02) 규칙이 그 변수를 쓴다. 기존 백로그 화면의 규칙은 바꾸지 않는다(style.css는 모든 설치 저장소 백로그 대시보드의 공용 자산 — `src/project/dashboard-layout.ts:54`~`:62`). 코드 부품 라이브러리나 런타임 의존성은 들이지 않는다(AGENTS.md). 따라 하지 않는 것은 키트의 고정 폭 Badge(약 112px)·280px List item, 키트 기본 글꼴 Arial(한글 화면 글꼴은 기존 대시보드를 따른다), 영문 견본 글이다. D25의 기본 프레임 영역(칸반·간트·캡처 이미지·비교 영역·표·카드 틀·안내 상자)은 Canvas에 색이 직접 값으로 적혀 있으므로 구현자가 같은 의미의 토큰으로 맞춘다. 의미 대응 원칙: 텍스트→`text`/`muted`, 배경→`surface`/`background`, 테두리→`border`, 상태색→`success`/`warning`/`error`, 대응 없는 강조색→가장 가까운 `palette` 토큰. 색 대응표는 BR02 설계 산출물이다. 시안(`docs/mock/*.dc.html`)은 참고이고 모양 기준이 아니다 | 사용자 결정 2026-11-28(A — owner "A로 하고, 프로젝트를 진행해줘", 질문 "A. 키트 토큰을 모양 기준으로 / B. 시안과 기존 style.css를 기준으로", [원문](evidence/owner-decision-2026-11-28-implementation-basis.md)). 세부 해석(밝은 모드만, 글꼴 계열 제외, 적용 범위, 의미 대응 원칙)은 허브 판단 2026-11-28 |
| D27 | **BR01 분할(BR08 추가, BR01·BR08 귀속 정의는 이곳 한 곳)**: 기록 뒤 자동 갱신 장치를 설계 우선 브리프 BR08(T08)로 뗀다(선례 D24). **BR01**: 생성기, 자료 계약(토큰 집계 시각, 게시 순번 자리의 예약·형식·누락 판정 포함), 칸반/간트 도출 규칙, 총량, 수동 재생성 명령과 게시(임시 파일 → 교체, 게시 뒤 화면 열기), 수동끼리의 겹침(공유 잠금·첫 생성·되돌리기, 순번이 없는 동안은 마지막 게시가 이긴다), 임시 파일 정리(이 실행이 만든 파일만), 자료 폴더 보호(추적 파일·링크·폴더가 있으면 쓰지도 지우지도 않음), git 호출이 시간 한도를 받는 경로(값 없음), [원본 표](BR01_대시보드_데이터_생성.md#원본-표)(표 소유, `docs/DASHBOARD.md`로 옮긴 뒤 그곳이 정본, 입력 대조 여부의 설계 결정). **BR08**: D21 연결(원본 표 각 행의 기록 뒤 재생성과 행별 시험, 정본 표의 '재생성 연결 지점' 칸 갱신), D22 (a)와 토큰 이월, 동시 실행(순번 값 부여와 모든 게시의 순번 비교 — 수동끼리 포함, 잠금 기한), 원 기록 명령의 실패 격리와 이 BR이 만든 파일(순번 파일 등)의 소유 확인·강제 종료가 남긴 오래된 임시 파일 정리, 시간 한도 값과 적용, D22 경계(원본을 하나도 바꾸지 못한 실패 뒤 PACE 밖 변경 미반영). BR01 단독으로는 D22 (b)만 성립하고 D21·D22 (a)는 BR08 뒤 성립한다. 그래서 BR05·BR07의 갱신 연결과 BR06 기록 셀 관찰은 BR08을 선행으로 갖는다(선행은 진행 현황 표). D21·D22·D23의 의미는 바꾸지 않는다 | 분할: 사용자 결정 2026-11-28(A-1, 답 "BR01 둘로 나누기", [원문](evidence/owner-decision-2026-11-28-br01-split.md)). 분할 선·원본 표 소유·선행 세부·순번 자리와 수동 잠금 귀속은 허브 지시 2026-11-28(P017 T01 분할 경계표 추천 수용) |

## 가정

| # | 가정 | 이유 | 틀리면 |
|---|---|---|---|
| A1 | 자료 파일은 `file://` 페이지에서 `fetch`로 읽을 수 없어 `<script>`로 싣는 `data.js` 방식을 따른다 | 기존 대시보드가 웹서버 없이 HTML을 직접 열고 `<script defer src="dashboard/data.js">`로 읽는다(`page.html:2`, `docs/DASHBOARD.md:15`). `fetch` 차단 자체를 적은 코드·문서 근거는 없다 — **[추정]** 브라우저 기본 동작 | BR01 설계에서 Orca 내장 브라우저와 기본 브라우저로 `file://` JSON `fetch`를 한 번 실측한다. 되면 JSON 직접 읽기도 후보가 된다 |
| A2 | E2E 캡처는 합성 데이터의 격리 환경에서 찍는다. 이번 백로그는 캡처 그림의 값 가림을 만들지 않는다 | PACE `e2e.md`가 비밀 원문 대신 `*_ref` 환경 변수만 쓴다. fin-link 표준이 격리 합성 데이터를 요구한다. finish 비밀 검사는 그림 내용을 보지 않는다 | 실데이터 화면을 찍어야 하면 플레이북 가림(`capture-core.mjs`)을 재사용하는 BR을 추가한다 |
| A3 | D6의 "PROJECT.md 미결"은 PROJECT.md 절이 아니다. 출처 백로그의 `## 미결`과 log의 답 없는 question·escalation으로 읽는다 | 현재 PROJECT 템플릿에는 `## 기준`은 있지만 `## 미결` 절이 없다(`templates/project/PROJECT.md:31`, 절 목록 목적·재료·기준·설계·태스크·결정·진행 메모) | owner가 PROJECT.md에 미결 절을 원하면 템플릿·`intent check` 변경이 들어가는 별도 BR이 필요하다 |
| A4 | Orca CLI의 `--page` 대상 지정과 `tab profile create --scope isolated`가 실제로 동작한다 | `--help`에서 옵션이 확인됐다(`orca screenshot --page <id>`, `orca tab profile create --label <name> [--scope <isolated\|imported>]`). 플레이북 도구가 `eval`·`screenshot --page`를 쓴다. 격리 프로필은 실행해 보지 않았다 | BR04 설계에서 실측한다. 안 되면 기본 프로필에 탭 하나를 쓰고 프로필 오염 위험을 문서에 남긴다 |

## 미결

| # | 미결 | 영향 | 해결 조건 |
|---|---|---|---|
| — | owner 결정이 필요한 미결 없음(2026-11-28 다시 쓰기 기준). 설계 결정 항목은 각 BR 범위의 "설계에서 정할 것"에 있다(특히 BR07·BR08) | — | — |

해소된 미결(2026-11-27): Q1 → D12, Q2 → D13, Q3 → D14·D17, Q5 → D16, Q6·Q7 → D15(허브 결정). Q4 → D19·D20(owner 결정). 아래는 당시 기록이다.

| # | 해소된 미결 | 당시 영향 | 처분 |
|---|---|---|---|
| Q1 | e2e 기록 사건을 어디에 쓰나. 루트 `log.jsonl`(D3 원문) 또는 별도 원장 `projects/P###_…/e2e/log.jsonl` | 루트에 새 type을 쓰려면 `LOG_TYPES`(`src/project/event-log.ts:8`)를 넓혀야 한다. 팀 채택 프로젝트의 엄격 판독기는 모르는 행 하나에 로그 전체를 거부한다(`src/project/team-input.ts:335`~`:350`, 호출 `team-metrics.ts:148`). 구판 PACE는 새 type 행을 버리거나 거부한다(`event-log.ts:85`~`:88`). 호출 원장도 같은 이유로 별도 경로를 쓴다(`docs/WORK-PROCESS.md:32`). BR03 범위와 BR06 판독 경로가 달라진다 | owner(또는 허브가 A로 판정한 주체)가 고른다. 추천: 별도 원장 |
| Q2 | 프로젝트 대시보드 자료와 진입 화면의 위치, 커밋 여부 | 진행 중 worktree 로그로 만든 자료를 커밋하면 사건마다 Git이 더러워진다. finish 청결 검사와 태스크 커밋에도 들어간다(백로그 data.js는 커밋·stage됨: `harness.ts:162`~`:168`). worktree 명령이 다시 만들 때 main 쪽 파일에 써야 화면 하나로 모인다 | 추천: 자료는 Git 밖(`.gitignore`) main 체크아웃 한 곳, 진입 HTML은 PC 경로 없이 커밋. owner 확인 |
| Q3 | 대시보드 시안의 E2E 타일·자비스 제안 영역을 어느 BR이 채우고, `pace e2e record`·`capture` 뒤 자료 재생성은 어느 BR이 붙이나 | BR02가 화면을 그리지만 값은 BR03·BR05·BR06에서 나온다. 승인된 선행(BR02←BR01)만으로는 E2E 값이 BR02 시점에 없다. 화면 표시까지 확인하려면 BR05·BR06에 BR02가 선행으로 필요하다. 또 record·capture 뒤 재생성을 붙이는 BR이 없다. D2와 BR06 규칙(E2E 미연결·낡은 캡처)이 여기에 기댄다 | 추천: BR01이 자료 계약에 선택 키 `e2e`·`suggestions`를 정의하고 BR02는 빈 상태를 그린다. 키 채우기는 BR05(E2E 요약)·BR06(제안)이 맡고, record·capture 뒤 재생성 연결은 BR05가 맡는다. 선행 변경: BR05 ← BR03·BR01·BR02, BR06 ← BR01·BR02·BR03. 지금 BR05·BR06 완료 기준은 계약 키 값으로 판정하고 SC01 표시는 BR02가 있을 때만 확인한다. owner 확인 |
| Q4 | "답 없는 질문 N시간"의 시각 계산 위치와 N 값 | 재생성 때만 계산하면 사건이 없는 동안 경과 시간이 늘지 않는다. boot만 시계를 비교하면 SC01과 boot의 판정이 어긋난다. N 기본값이 없었다 | 허브가 계산 방식(due)을 먼저 정한 뒤 owner 답으로 대체했다(2026-11-27) — "답 없는 질문은 시간 기준(N) 없이 경과 시간과 함께 항상 표시한다. 대상은 진행 중(미마감) 프로젝트에서 요청 ID로 연결된 질문만. ID 없는 과거 기록은 '연결 확인 안 됨' 라벨만. 그리고 기록 단계에서 ID를 강제한다" → D19·D20 |
| Q5 | BR05 분량. 스텝 뷰어, 마커, 4가지 비교, 분기, 기준 매트릭스, 이력이 한 BR에 있다 | 한 태스크 분량을 넘을 수 있다([BR 분량 비교](#br-분량-비교)) | 추천: 승인 구성을 유지한다. 설계 단계에서 비교 모드가 한 태스크를 넘으면 회차·와이어 비교를 BR07로 분리하자고 허브에 제안한다 |
| Q6 | `scenarios.json`과 기존 `e2e/S-n.md`(YAML)의 관계 | 기존 규칙(`e2e.md`)과 두 형식이 공존하면 어느 쪽이 정본인지 흐려진다 | 추천: S-n.md는 계획(무엇을 할지), `scenarios.json`은 실행 기록·뷰어 자료로 둔다. 같은 시나리오 ID로 연결하고 소급 이전은 하지 않는다. owner 확인 |
| Q7 | 낡은 캡처 판정을 누가 계산하나 | BR05(표시)와 BR06(제안 규칙)에 겹친다 | 추천: BR03이 뷰어용 자료를 만들 때 스텝 코드 경로의 회차 이후 변경을 한 번 계산한다. BR05는 표시하고 BR06은 같은 값을 읽는다 |

## 근거 대조

허브가 전달한 전제를 현재 main(`430bd75`)에서 확인했다.

| 전제 | 판정 | 확인 위치 |
|---|---|---|
| 루트 log.jsonl에 새 행 종류를 넣으면 판독이 달라져 calls는 별도 원장을 쓴다 | 확인 | `docs/WORK-PROCESS.md:32` |
| stats/METRICS가 모르는 type을 견딘다 | 부분 확인 — 일반 판독(`readEvents`)은 모르는 type 행을 조용히 버린다. 팀 채택 프로젝트의 엄격 판독은 로그 전체를 거부한다. 쓰기도 `LOG_TYPES` 밖 type을 거부한다 | `src/project/event-log.ts:8`·`:28`·`:85`~`:88`, `src/project/team-input.ts:335`~`:350`, `src/project/team-metrics.ts:148` |
| "대표 태스크 범위가 달라질 수 있다" | 미확인 — 문서 문장만 있고 코드 경로는 찾지 않았다 | `docs/WORK-PROCESS.md:32` |
| 백로그 `dashboard/data.js`는 커밋된다 | 확인 — 추적 중이고 harness가 stage한다 | `git ls-files backlogs/dashboard`, `src/project/harness.ts:162`~`:168`, `docs/DASHBOARD.md:9` |
| `file://`에서 로컬 JSON `fetch`가 막혀 data.js가 필요하다 | [추정] — 코드는 script 태그 방식만 보여 주고 fetch 차단 근거는 없다 | `src/dashboard/backlog/page.html:2`, `app.js:3`, `docs/DASHBOARD.md:15` |
| stats의 소유 worktree 조회 재사용 | 확인 | `src/project/harness.ts:2245`, `src/cli.ts:826` |
| 기존 대시보드 자동 갱신 지점: backlog new/brief, project new/start/task/done/finish/merge | 확인 + 보충. 누락 지점: `rebaseOnto`의 충돌 재생성. `pace project log`와 `check`에는 재생성이 없다 | `src/cli.ts:1241`(backlog new·brief), `:723`(project new), `harness.ts:892`(start, `startProjectRaw`)·`:2211`(start worktree)·`:2216`(task)·`:2225`(done 성공)·`:1789`·`:1824`·`:1883`(finish)·`:2050`(merge)·`:1476`(rebase 충돌), `pace project log` `src/cli.ts:807`~`:809` |
| Orca는 `--help`만 확인됐다 | 낡음 — 저장소에 `eval --page`·`screenshot --page` 실사용 선례가 있다. `orca screenshot --help`에 `--page <id>`와 "이미지는 CSS 픽셀, x/y가 페이지 좌표와 같다"가 있다. 격리 프로필은 help만 확인 | `skills/pace-playbook-maker/tools/orca-adapter.mjs:51`·`:60`·`:61`, `orca tab profile create --help` |
| Orca 안 전체 검사는 `PACE_SKIP_BROWSER_E2E=1` | 확인 | `.pace/memory/orca-안-전체-검사는-브라우저-e2e-끔.md`, `test/playbook/driver-e2e.test.mjs:30` |
| 기존 대시보드가 이미 프로젝트 로그를 담는다 | 확인(새 발견) — `projects/**`의 `.jsonl`을 싣고 화면이 파싱한다. 현재 체크아웃 Git 인덱스 기준이다. 2026-11-27 이 초안을 넣은 뒤 `pace backlog refresh` 결과는 "1098개, 7999952바이트, 제외 1294개"로 텍스트 상한 8MB에 닿았다. 파일 크기는 HEAD 8,841,047바이트에서 현재 8,845,932바이트로 약 4.9KB만 늘었다. 이 초안(시안 HTML 약 63KB 포함)이 들어가면서 다른 파일이 밀려났을 수 있다. HEAD 시점에도 상한 근처였을 것으로 보지만, HEAD의 텍스트 바이트 수는 다시 재지 않았다([추정]). 프로젝트 자료를 같은 data.js에 더하면 다른 파일이 빠진다 | `src/project/dashboard.ts:90`·`:122`, `core.js:56`, refresh 출력, `git show HEAD:backlogs/dashboard/data.js \| wc -c` |
| PROJECT.md에 미결 절이 있다 | 낡음 — 템플릿에 `## 미결`이 없다(가정 A3) | `templates/project/PROJECT.md` 절 목록 |
| 민감 경로 | 확인 — `src/boot.ts`(BR06), `harness.ts` new·done·merge·finish·start(BR01 → D27 뒤 BR08), `src/agent/call-hook.ts`(BR08, D27 뒤 추가), 셸 실행·캡처(BR04, 플레이북 도구 행과 같은 성격으로 새 행 제안) | `docs/SECURITY.md:17`·`:20`·`:21`·`:26`, call-hook `:16`(2026-11-28 확인) |
| fin-link 템플릿은 HTML에 JSON 내장 | 확인 | `fin-link/docs/templates/e2e-scenario-timeline.html:47`·`:97` |

## 백로그 간 점검

| 대상 | 관계 | 처리 |
|---|---|---|
| 백로그 대시보드(P003, `docs/DASHBOARD.md`) | 같은 생성기(`src/project/dashboard.ts`)·공용 자산·잠금·생성 지점을 쓴다. 기존 data.js가 프로젝트 로그를 이미 싣는다 | BR01이 기존 생성기·잠금을, BR08이 기존 생성 지점을 재사용하고(D27), 백로그 data.js의 커밋·stage 정책은 바꾸지 않는다(D13) |
| 참여 소통 원장(P009·P011, `docs/HANDOFF.md`) | 요청 묶음·도달 판정(`collectHandoffs` `src/project/handoff-report.ts:99`, 도달 `:301`~`:302`), 중계 표시 `relayOf`(`docs/HANDOFF.md:33`), 사건 형식 `ProjectEvent`(`src/project/event-log.ts:12`~`:18`)가 이미 있다 | BR07 설계가 다시 쓸지 확장할지 정해 기능이 겹치지 않게 한다(D24) |
| BL261116_01 플레이북 생성기 | Orca 호출 어댑터·요소 좌표·가림 처리 선례가 있다 | BR04가 호출 방식을 참고한다. 설치 스킬 폴더의 `.mjs`를 `src/`가 직접 import하지 않는다(설치 경계) — 재사용 방식은 BR04 설계에서 정한다 |
| BL261125_01 문제 해결 전문가(P014, 완료) | 호출 원장 `calls/log.jsonl`과 판독기 | BR01이 `readAgentCalls`를 재사용한다. 선행은 충족됐다(병합 완료) |
| BL261125_02 pace-team(P012)·팀 측정 | 루트 log.jsonl 엄격 판독 | D12(별도 원장)로 영향 없음 |
| BL261118_02 허브 PM main 직접 프로젝트 하네스 정비(대기) | 같은 `harness.ts` finish 경로를 고친다. 변경 집합에서 빼는 하네스 소유 파일 목록에 "대시보드 자료"가 있다(그 BACKLOG 공통 계약 2) | D13으로 자료·제안 파일이 Git 밖이라 그 목록에 더할 필요가 없다. 두 백로그의 `harness.ts` 변경은 직렬로 둔다 |
| BL261124_01 검사 동시 실행 안정화와 선택 검사 지도(대기) | `.pace/test-map.json` 단위 확장(그 BR02)과 게이트의 브라우저 E2E 범위 보존(그 결정·기록 2026-11-24 01:00) | BR04의 실제 Orca 시험은 그 백로그가 정한 게이트 브라우저 E2E 규칙을 따른다. test-map 단위 추가는 같은 파일이라 착수 시 허브가 병합 순서를 다시 대조한다(아래 BL261125_01 변경 기반 행) |
| BL261124_02 읽기 전용 실행 경계(대기) | 겹침 없음(daemon·`pace agent`) | — |
| 미추적 `backlogs/BL261125_01_변경_기반_검사_범위와_검사_선언_다중_명령/` | finish 경로(`harness.ts`)를 고칠 수 있다. 검사 선언 파서(그 범위 A)와 변경 기반 규칙 표 후보(`.pace/test-map.json` 확장 또는 `.pace/check-rules.json`, 그 범위 B :28)가 이 백로그 BR01·BR03·BR04·BR08의 test-map 단위 추가와 같은 선언을 쓴다 | **착수 시 허브 책임**: 이 백로그 `pace project new --from` 직전에 허브가 BL261125_01(변경 기반)·BL261124_01의 상태를 다시 대조한다. 어느 쪽이 먼저 병합됐는지, 검사 선언·test-map 형식이 바뀌었는지 확인하고, 이 백로그가 쓸 선언 기준과 병합 순서를 PROJECT.md 결정에 남긴다 |
| 미추적 `backlogs/BL261125_02_사전_검토_기준_재정의/` | 겹침 없음 | — |
| 백로그 번호 중복 | `BL261125_01`·`BL261125_02` 접두가 두 폴더씩 있다(완료 2·미추적 2). `pace backlog brief BL261125_01`처럼 앞부분만 쓰면 모호해진다 | 이 백로그 범위 밖 — 허브에 보고만 한다 |
| `.pace/test-map.json` | 새 소스(`pace e2e`, 프로젝트 대시보드 생성기)의 검사 단위가 없다 | BR01·BR03·BR04·BR08 완료 기준에 단위 등록을 넣는다 |

## BR 분량 비교

| BR | 종류 | 바꿀 경로(예상) | 민감 경로 | 새 명령·도구 | 시험 | 완료 기준 수 | 평가 |
|---|---|---|---|---|---|---|---|
| BR01 | 코드 + 문서 | 생성기 1~2(수집·게시 분리), 공유 잠금 분리(`dashboard.ts`), `cli.ts` 수동 명령, `DASHBOARD.md`(계약·도출 규칙·원본 표) | 설계에서 확정(기존 경로 재사용이면 없음) | 수동 재생성 명령(기존 refresh 확장 또는 새 명령은 설계) | 단위(도출·총량·계약·수동 게시 실패·수동 겹침·worktree 실행·git 한도 경로) | 9 | 보통 |
| BR02 | 화면 + 문서 | `src/dashboard/` 새 화면 2~3, 공용 `src/dashboard/backlog/style.css` | 아니오 | 없음 | 단위(core 함수)·실측 캡처 | 11 | 보통 |
| BR03 | 코드 + 문서 | 새 명령·형식 검사·자료 생성, 새 E2E 문서, `e2e.md` | 설계에서 확정 | `pace e2e record` | 단위 | 6 | 큼 |
| BR04 | 코드 + 문서 | 캡처 모듈 1~2, E2E 문서, `SECURITY.md` 행 | 예(셸·캡처) | `pace e2e capture` | 가짜 실행기 단위 + 필수 실측 | 7 | 보통 |
| BR05 | 화면 + 문서 | 뷰어 화면 2~3, 공용 `src/dashboard/backlog/style.css`, record 뒤 재생성 연결, E2E 문서 | 아니오 | 없음 | 단위·실측 캡처 | 11 | 큼(D16) |
| BR06 | 코드 + 문서 | 규칙 모듈 1, `boot.ts`, `DASHBOARD.md`, 통합 관찰 생성 규칙 적용 | 예(`boot.ts`) | 없음 | 단위 + boot 0 종료 회귀 + 생성 규칙 시나리오(E2E) | 5 | 보통 |
| BR07 | 설계 + 코드 + 문서 | 설계 문서 1, `cli.ts`·`event-log.ts`(·`handoff-report.ts` 재사용 여부는 설계), `harness.ts:687` 지침, `coordinator.md`·`WORK-PROCESS.md`·`HANDOFF.md` 안내, 기존 질문·답 시험 | 예(`harness.ts` 지침 문구 — 설계에서 `docs/SECURITY.md` 대조) | `project log` 동작 변경 | 단위·CLI | 5 | 보통(설계 결과로 재평가) |
| BR08 | 설계 + 코드 + 문서 | 설계 문서 1, 원본 표 행의 기록 함수(`event-log.ts`·`agent-calls.ts`·`metrics-report.ts`·`backlog.ts`·`handoff-store.ts`·`harness.ts`), `cli.ts` 명령 끝 재생성, `call-hook.ts` 한도, `metrics.ts` git 한도, `DASHBOARD.md` 갱신 절 | 예(`harness.ts`·`backlog.ts`·`call-hook.ts`, 순번 파일 정리는 `fsutil.ts` 행 대조) | 없음(기존 기록 명령 동작 보강) | 단위(원본 표 행별)·동시 실행 반복·실패 주입·지연 주입 | 9 | 큼(경로 수·민감 경로 3. 설계 결과로 재평가) |

- 문서와 민감 경로 코드가 같은 BR에 있다(BR04·BR06·BR07·BR08, BR01은 설계에서 확정). 문서는 그 코드의 구성 요소 문서(`docs/README.md` 문서 표의 적용 범위)라서 코드와 함께 바뀌어야 맞다. 따로 떼지 않는다 — D10.
- 질문·답 추적을 BR07로 떼어(D24) BR01이 보통 크기로 돌아왔다. BR07은 설계 우선이라 설계 결과가 한 태스크를 넘으면 그때 분할을 허브에 제안한다.
- P017 T01 구현 전 검토 R1~R4에서 BR01의 blocking이 기록 뒤 갱신 장치(잠금·순번·시간 한도·실패 복구·D22 경계)에 몰려 BR08로 뗐다(D27). BR01은 자료 쪽만 남아 보통이다. BR08은 원본 행마다 쓰기 지점이 흩어져 있어 크다. 설계 우선이라 설계 결과가 한 태스크를 넘으면 그때 분할을 허브에 제안한다.
- BR06은 통합 관찰을 단계 나열 대신 생성 규칙(D23)으로 갖고 상세 시험을 프로젝트 E2E 시나리오로 넘겨 보통 크기로 돌아왔다. BR03·BR05는 여전히 크다. BR05는 D16대로 분할 후보를 남긴다. BR03은 형식·명령·자료 생성이 한 계약이라 나누면 경계 계약이 두 번 생긴다.

## 범위 밖·후속

- 대시보드 주기 자동 갱신 — 메모리 idea `프로젝트-대시보드-주기-자동-갱신`
- 모델 호출로 만든 문장형 제안 — 메모리 idea `자비스-문장형-제안`
- 마감 위험 제안 — 메모리 idea `마감-위험-제안`
- fin-link E2E 문서·템플릿의 PACE 형식 이전과 P035·P039 결과물 변환 — fin-link 저장소의 별도 작업(D8)
- 병합 뒤 실사용 확인(owner가 실제 프로젝트로 대시보드·뷰어 사용) — 마감 기준 밖, 병합 뒤 메모리 todo

## 진행 기록

| 날짜 | 내용 |
|---|---|
| 2026-11-27 | 수집: owner 요청 원문, fin-link E2E 표준·템플릿·선례(P032·P035·P039) 검토, 디자인 캔버스 시안(Main·E2E) owner 확인 |
| 2026-11-27 | 목적·범위 확정: 한 저장소의 P### 프로젝트 대시보드 + PACE 공통 E2E 기록·뷰어, 대시보드와 연결 |
| 2026-11-27 | 질문 1~4 결정 단계 완료 — owner 결정 D1~D9(범위 P### 단위, 이벤트 재생성 + 새로고침 버튼, `pace e2e record` + `scenarios.json`, 뷰어 UX, `pace e2e capture` + Orca 비율 좌표 마커, 규칙 기반 제안·boot 파일 읽기, 마감 위험 제외, 범위 밖 후속, 런타임 의존성 없음). 질문 번호와 결정의 대응은 허브 기록을 따른다 |
| 2026-11-27 | 브리프 구성 BR01~BR06 승인. 기획자 초안 작성 — 근거 대조·백로그 간 점검·분량 비교, 미결 Q1~Q7 허브 반환 |
| 2026-11-27 | 독립 검토 1회차(Codex, 교차) fail blocking 7·should_fix 2 → 허브 결정 D12~D19(미결 Q1~Q3·Q5~Q7과 Q4 계산 방식 해소)와 지적 F1~F9 반영. 남은 미결: Q4 N 값(owner 답 대기) |
| 2026-11-27 | 독립 검토 2회차(예산 2/2 소진): F2·F3·F4·F7 해소, 남은 blocking F1·F5·F6·F10·F11 → 허브 구조 진단에 따라 통합 관측의 실행 환경·시점과 질문 닫힘 판정·갱신 경로를 명시. 남은 미결: Q4 N 값 |
| 2026-11-27 | Q4 해소(owner 결정): 시간 기준 없이 경과 시간 항상 표시(D19 교체), 기록 단계 식별자 강제(D20, BR01 범위). 남은 미결 없음 |
| 2026-11-27 | 독립 검토 3회차(Codex, owner 승인 공동 검토): F1·F5·F6·F10 해소, 남은 blocking F11·F12·should_fix F13 → 모두 반영(전달 흐름 ID 하나 유지, 원장 답 전·후 관측, 전송 영수증 재생성) |
| 2026-11-28 | 문제 해결자 진단(원인 층: 기획 — 설계가 필요한 하위 체계를 나열 문장으로 확정, 지적 재현문을 완료 기준에 옮겨 적음) → owner 안 1 승인("1") → 다시 쓰기: 갱신 불변식(D21)·경계 선언(D22)·통합 관찰 생성 규칙(D23)·BR07 분리(D24). 다음 단계는 전체 독립 검토 1회 |
| 2026-11-28 | R4 fail → 문제 해결자 재진단 → owner D22 재정의(재생성 때 반영) → 수정 |
| 2026-11-28 | R5 fail(F15) → 상위 근본 검토 → D23 정의 단일화·묶음 A·B 적용 |
| 2026-11-28 | owner 결정 반영: Canvas 디자인 키트 basic-kit 1.4.0·Canvas v8(D25), 구현 기준 A — 구성은 Canvas, 모양은 키트 토큰 밝은 모드 값(D26). BR02·BR05 화면 문장을 D26 참조로 바꾸고 토큰 사용·Canvas 대조·기존 백로그 화면 비회귀 완료 기준 추가. plan.json 미결 Q-3('대기' 수 단위) 추가 |
| 2026-11-28 | P017 T01 구현 전 검토 R1~R4 fail·공동 시도 2회 소진 → owner 결정 "BR01 둘로 나누기"(D27). `pace backlog brief`로 BR08 기록 뒤 자동 갱신(설계 우선) 생성, BR01을 자료·수동 재생성으로 축소, BR05·BR06·BR07 선행에 BR08 추가, 착수 순서 BR01 → BR08 → BR03 → (BR02 ∥ BR04 ∥ BR07) → BR05 → BR06 |

## 결정·기록

<!-- 작성일시는 로컬 시각 YYYY-MM-DD HH:mm(프로젝트 결정·진행 메모와 같은 형식), 아래에 한 줄씩 덧붙인다. 끝난 백로그에는 브리프를 덧붙이지 않는다. 새 묶음은 새 백로그로 만든다. -->

| 작성일시 | 내용 |
|---|---|
| 2026-11-27 13:02 | 백로그 생성(`pace backlog new`, 브리프 6개 `pace backlog brief`) — owner 결정 D1~D10, 시안 `docs/mock/` 복사. 근거 대조에서 고친 전제: 루트 log 새 type은 엄격 판독이 거부(Q1), Orca `eval`·`screenshot --page` 선례 있음, `pace project log`·`check`에는 재생성 없음, PROJECT.md에 미결 절 없음(A3), 기존 data.js가 프로젝트 jsonl을 이미 실음 |
| 2026-11-27 13:14 | 허브 결정(decision-rights A 전부 비해당 — 목표·범위 유지, 구조·검증 강화): Q1 별도 원장(D12), Q2 Git 밖 자료·진입 HTML만 커밋(D13), Q3 선택 키·빈 상태·채움 소유(D14), Q5 유지(D16), Q6·Q7(D15), Q4 계산 방식 = 결과 파일 due + SC01·boot 같은 시각 비교(D19), N 값만 owner 미결 |
| 2026-11-27 13:14 | 독립 검토 1회차(Codex, cross: true) fail — blocking 7·should_fix 2, 전부 반영(이월 0). F1 `project log`·`check` 재생성을 BR01 필수 범위로 + 새로고침 1회 반영 관측. F2·F7 **승인 선행 변경**: BR05 ← BR01·BR02·BR03, BR06 ← BR01·BR02·BR03·BR04·BR05 — 사유: BR05는 BR01 계약에 쓰고 BR02 타일에서 열리며, BR06은 SC01 표시와 통합 관측(D18)을 판정해야 하는데 승인 선행만으로는 생산자·소비자가 없는 상태로 BR이 닫힐 수 있었다. 허브 지시(BR06 ← BR01·BR02·BR03)에 BR04·BR05를 기획자가 더함(통합 관측이 실제 capture·뷰어를 씀 — 허브 확인 요청). BR04 ↔ BR05 순환은 capture를 BR03 기록 경로로만 쓰게 해 피함(D15). 조건부 연결 검증을 필수로 바꿈. F3 stats 대조 전제 삭제 → BR01에 사건 순서 도출 규칙, 총량 같고 순서 다른 두 픽스처. F4 BR03 기대 와이어 출처 필드, BR05 와이어 없음 표시·실제 캡처 재사용 금지. F5 BR06 열린 질문 판정 표. F6 D19로 해소, BR06에 기한 직전·직후 검사. F8 착수 시 허브가 BL261125_01(변경 기반)·BL261124_01과 선언·병합 순서 재대조. F9 BR04 실측 필수, 폴백 기록만으로 완료 불가 |
| 2026-11-27 13:21 | 독립 검토 2회차(Codex) — F2·F3·F4·F7 해소, 남은 blocking F1·F5·F6·F10·F11. 검토 예산 2/2 소진. **구조 진단 2026-11-27(허브)**: 남은 지적은 (a) 통합 관측의 실행 환경·시점, (b) 질문 '닫힘' 판정과 그 갱신 경로 두 곳에 몰려 있고, 목표·범위 변경 없이 계약 명시로 고칠 수 있다(A-1 비해당). D17 선행 확장(BR06 ← BR01~BR05)은 허브가 수용했다. 반영 내용과 사유는 아래와 같다. **F10**: "모든 BR 병합 뒤" 표현을 지웠다. 관측은 BR06 완료 전·finish 전에 프로젝트 worktree 코드로, 임시 PACE_HOME·임시 시험 저장소의 미병합 worktree 합성 프로젝트에서 한다. 관측과 병합의 순환을 끊기 위해서다. **F1**: BR06 통합 관측에 질문·답변·check 실패 각각 뒤 새로고침 1회로 칸반·간트 변화를 확인하는 단계를 넣었다. BR01은 자료 diff만으로 통과할 수 있었기 때문이다. **F5**: 전달 성공(owner_delivery)은 질문을 닫지 않고, answer 또는 유효한 decision_reply만 닫는다. 판정 표와 시험을 고쳤다. 전달과 답은 다른 상태이기 때문이다. **F11**: `pace team handoff record`(decision_reply 기록 경로, `src/team/handoff-cli.ts:43`~`:47`)를 BR01 재생성 지점에 넣고, 원장에만 답한 뒤 새로고침·boot에서 제안이 사라지는 시험을 넣었다. 판정이 읽는 원장 갱신에 재생성이 없었기 때문이다. **F6**: N은 owner 답 대기를 유지한다. 시험은 설정 N 주입으로 하고, 미설정 기본 동작은 답 뒤 허브가 확정한다 |
| 2026-11-27 13:57 | owner 답(Q4 해소, 허브 전달): "답 없는 질문은 시간 기준(N) 없이 경과 시간과 함께 항상 표시한다. 대상은 진행 중(미마감) 프로젝트에서 요청 ID로 연결된 질문만. ID 없는 과거 기록은 '연결 확인 안 됨' 라벨만. 그리고 기록 단계에서 ID를 강제한다: `pace project log --type question`은 PACE가 requestId를 자동 발급해 출력하고(명시 --request-id도 허용), `--type answer`(및 escalation 응답에 해당하는 경우)는 --request-id 없으면 거부한다." 반영: D19를 due·N 방식에서 경과 표시로 교체했다. D20(식별자 강제)을 새로 두고 BR01 범위·완료 기준에 넣었다. BR06의 기한 직전·직후 시험을 경과·정렬·대상·라벨 시험으로 바꿨다. BR02의 기한 표시를 경과 표시로 바꿨다. 이로써 F6이 해소됐다. 기획자 판단(허브 확인 요청): escalation 기록에도 question과 같은 자동 발급을 적용한다 |
| 2026-11-27 21:46 | 독립 검토 3회차(Codex, owner 승인 공동 검토) — F1·F5·F6·F10 해소, 남은 blocking F11·F12, should_fix F13. 허브 판정: 셋 다 합의 동작의 구현·검증 보완(A-1 비해당), 모두 수용(이월 0). **F12**(ID 갈라짐): 작업자 질문 → 허브 전달 → 답 흐름(`coordinator.md:62`~`:67`)에서 전달 question이 새 ID를 받으면 원질문이 영영 닫히지 않는다. 그래서 원질문 ID를 전달·중계·답·`decision_reply`가 이어 쓰고, 전달 question은 `--request-id <원ID>` 필수(새 발급 없음)로 정했다. `coordinator.md` 예시·`harness.ts:687` 지침 갱신과 ID 하나·답 뒤 열린 질문 0 시험을 BR01에 넣었다. BR06에는 같은 흐름의 제안 검사를 넣었다. **F11**: 원장 답 시험을 전·후 관측으로 바꿨다. 같은 `requestId`가 대시보드·boot 상위에 보이는 것을 먼저 확인하고, `decision_reply`만 실제 명령으로 기록한 뒤, 새로고침 1회와 다음 boot에서 사라지는지 본다. 제거만 보면 처음부터 안 보였던 경우와 구별되지 않기 때문이다. **F13**: 사람 경로 전송 영수증 기록(`handoff send`·`receipt`, `src/team/handoff-cli.ts:37`~`:41`, `handoff-delivery.ts:32`~`:41`)을 BR01 재생성 지점에 넣고, BR06에 "전달 미확인 → 전달됨" 라벨 반영 시험을 넣었다. 라벨이 읽는 원장 갱신에 재생성이 없었기 때문이다 |
| 2026-11-28 07:14 | **다시 쓰기(문제 해결자 안 1, owner 승인 "1" — [원문](evidence/owner-decision-2026-11-28-rewrite-plan1.md), 사본 scratchpad/BL261127_01-backup-pre-rewrite)**. 진단(pace-troubleshooter): 원인은 기획 층이다. 설계가 필요한 하위 체계(질문·답 추적, 파생 자료 갱신 시점)를 BR01·BR06의 나열 문장으로 확정하려 했고, 검토 지적의 재현 문장을 완료 기준으로 옮겨 적어 회차마다 새 빈칸이 생겼다. 그래서 지적 문장을 덧붙이지 않고 구조를 바꿨다. **I류(갱신 시점)**: D21 갱신 불변식 + BR01 원본 표(원본·쓰는 명령·함수·연결 지점, main 코드 위치 확인)로 대체했다. 시점별 나열을 지웠다. **경계**: D22 PACE 밖 변경 반영 시점과 데이터 기준 시각 표시(A-1 owner 승인). **III류(통합 관찰)**: D23 생성 규칙(원본 × 기록 경로 × 화면·boot × 전·후)으로 바꾸고 상세 시험은 프로젝트 E2E 시나리오로 넘겼다(이관 목록 BR06). D18은 실행 조건으로 흡수했다. **II류(질문·답)**: BR07(설계 우선) 분리 D24. BR01의 식별자 강제 구현 문장과 "전달 질문 원ID 필수" 모순은 BR07 설계 결정으로 넘겼다. BR06 판정 표는 BR07로 옮기고 BR06은 계약 키만 읽는다. D19·D20은 결과 요구로 남겼다. 선행: BR07 ← BR01, BR06 ← BR01·BR02·BR03·BR04·BR05·BR07 |
| 2026-11-28 11:24 | R4(공동 2/2) fail — blocking F14·F15·F16([검토 기록](review-records/R4.json)). 문제 해결자 재진단: 원인은 승인 문장의 "새로고침" 낱말이 모호했던 것이다. 수동 재생성 명령의 뜻이 화면 버튼의 뜻으로 옮겨졌다. owner 결정 "1"([원문](evidence/owner-decision-2026-11-28-d22-regeneration.md)). 반영은 정해진 범위만 했고 새 장치는 넣지 않았다. **F14**: D22를 다시 정의했다. 재생성은 (a) 기록 명령 뒤와 (b) 수동 재생성 명령 두 가지뿐이고, 버튼과 읽기 전용 명령은 재생성이 아니다. 재생성 범위는 저장소 단위다. 같은 구절을 되풀이하던 곳(BR01·BR02·BR06·BR07)은 "D22"만 가리키게 바꿨다. BR01 범위·원본 표·완료 기준에 수동 재생성 명령을 넣었다(`pace backlog refresh`와의 관계는 설계). **F15**: BR06 셀을 두 유형으로 나눴다. 기록 셀은 기존 규칙 그대로다. 경계 셀은 전 관찰 → 밖 변경 → 새로고침만(이전 값·기준 시각 유지, 음성) → 수동 재생성 → 새로고침(새 값·기준 시각) 순서다. 이관 항목 7은 경계 셀로 만든다. **F16**: 백업본의 "기대 열·구간은 관측 전에 BR01 규칙으로 미리 적어 둔다"를 복원하고 모든 셀로 넓혔다. 기대값 출처: 칸반·간트는 BR01, 답 대기·라벨은 BR07, 나머지 제안은 BR06. 이관 항목 2는 "기대 열·구간과 일치"로 바꿨다. 딸린 수정: boot도 결과 파일의 데이터 기준 시각을 읽어 보인다(D6과 충돌 없음 — 파일만 읽음). 이번에 넣지 않은 세 가지(원본 표 대 생성기 입력 대조, TASK.md 행, REVIEW-LOG 판독)는 BR01 설계 항목에 한 줄씩만 남겼다 |
| 2026-11-28 11:41 | R5 수정 확인 fail(F15만 남음) → 상위 근본 검토([근거](evidence/upper-review-2026-11-28-r5.md), 허브 판단: A-1·A-3 비해당). 원인: D23만 정본 선언 없이 BR06과 같은 셀 규칙을 두 곳에 적었고, R4 수정이 BR06만 고쳐 D23에 옛 기록 셀 절차 문장이 남았다. 적용: **D23 정의 단일화**(D23은 셀 유형 두 가지만 밝히고, 절차와 기대값 사전 고정은 BR06 "통합 관찰 생성 규칙(D23 정의 정본)" 한 곳에 둠). **묶음 A**(BR06): 절 제목에 정본 표시, PACE 밖 행의 기록 경로 자리를 "PACE 밖 변경 + 수동 재생성(D22 (b))"로, 값 목록을 "예시"로(calls 원장·METRICS.md는 KPI·로그 분석에 쓰임), 증거를 관찰 단계별로(경계 셀 3단계 음성 관찰 포함). **묶음 B**: E2E 원본의 재생성 연결 주체를 D14에 맞춤(D21·BR01 범위에 예외 구절, BR01 원본 표 시험에서 E2E 행은 BR05 소관), 관련·순서 이유 구절을 `src/cli.ts` 최상위 분기(`:208`~`:240`)로 정정. 낡은 규모 표 정정(BR01 새 명령 칸, 완료 기준 수를 실제 개수로: BR01 7·BR02 7·BR04 7·BR05 9). **알고 남김**(이중 기재지만 내용이 같음): 실행 조건(D18 :93·D23 :98·BR06 실행 조건 절), D19·D20과 BR07 결과 요구, 경과 시간 계산(BR02 경과 표시·BR06 boot 전달) |
| 2026-11-28 19:30 | owner 결정 반영(허브 전달): 디자인 키트 basic-kit 1.4.0과 Q-K1=A — 키트 밖 기본 프레임 영역, 최종 Canvas v8(D25, [원문](evidence/owner-decision-2026-11-28-design-kit.md)). 구현 기준 질문 "A. 키트 토큰을 모양 기준으로 / B. 시안과 기존 style.css를 기준으로"에 owner "A로 하고, 프로젝트를 진행해줘"(D26, [원문](evidence/owner-decision-2026-11-28-implementation-basis.md)). D26 세부 해석은 허브 판단이다. 밝은 모드 값만 옮기고 어두운 모드 전환은 범위 밖(idea, 허브 등록). 글꼴 계열 토큰은 제외한다. 새 화면 규칙만 변수를 쓰고 공용 style.css의 기존 백로그 화면 규칙은 바꾸지 않는다. 의미 대응 원칙을 두고 색 대응표는 BR02 설계 산출물로 했다. 한정 독립 확인 fail(blocking 1 B1 어두운 모드 과잉 해석, S1~S4·N1~N2)을 반영해 BR02·BR05 완료 기준과 plan.json Q-3를 고쳤다 |
| 2026-11-28 22:13 | **BR01 분할**(owner A-1 답 "BR01 둘로 나누기", [원문](evidence/owner-decision-2026-11-28-br01-split.md)) → D27. 계기: P017 T01 R4 blocking 7 대부분이 기록 뒤 갱신 장치 영역이고 자료 기준(T-4~T-7)은 R1~R4 동안 유지. BR08(T08, 설계 우선, 선례 BR07)을 만들고 BR01의 D21 연결·행별 시험·실패 격리·시간 한도를 옮겼다. 실패 경계 정의는 BR08 한 곳에 둔다. 원본 표는 BR01 소유를 유지하고 D21의 "연결 위치는 BR01 설계"만 BR08로 정합했다. P017 T01 분할 경계표의 애매 귀속 13건은 허브 지시대로 정했다: 수동 재생성끼리의 잠금·첫 생성·되돌리기·게시는 BR01, 잠금 기한·순번 값·비교는 BR08. 계약의 게시 순번 자리는 BR01이 예약한다. D22 토큰 예외를 BR01 계약(토큰 집계 시각)과 수동 재생성 기준에 반영했다. BR08 설계 입력은 공동 시도 2 진단 Q1~Q4와 R4 F1~F7이고 링크만 두었다(P017 worktree, 병합 전). R4 지적별 귀속은 BR08 설계 입력 절에 한 줄로 둔다 |
