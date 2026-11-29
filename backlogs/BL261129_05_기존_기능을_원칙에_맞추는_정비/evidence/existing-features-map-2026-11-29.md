<!-- 허브가 조사 담당에게 맡긴 읽기 전용 조사의 보고 원문(2026-11-29). 허브가 숫자를 다시 계산해 검증하지는 않았다. 분류 (가)(나)(다)는 조사 담당의 것이고, 재활용·고침·제거의 결정은 BACKLOG.md에 있다. -->

# PACE 기존 기능 지도 (리모델링 전 조사)

기준 커밋은 `f39a3fd`이고, 경로는 모두 `/Volumes/Data/AiStudio/workspace/pace/` 기준 상대 경로다. 조사 도중 HEAD가 `0c4bc61`에서 `f39a3fd`로 움직였다. 정의 일곱 문장은 그대로이고, `docs/PRINCIPLES.md`에 "Remodeling PACE" 절이 생겼다(142줄).

- **흔적 표기**: 건수는 `P017/P018/P019` 순서다. P015·P016은 태스크 없는 작은 프로젝트라 `gate`·`finish` 사건만 있다(2행, 5행).
- **분류 규칙**: (가)는 흔적이 있고 원칙과 어긋나는 문장을 찾지 못한 것, (나)는 흔적이 있으나 PRINCIPLES 문장과 다른 것, (다)는 산출물이 0이거나 P019에서 0인 것이다. 겹치면 둘 다 적었다.
- **조사 방식**: 검토 장치와 팀 장치의 코드는 하위 조사 둘에 맡겼고, 핵심 지점은 직접 다시 읽었다. 직접 확인하지 못한 것은 "미확인"으로 적었다.

## 1. 기능 지도

| # | 장치 | 하는 일 | 있는 곳 | 코드/테스트 줄 | 흔적 (P017/P018/P019) | 분류 |
|---|---|---|---|---|---|---|
| 1 | 프로젝트 수명주기 명령 | 번호·폴더·worktree·상태·병합 | `pace project new·start·task·check·done·finish·merge·list`, `src/project/harness.ts` | 2,473 / 3,590 | `gate` 19/13/13, `task_start`·`task_done` 3/3/3, `merge` 1/1/2 | (가) |
| 2 | 워크트리 안 검사의 알림 전환 | check·done·커밋 훅이 절차·형식 지적을 알림으로 내고 경로 안전만 막음 | `harness.ts:1477-1587`, `:780-794`, `metrics.ts:32-41` | #1에 포함 | check 실패 10/4/3. 사건의 `notices` 키는 0/0/0 | (가), 알림 로그 흔적 없음 |
| 3 | 한 장 시작 지시 | 워크트리 PM에게 목표·완료 정의·선·한도·로그를 줌 | `harness.ts:701-715` (`workerSpec`) | 15줄 | P019 `tasks/T02…/evidence/one-page-run.md` 1건 | (가) |
| 4 | 문(finish) | 전체 검사 → 반영 → 기계 검사 → 병합 대기 | `harness.ts:1780-2126` | 약 350줄 | finish 실패 2/1/3 (contract·rebase·security·command) | (나) 순서와 추가 차단, 표 3의 정의 3 |
| 5 | 사건 로그 | 결정·질문·답·검토·note를 한 줄씩 기록 | `pace project log`, `src/project/event-log.ts`, `projects/P###/log.jsonl` | 180 / 234 | 160/175/112행. `note` 0/16/26 (P019는 역할 이름을 붙인 자기 기록) | (가) |
| 6 | 호출 로그 | 에이전트 호출 시도마다 모델·시간·토큰 한 행 | `agent-calls.ts`, `team-calls.ts`, `agent/call-hook.ts`, `call-context.ts`, `calls/log.jsonl` | 743 / 876 | 41/50/30행. native 0/0/17(전부 status unknown), manual 0/0/1, `definition` 0/0/11 | (가), 빈 곳은 정의 5 |
| 7 | 지표 | 시간·대기·토큰·게이트 실패 집계 | `pace project stats`, `metrics*.ts`, `tokens.ts`, `review-metrics.ts`, `METRICS.md` | 1,069 / 657 | 5개 프로젝트 모두 `METRICS.md`. P019에 "태스크 밖 −215.9분", "질의 대기 164.3분" | (가) |
| 8 | 독립 교차 검토와 요청문 | 다른 제공자의 읽기 전용 검토, 구조화 판정 | `pace agent verify`, `agent/verify.ts`, `verify-cli.ts`, `structured-review.ts`, `review-criteria.ts` | 1,285 / 987 | verify 호출 27/20/7. P019 판정은 fail 7, pass 0 | 쓰임. 요청문은 (나): "접근의 위험·누락을 본다"(`verify.ts:107`), 12항목(`structured-review.ts:9-20`) ↔ PRINCIPLES "essential functions" |
| 9 | 검토 원장 | 판정·호출·형식 행과 원문 기록 | `review-log.ts`, `REVIEW-LOG.jsonl`, `review-records/R*.json` | 306 / 1,035 | 기록 27/20/7 | (가) |
| 10 | 검토 횟수 예산 | 단계별 판정 2회·호출 4회, 넘으면 호출 거부(종료 16) | `review-budget.ts:9-11`, `review-admission.ts`, `verify-cli.ts:330-338` | 195 / #9에 포함 | 소진 기록 `REVIEW-ESCALATION-*.json` 6/3/0 | (나)+(다): Current state가 "review-round budgets"를 거명 |
| 11 | 검토 후속 원장과 상위 검토 사다리 | 소진 뒤 공동·예외 요청·한정 확인·상위 검토 상태 계산 | `pace agent review-note`, `review-followup.ts`, `review-recovery.ts`, `REVIEW-FOLLOWUPS.jsonl` | 768 / 694 | 39/24/0행 | (나)+(다): PRINCIPLES "Stopping endless loops"는 PM이 넷 중 하나를 고름 |
| 12 | 사전 검토 기록과 표지 | 원장의 판정을 `PRE-REVIEW.json`으로 옮기고 check가 대조 | `pace agent review-pre`, `agent/review-pre.ts`, `project/pre-review.ts`, `templates/project/TASK.md:5-6` | 523 / 231 | 3/3/3. P019는 3건 모두 1회 fail 뒤 waiver | (나): Current state "review pass before implementation". 코드는 알림 |
| 13 | 사전 검토 허가 범위 | pass가 허가한 파일·TASK 줄 밖 변경을 지적 | `review-permission.ts`, `harness.ts:1283-1345` | 148 + 63 | `REVIEW-APPLIED.json` 0/0/0. "permission" 문자열이 든 기록은 2/7/1파일 | (나): Current state "permitted-file lists". 범위 밖은 알림 |
| 14 | 외부 검토 넘김 | 외부 도구용 검토 입력 고정과 결과 등록 | `pace agent review-hand`·`review-record`, `review-hand.ts` | 315 / 654 | `H-*.json` 0/0/0, 외부 출처 기록 0 | (다) |
| 15 | 반복 신호 | 연속 fail·같은 위치 반복을 권고로 출력 | `review-signals.ts` | 95 / 79 | 표준 출력뿐이라 미확인 | 미확인 |
| 16 | 팀 원본과 역할 동기화 | 원본 7개에서 Claude·Codex 생성물을 만들고 차이 5종 판정 | `pace team new·list·sync`, `team/model.ts`·`store.ts`·`sync.ts`, `.pace/team/agents/` | 305 / 452 | 생성물 14개가 11-29 21:45 갱신 | (가) |
| 17 | 역할 적재 점검 | 읽기 전용 세션에 고정 4질문 | `pace team verify`, `team/verify.ts`, `.pace/team/verify/` | 154 / 228 | 4건(11-25 2건, 11-28 2건), 11-29 개정 뒤 0건. 현재 원본 지문과 일치 0건(하위 조사 보고, 직접 미확인) | (다) |
| 18 | 필수 역할 요건 | 필수 역할 표지, 요건 BP 12개와 TS 22개 | `.pace/team/required-roles.json`, `team-metrics.ts:42-70`, `skills/pace-team/references/required-roles.md` | 약 30줄 / 문서 80 | METRICS에 "필수 역할 비참여 … 기록 부족" 2행씩. 요건 ID의 기계 검사는 없음 | 쓰임(측정 분류에만) |
| 19 | 작업자 역할 지정 | `--role`이나 PROJECT 머리로 PM 역할을 정하고, `project new`가 lead를 자동 기입 | `team/worker-role.ts`, `harness.ts:530,863` | 167 / 819 | start 사건의 `role` 0/1/1 | (가) |
| 20 | 역할을 붙인 호출 | 정의 본문과 등급 model·effort를 호출에 실음 | `--call-agent`, `agent/call-context.ts:90-127` | 168 / 433 | 구성원 이름 행 0/50/29, `definition` 0/0/11 | (가) |
| 21 | 공유 자원 잠금 | 등록 자원의 동시 사용을 직렬화 | `pace team lock·unlock·status`, `team/resource*.ts` | 553 / 347 | `.pace/team/resources.md`가 없어 등록 자원 0. 상태는 git 공용 디렉터리와 `PACE_HOME`에 써서 저장소에서 확인 불가 | (다) |
| 22 | 참여 소통 원장 | 위임·승인·종결 머리만 커밋, 원문은 로컬 | `pace team handoff` 8개 명령, `team/handoff-*.ts`, `project/handoff-*.ts`, `docs/HANDOFF.md` | 1,111 / 561 / 문서 108 | `handoffs.jsonl`이 전 프로젝트에 0. `requestId` 0/0/0. METRICS에 "소통 종류: {}" | (다). finish는 원문 노출 검사를 매번 돌림(`harness.ts:1853,1865`) |
| 23 | 팀 측정 | 손작업·개입·역할별 참여 집계 | `team-metrics.ts`, `team-input.ts`, `docs/TEAM-METRICS.md` | #24와 합쳐 1,722 / 4,260 / 문서 202 | P018·P019 모두 손작업 9행 "uncollected", 역할 7개 "미확인". `TEAM-MEASUREMENT.json` 0 | (다): 산출은 있으나 값이 수집되지 않음 |
| 24 | 팀 회고 영수증 | 형식이 정해진 회고와 영수증이 없으면 finish 실패 | `team-retrospective.ts:155-211`, `harness.ts:1854,2068`, `TEAM-RETROSPECTIVE.json` | #23에 포함 | 0/1/1, 영수증 0/12/3 | (나): 문이 막는 목록 밖. "Look back … without a format" |
| 25 | 팀 마감 영수증과 승인 SHA | 검사한 부모·tree를 고정하고 merge가 대조 | `team-finish.ts`, `TEAM-FINISH.json`, `merge --yes --commit` | 225 | 0/1/1 | (가) |
| 26 | 팀 비교 | 전후 JSON 비교 보고 | `pace project compare-team`, `team-comparison.ts` | 234 | 파일을 쓰지 않음. 문서 언급 0 | (다) |
| 27 | 메모리와 부트 주입 | 한 파일 한 항목, 종류별 주입 | `pace memory`, `src/memory/memory.ts`, `src/boot.ts` | 541+305 / 439+563 | `.pace/memory` 68건(issue 17, idea 37, todo 7, rule 5). `status.md` 커밋 11-28 이후 12건 | (가) |
| 28 | 브레인과 브레인 행 검사 | 긴 지식 검색·기록, finish가 브레인 행을 알림 | `pace brain`, `project/brain.ts`, `harness.ts:1677-1694` | 738 / 386 | `log.md` update 140, query 5(전체 기간). PROJECT의 `- 브레인:` 줄은 P015·P019만 1 | (가). search 흔적은 드묾 |
| 29 | 정본 반영 표 검사 | 바꿀 정본 목록과 diff를 대조해 알림 | `harness.ts:1697-1729,1960-1968` | 약 50줄 | 알림이 로그에 남지 않아 미확인 | 미확인 |
| 30 | 백로그와 현황판 | BL·BR 생성, `data.js` 재생성 | `pace backlog`, `project/backlog.ts`, `dashboard*.ts` | 697 / 1,273 | `backlogs/dashboard/data.js` 8.8MB, 11-28 이후 39커밋 | (가). 충돌은 정의 6 |
| 31 | 변경 기반 검사 선택 | 변경에 걸린 단위만 검사 | `pace test changed·file·unit·all`, `src/test-runner/`, `.pace/test-map.json` | 402 / 863 | 로그를 쓰지 않아 실행 산출물 없음. 문서 언급은 P015~19에 11파일(P019 4) | 실행 여부 미확인 |
| 32 | 실행기와 체인 | -p·ACP 호출, 한도 시 폴백 | `pace agent run·setup`, `agent/p-executor.ts`·`acp-executor.ts`·`chain.ts` 외 | 2,444 / 2,009 | route p 14/30/5. chain 0/0/0, acp 0/0/0 | p는 (가), 체인·ACP는 (다) |
| 33 | 비밀 검사 | 커밋될 파일의 비밀 원문 탐지 | `project/secrets.ts`, `scripts/secret-scan.ts` | 184 / 288 | P019 "finish: security" 실패 1 | (가) |

지시 문서 분량은 다음과 같다.

- `skills/pace-project-dev`: SKILL 95줄, references 20개 745줄
- `skills/pace-team`: 179줄
- 역할 원본 7개: 351줄
- `templates/project`: 225줄
- `docs/`: WORK-PROCESS 85, AGENT-CALL 64, TEAM 262, TEAM-METRICS 202, HANDOFF 108

## 2. 겹침

| # | 같은 일이나 같은 내용 | 위치 |
|---|---|---|
| 1 | 검토 원장이 태스크마다 두 곳 | 태스크 루트와 `evidence/`의 `REVIEW-LOG.jsonl`(`review-budget.ts:48-56`). P017~P019 각 태스크에 둘 다 있음 |
| 2 | 사전 판정이 세 곳 | `REVIEW-LOG.jsonl`, `review-records/R*.json`, `PRE-REVIEW.json`(원장에서 파생, `review-pre.ts:65-111`) |
| 3 | 반복 실패 체계가 둘 | 3연속 fail 사다리(`review-log.ts:20,222-239`, 태스크 밖 대상) ↔ 예산과 후속 사다리(#10·#11) |
| 4 | 경계·상태·흐름 질문이 세 벌 | TASK 양식 주석(`templates/project/TASK.md:27-33`), 사전 사실 질문 11개(`verify.ts:57-69`), 사후 12항목(`structured-review.ts:9-20`). 12항목 설명은 `reviewer.md`, `task-steps.md`, `decision-rights.md`, `docs/AGENT-CALL.md`에도 있음 |
| 5 | 검토 판정·건수가 세 곳 | 원장 ↔ 수동 `project log --type review` ↔ TASK-CLOSE `## 리뷰` 표. P019 `METRICS.md:73-77`이 "TASK-CLOSE 12/2/0 ↔ 로그 18/3/2"로 차이를 표시 |
| 6 | 결정 기록이 두 곳 | `log.jsonl`의 decision·change ↔ PROJECT.md 결정·진행 메모 표 자동 반영(`event-log.ts:159-`) |
| 7 | 회고가 네 곳 | PROJECT-CLOSE `## 회고` ↔ `TEAM-RETROSPECTIVE.json` ↔ 사건 로그 note 자기 기록 ↔ `backlogs/…/evidence/p019-lookback-2026-11-29.md` |
| 8 | 호출 측정이 세 곳 | `calls/log.jsonl` ↔ 원장의 call 행 ↔ `tokens.ts`의 호스트 세션 판독. 팀장 행 토큰에 하위 에이전트 몫이 겹친다고 `docs/WORK-PROCESS.md`(에이전트 호출 원장 절)가 적음 |
| 9 | 역할 공통 문단의 복제 | `templates/team/member.md:27-37` → 역할 원본 7개(같은 문장 5~9곳) → `.claude/agents`·`.codex/agents` 14개, `docs/TEAM.md` 예시 |
| 10 | 역할 정의 전달 경로가 넷 | `agent run --call-agent`(본문), `agent verify --call-agent`(본문을 요청 앞에), `project start`·`team verify`(경로와 지문만, `worker-role.ts:160-162`), 호스트 생성물(본문 복제, `sync.ts:15-25`) |
| 11 | owner에게 올릴 기준 | PRINCIPLES "What goes to the owner" 다섯 ↔ `decision-rights.md` A-1~A-5 ↔ 한 장(`harness.ts:712`) ↔ `member.md` 공통 문단 ↔ `templates/RULES.md:23` |
| 12 | 로그 기록법 | 한 장(`harness.ts:711`) ↔ `commands.md:32-35` ↔ `coordinator.md:89-90,118-139` ↔ `docs/WORK-PROCESS.md:25-26` |
| 13 | finish 동작 설명 | `finish.md:49` ↔ `SKILL.md:66` ↔ `commands.md:27-30` ↔ `docs/WORK-PROCESS.md`(선언 명령 절) ↔ `docs/README.md:72-73` |
| 14 | 팀 문서 | `skills/pace-team/SKILL.md` ↔ `docs/TEAM.md` ↔ `docs/TEAM-METRICS.md`에 같은 내용 10쌍(sync·verify·start --role·비참여 3분류·회고 등, 하위 조사 보고) |
| 15 | 백로그 형식과 상태 전환 | `backlog-format.md` ↔ `references/backlog.md` ↔ `docs/WORK-PROCESS.md`(백로그 상태 전환) ↔ `document-shape.md` 표 |
| 16 | 사용법 문자열이 두 벌 | `cli.ts:167-168` ↔ `verify-cli.ts:29-30`. review-note는 내용이 달라 `--confirm`·`--upper-review`·`--upper-check`·`--contract-change`가 HELP에 없음 |
| 17 | 같은 문장이 네 곳 | "구현 후 reviewer는 예외로 1단계 없이…(Q1)": `docs/WORK-PROCESS.md`, `cross-verify.md`, `reviewer.md`, `tools.md` |

## 3. 정의 문장별 재활용 가능한 것과 어긋나는 것

| 정의 | 이미 있어 재활용할 수 있는 장치 | 정의와 어긋나거나, 정의가 채워지면 할 일이 없는 것 |
|---|---|---|
| 1 같은 말 | 한 장(`harness.ts:701-715`). `SKILL.md:53`의 "시작 지시가 먼저" 문장. 명령·위치만 담은 `commands.md`, `tools.md`. 역할 7개의 "항상" 문장과 자기 기록 지시(P019 커밋 `fb8df4e`). 링크·크기 검사(`test/project-dev-skill.test.ts`) | 아래 "정의 1의 어긋남" 목록 |
| 2 역할 메모리 | 메모리 저장소와 쓰기 가드(`memory.ts:149`), 길이 한도(`:89`), 범위 표(`:24-38`). 본문을 싣는 지점 둘(`call-context.ts:117-127`, `sync.ts:15-18`). 차이 판정(`sync.ts:9`). 재료로 P019 note 26건과 `TEAM-RETROSPECTIVE.json`의 `definitionChanges` | 아래 "정의 2의 빈 곳" 목록 |
| 3 문은 워크트리에서 | 전체 검사 단계(HEAD와 입력 지문 불변 확인, `harness.ts:1803-1815`). `rebaseOnto`. 기계 검사 단계(`:2040-2053`). 검사한 부모·tree를 고정하는 `TEAM-FINISH.json`과 merge의 대조(`team-finish.ts:203-222`). ff 전용 병합과 조상 확인(`:2176`). 선언 라벨(`docs/README.md:72-76`) | 아래 "정의 3의 어긋남" 목록 |
| 4 실패하지 않고 로그에 남음 | 알림 분리(`harness.ts:1581-1586`). 수와 분류 기록(`metrics.ts:32-41`). throw도 gate 사건으로 남기는 래퍼(`harness.ts:2397-2420`) | 아래 "정의 4의 빈 곳" 목록 |
| 5 호출 로그와 병합 실행자 | 원장 형식과 병합 판독(`agent-calls.ts`). Claude 훅 3종(`call-hook.ts:84-122`, `setup/install.ts:622-633`). done이 native 빈 행을 채움(`team-calls.ts`, P019 17행). `pace agent call-id --host codex`(`call-hook.ts:145-148`)와 `project log --type agent_call`(`cli.ts:794-800`). 사건의 `by` 값 cli·agent·coordinator·user(`event-log.ts:10`) | 아래 "정의 5의 빈 곳" 목록 |
| 6 충돌을 사람이 풀지 않음 | 목차 2종과 `data.js` 충돌의 자동 재생성(`harness.ts:1627,1639-1649`). `pace backlog refresh`. 한 파일 한 항목 구조 | 아래 "정의 6의 빈 곳" 목록 |
| 7 부트 주입 내용 | 종류별 주입 방식이 표 한 곳(`memory.ts:24-38`). idea는 이미 건수만 주입. 열린 항목 정렬 지점(`:461-463`). 예산 축소(`boot.ts:23-25,113-117`). done 이력 | 아래 "정의 7의 어긋남" 목록 |

### 정의 1의 어긋남
- `SKILL.md:58`은 "pass(blocking 0)이거나 waiver일 때만 구현"이라 하고, 한 장(`harness.ts:709`)은 "한 번 받는다, 지적 0건은 목표가 아니다"라고 한다.
- `SKILL.md:61`은 "check 통과 → done"이라 하지만 코드는 알림만 낸다.
- 예산·사다리 절차가 `task-steps.md:11,15-19`, `reviewer.md:42-99`, `coordinator.md:94-108`, `decision-rights.md` B에 남아 있다.
- 양식이 "done 금지"(`TASK-CLOSE.md:13`), "finish 금지·실패"(`PROJECT-CLOSE.md:9,48`)라고 하지만 코드는 알림이다(`harness.ts:1944`).
- 역할 `pace-reviewer.md`는 구현 후 "테스트의 검출력"을 본다고 하고, 요청문은 "검출력은 tester"라고 한다(`structured-review.ts:72`).
- 병합 승인 주체가 다르다. `AGENTS.md:22`, `boot.ts:203`, `cli.ts:786`, `harness.ts:707`은 사람 승인 뒤 병합이라 하고, PRINCIPLES는 owner가 push를 정한다고 한다.

### 정의 2의 빈 곳
- 역할 메모리를 저장하거나 싣는 코드가 없다(`src/team`, `call-context.ts`, `memory.ts`에서 team·role 참조 0).
- start와 `team verify` 경로는 본문을 싣지 않아, 원본 파일 밖의 내용은 전달되지 않는다.
- 지문이 원본 파일의 해시다(`model.ts:109`).
- 규칙 15건 상한은 거부가 아니라 제안이다(`memory.ts:46,455`).
- 공통 문단은 만들 때 복사되고, 파서가 6절과 고정 문장을 강제한다(`model.ts:23-24,103-109`).
- 차이 5종에 "PACE 쪽 공통 부분이 바뀜"이 없다.

### 정의 3의 어긋남
- 전체 검사가 반영보다 앞이다(`harness.ts:1801`, `1835→1839`, `1987→2037`).
- finish 시점에 main이 앞서 있으면 합친 작업본에서는 기계 검사(`npm run typecheck`)만 돈다. PM이 미리 반영해 rebase가 건너뛰면(`:1636`) 합친 작업본에서 전체 검사가 돈 셈이 된다.
- main 직접 프로젝트의 finish는 main에서 검사와 보안 검사를 돌린다(`:1783,1982-1988`). P016(브랜치 main)에 gate 3건이 있다.
- 문이 전체 검사·비밀·보안 외에 막는 것: 태스크 상태와 태그 커밋(`:1886,1895`), BR 상태 일치(`:1914-1927`), 미커밋 변경(`:1972`), 팀 회고 영수증(`:1854,2068`), 소통 원문 노출(`:1853,1865`).
- merge는 검사를 돌리지 않지만 main에 "병합 완료" 커밋을 만든다(`:2244-2268`).

### 정의 4의 빈 곳
- done이 백로그 문서 형식으로 throw하는 곳이 9곳이다(`harness.ts:1102-1135`). TASK.md나 표 행이 없을 때도 throw한다(`:1083,1095`).
- 커밋 훅의 check는 로그를 쓰지 않는다(`:2433`).
- `pace agent verify`가 종료 16(예산·결정 대기, `verify-cli.ts:330-338`)과 종료 2(diff 아닌 사후 대상 `:313-316`, 같은 해시 fail 재요청 `:349-351`)로 호출을 거부한다.
- 사건의 `notices` 키가 P017~P019에 0건이다. P019 check 실패 3건의 원인은 직접 확인하지 못했고, 로그 note에는 "설치본(옛 하네스) 게이트"라고 적혀 있다.

### 정의 5의 빈 곳
- 훅은 호스트가 claude일 때만 기록한다(`call-hook.ts:139-142`). Codex 호스트는 수동 입력이다.
- P017~P019에 Codex 호스트의 native 행이 0이다. 워크트리 PM은 세 프로젝트 모두 Claude였다.
- merge 사건은 `by: "cli"`, 문구 "merge: 사용자 승인"으로 고정이다(`harness.ts:2256`).
- P019 native 17행은 status가 unknown이고 15행은 태스크가 비어 있다.
- P019 팀 측정은 pace-implementer를 "미사용 검토 후보"로 적었는데 호출 로그에는 15행이 있다. 원인은 미확인이다(`team-metrics.ts:16`은 호출 원장을 읽는다).

### 정의 6의 빈 곳
- 자동 해소는 finish 안의 rebase 두 곳에서만 돈다(`harness.ts:1839,2037`). `.gitattributes`에 병합 드라이버가 없다. `SKILL.md:66`은 PM이 먼저 직접 반영하라고 한다.
- `status.md`는 자동 해소 대상이 아니다(`:1641-1642`).
- `SKILL.md:79`가 워크트리 PM에게 진행 상황 갱신과 커밋을 지시하고, 허브도 main에서 갱신한다.
- `references/backlog.md:27`이 태스크 커밋에 `data.js`를 넣으라고 지시한다.
- "finish: rebase" 실패가 P017과 P019에 1건씩 있다.

### 정의 7의 어긋남
- 주입 순서가 진행 상황 → 규칙 → 이슈 → 할 일 → 메모 → 아이디어다(`memory.ts:31-36`).
- 이슈 17건이 목록으로 주입된다.
- 보안 우선 정렬이나 표지가 없다. 정렬 키는 오래됨·마감·생성이다.
- 사용자 사실(`user`)은 프로필 범위에만 있다(`memory.ts:26`).
- 첫 응답 지침이 "열린 이슈"를 보라고 한다(`boot.ts:142`).
- `templates/RULES.md:5`와 `skills/pace-memory/SKILL.md:39-41`이 issue·note·idea를 프로젝트 메모리 종류로 적는다.

## 4. 허브가 모를 것 같은 기존 기능

1. **팀 측정 경로가 자동으로 켜진다.** 커밋된 팀에 lead가 하나면 `project new`가 역할 줄을 채우고(`worker-role.ts:101-118`), start가 `teamMetricsVersion: 1`을 기록한다(`harness.ts:2404`). 그 뒤 finish는 팀 회고 영수증 없이 통과하지 못한다(`team-contract.ts:29-31`, `harness.ts:1854`).
2. **알림 전환은 `pace project` 명령에만 적용됐다.** `pace agent verify`와 `review-hand`는 워크트리 안에서도 예산 소진·같은 해시 재요청·diff 아닌 대상에 종료 16이나 2로 호출을 거부한다.
3. **TASK 양식의 표지 두 줄이 사전 검토 알림의 스위치다.** `- 사전 검토: v1`과 `- TASK 형식: v2`(`templates/project/TASK.md:5-6`)가 없고 `PRE-REVIEW.json`도 없으면 `reviewIssues`는 빈 목록을 돌려준다(`pre-review.ts:269`).
4. **역할 파서가 6절과 "실행 전 대조" 고정 문장을 강제한다.** sync·verify·`--call-agent`·start·팀 측정이 모두 같은 파서를 쓴다(`model.ts:23-24,103-109`). 고정 문장이 없는 원본은 이 다섯 경로에서 모두 읽기 실패다.
5. **역할 정의를 무엇을 왜 바꿨는지 적는 칸이 이미 있다.** `TEAM-RETROSPECTIVE.json`의 `definitionChanges`이고 P018에 1건, P019에 3건이 있다. 형식과 영수증이 강제된다. HELP에 없는 명령으로는 `pace agent call-hook`과 `call-id --host claude|codex`가 있다(`cli.ts:989`).

## 직접 확인하지 못한 것

- 호스트(Claude·Codex)가 생성물을 실제로 어떻게 적재하는지.
- `pace test changed`와 `pace worker`의 실사용. 둘 다 저장소에 산출물을 남기지 않는다.
- `required-roles.json` 형식 오류가 finish에서 실패 보고로 정리되는지 throw로 나가는지.
- 검토 반복 신호(#15)의 사용 여부.
