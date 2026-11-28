HANDOFF: 허브 PM | BL261125_04 착수 전 검토 결과와 결정 요청 | 아래 근거

# 판정: 수정 뒤 착수

목표는 owner 원문과 맞다. 다만 백로그가 적은 "바꿀 곳"대로(`verify.ts` task 프롬프트만) 고치면 현재 main에서는 pass가 나올 수 없고, 판정 코드를 건드리면 진행 중·기존 검토 기록이 깨질 수 있다. 백로그를 아래 blocking 5건만큼 고친 뒤 착수하기를 권한다.

읽기 전용으로 수행했고 저장소 파일은 고치지 않았다. 실험 스크립트 하나만 scratchpad에 두었다: `/private/tmp/claude-501/-Volumes-Data-AIStudio-workspace-pace/3006aa7e-268f-41e6-be43-1b49c7c63884/scratchpad/bl04/replay.ts`

## 독립성 고지

- P019 T01의 진단 네 건(r2, joint2, slot 1, slot 2)은 나와 같은 역할 유형이 썼다. slot 2는 이 백로그의 정리를 권했으므로, 나는 같은 유형이 지지한 안을 검토하는 셈이다.
- 그래서 slot 2 결론을 가설로 놓고 R1~R6 기록에서 직접 다시 셌다. detection blocking 3·3·4·3·3·3은 내 집계와 일치한다.
- slot 2 자신의 표는 관측이 닫힌 기준(T-2·T-4·T-6·T-7·T-8·T-9)이 같은 관문에서 1~2회 만에 통과했음을 보인다. 사전 검토 질문은 기여 원인이고, P019의 주원인(계약 귀속)은 이 백로그로 없어지지 않는다.
- 아래 표본 분류는 내 한 번의 읽기다. 새 프롬프트로 독립 검토자를 다시 돌린 결과가 아니다.

## 1. 목표와 상위 목적, 표본 대조

**목표 정합: 맞다.** fin-link 근거는 원문으로 확인했다.
- fin-link P032 T02 원장: R1~R20 fail, 새 기준을 넣은 R21~R23 fail, R24 pass.
- R21~R23의 blocking은 사업장 범위·위탁운영 선택 칸 같은 업무 결정뿐이고 구현 세부 blocking은 0이다. 백로그 `BACKLOG.md:56`의 서술과 일치한다.

**P019 R1~R6 대입(지적 46건, 도구 인정 blocking 34건):**

| 부류 | 건수 | 새 기준에서 |
|---|---|---|
| detection blocking | 19 | 내려간다. 18건이 "이런 결함 구현도 통과" 꼴이고 R4 F4만 "옳은 구현이 실패하는 시험" 꼴이다 |
| 합의 결정 대조 (R1 F1 METRICS 입력 제외, R1 F2 선행 제한) | 2 | 1번으로 blocking 유지 |
| 판정 불가 (R4 F7 순번 자리 계약 없음, R1 F7 일부) | 2 | 2번으로 blocking 유지 |
| scope blocking 11건 + 도구가 이미 note로 내린 design 9건 | 20 | 백로그 문구로는 갈리지 않는다. "잠금 순서 같은 구현 방식"(비-blocking)과 4·5번 사이 경계에 있다 |

**잠금 삭제 지적은 "남는다"고 단정할 수 없다. 꼴에 따라 갈린다.**
- **기준이 없던 꼴은 4번으로 남는다.** R1 F4(추적·사용자 `data.js`를 덮음)와 R5 F3의 추적 파일 부분이 여기다. 당시 T-3은 "미추적 사용자 파일"만 적었다.
- **기준이 생긴 뒤의 기제 논박은 4번으로 막히지 않는다.** R4 F3과 R6 F3(죽은 PID·inode·내용은 소유 증명이 아님)이 여기다. T-3 셋째 줄에 안전 기준이 이미 있다. 5번의 "큰 구조 위험"으로 읽으면 다시 blocking이 될 수 있는데, 백로그에 둘을 가르는 규칙이 없다.
- **같은 부류가 category 선택만으로 갈린 실측이 있다.** R2 F5·R3 F5는 `scope`+`data_loss`로 도구 인정 blocking이었고, R1 F4·R4 F3·R5 F3·R6 F3은 `design`이라 note였다.

## 2. 현재 main 코드와의 정합

**낡은 위치와 실제 위치**

| 백로그 원인 | 지금 위치 | 비고 |
|---|---|---|
| 1 검출력 문장 (`verify.ts:54`) | `src/agent/verify.ts:104` | 첫 검토 분기에만 있다. R2~R6은 재검토라 `:95-98`을 탔고 이 문장을 받지 않았다 |
| 2 "빠진 것은?" | `verify.ts:124` | `reviewStage`가 없을 때만 나온다. 프로젝트 태스크는 `structured-review.ts`의 질문을 받는다 |
| 3 "계획 단계의 경계 사례는…" 문장 | 없음 | `reviewer.md`에서 d4159d8(P013/T08)로 지워졌다 |
| 4 재검토 "새 결함" | `verify.ts:97`, `:134` | 한정 확인 focus는 `verify-cli.ts:385-389` |
| 5 blocking 정의 | `verify.ts:129` | |

재검토에서 검출력을 묻게 만든 실제 자리는 `src/agent/structured-review.ts`다: `:39` 질문, `:43` detection, `:78` 기준 관측("시험이 그 조건의 실패를 잡는지"), `:148`, `:160`. 백로그 "바꿀 곳"에 이 파일이 없다.

**프롬프트만 고치면 안 된다(실행으로 확인).** R1~R6 원문을 main의 `assessStructuredReview`에 넣고 변형했다.

| 변형 | R5·R6 판정 |
|---|---|
| 그대로 | fail — 원장과 같다 |
| detection blocking을 should_fix로 | unknown — 기준 absent가 남는다 |
| 거기에 기준을 모두 present로 | pass (허가 블록 요건은 이 변형에서 제외했다) |
| `detection` 키를 없앴다고 가정 | unknown — 기록 판독 불가 |

- pass는 blocking 0과 모든 기준 `present`가 함께 필요하다(`structured-review.ts:291-292`).
- `present`의 뜻(`:78`)을 "판정 가능 + 시험 하나 이상 연결"로 바꾸지 않으면 검토자는 계속 absent를 낸다. R6 F3은 이미 note인데도 T-3이 absent였다.
- R1~R4는 detection을 내려도 fail이다(scope blocking이 남는다).

**기존 기록 호환이 설계 제약이다.** 도구는 저장된 원문을 현재 규칙으로 다시 계산해 원장 판정과 다르면 거부한다.
- 자리: `verify-cli.ts:153-156`, `review-pre.ts:54-55`, `src/project/pre-review.ts:233-234`·`:280-281`, `review-metrics.ts:202-203`, `review-followup.ts:256`·`:333`·`:520`·`:554`.
- `assessFinding`에 강등을 넣거나 category 키를 지우면 옛 fail 기록의 판정이 바뀐다. P019 T01의 R6 기준점 재검토와 다른 저장소의 PRE-REVIEW 생성이 막힌다.
- 문구 변경과 키 추가는 안전하다. 코드로 강제하려면 기록에서 규칙 판을 가려야 한다. 선례는 `isBundleItems`(`structured-review.ts:24`)다.

**5번 기준은 코드와 충돌한다.** `design`은 질문 밖이라 항상 note다(`structured-review.ts:73`, `:204-208`). `reviewer.md:21`도 "구현 방식 의견은 질문 밖 note"다. 5번을 blocking으로 두려면 pre 질문에 키를 더해야 한다. "더 나은 구조가 있는가"는 원인 2가 문제 삼은 열린 질문과 같은 꼴이기도 하다.

**원격 P017과의 관계**
- 겹침(이미 있음): "접근은 핵심 한두 줄"(`task-steps.md:5`, `templates/project/TASK.md:53`), 구현 방식 note(`reviewer.md:21`), 덧붙이기 금지(`decision-rights.md:25`), "적히지 않은 위험을 예측하지 않는다"(`verify.ts:71`).
- 유지할 것: reviewer 줄·사실 질문 11개·breadth(`verify.ts:54-73`)는 새 기준과 충돌하지 않는다. 오히려 약화의 안전판이다.
- 고칠 것: `reviewer.md:21` "시험이 실패를 검출하는 조건", `.pace/team/agents/pace-reviewer.md:18` "테스트의 검출력".

**예산과 상위 검토.** 회차 한도는 2다(`review-budget.ts:9`). fin-link는 새 기준에서도 3회 fail 뒤 pass였으므로 성공 지표는 회차 수가 아니라 "구현 세부 blocking 0"이어야 한다.

## 3. 약화 위험

**받는 곳이 있는 부류**
- 약한 시험: tester 4번 검출력과 3번 기준 충족성(`tester.md:20-21`)이 받는다.
- 동시성·잠금·부분 실패: RC-1~4(`structured-review.ts:17-20`)가 받는다.
- reviewer 호출 보장: 삭제·영속 쓰기·잠금이 있으면 사실 질문이 `필요`를 강제한다(`verify.ts:58`·`:71`).

**구멍**
1. **내려간 지적이 아무에게도 닿지 않는다.** `handoff: "implementation_review"`(`structured-review.ts:205`)는 소비하는 코드가 없다. 구현 후 reviewer는 TASK와 diff만 받고(`verify.ts:88`), should_fix는 TASK에 반영하지 않는다(`decision-rights.md:25`). 남는 경로는 PM이 TASK-CLOSE "남긴 것"에 적는 것뿐이다(`task-steps.md:17`).
2. **소유하지 않은 기존 파일의 삭제·덮어쓰기를 묻는 항목이 12항목에 없다.** 가장 가까운 RB-2·RC-3도 직접 묻지 않는다. tester는 기준 문장이 덮을 때만 잡는다.
3. **기준 자체의 결함은 사전 검토만 잡는다**(`reviewer.md:28`이 이미 인정). 새 기준 1·2·4가 이 몫을 유지해야 한다.
4. **4번의 안전 목록이 fin-link 업무용이다**("확정 데이터·데이터 범위"). PACE의 주 위험인 데이터 손실·되돌리기 어려운 행동이 빠졌다. 현행 `verify.ts:130`과 `structured-review.ts:83`에는 있다.

## 4. 빠진 것, 낡은 전제, 형식

- **근거가 구조화 판정 이전 것이다.** fin-link R21~R24는 pace-review 블록과 필수 기준이 없는 옛 형식이다. 구조화 판정은 11-26(78d9423, 48a94a3)에 들어왔다. purpose에 기준을 넣는 그 경로는 지금 main에서 pass를 만들지 못한다.
- **목표 절에 기제와 파일:줄이 있다**(`BACKLOG.md:13-19`). d82d530이 넣은 `backlog.md` 규칙("목표 절은 결과·비용·위험만")과 어긋나고, 고칠 때마다 A-1이 된다.
- **완료 기준과 브리프가 없다.** 코드·호환·문서·팀 정의·설치가 걸려 있어 태스크 없는 작은 프로젝트로는 맞지 않는다.
- **"덧대지 말고 다시 쓰라는 안내"가 범위에 없다**(`BACKLOG.md:56`의 남은 약점). 일부는 `decision-rights.md:25`가 이미 덮는다.
- **검증 표본.** fin-link는 읽기 전용이고 구조화 기록이 없어 분류 대조용으로만 쓸 수 있다. P019 R1~R6은 구조화 기록이라 회귀 fixture로 바로 쓸 수 있다(위 실행이 그 증거). 다만 P019는 미병합 worktree이므로 원문은 사본으로 옮겨 써야 한다.
- **문구를 고정한 테스트:** `test/agent-verify.test.ts:112`, `test/agent-structured-review.test.ts:19`·`:478`, `test/helpers.ts:196`, `test/project-dev-skill.test.ts:128`.
- **P019 T01 적용 절차가 필요하다.** `pace`는 설치본(`~/.pace/bin/pace`)이라 main 병합과 `scripts/install.sh` 뒤에만 반영된다. T01은 `upper_recheck` slot 2이고 계약 지문이 이미 바뀌어 있다(`REVIEW-ESCALATION-pre.json`의 `contract`와 `current_contract`가 다름). 이 상태 자체는 조사하지 않았다.

## 5. 지적

**blocking (착수 전 백로그 수정)**

| # | 위치 | 문제 | 고칠 방향 |
|---|---|---|---|
| B1 | `BACKLOG.md:35` | 바꿀 곳에 `structured-review.ts`가 없고 재검토 분기가 빠졌다 | `:39`·`:43`·`:78`·`:148`·`:160`, `verify.ts:95-98`·`:129`·`:134`, `verify-cli.ts:385-389`를 범위에 넣고 줄 번호 갱신 |
| B2 | `BACKLOG.md:23-28` | `present`의 뜻과 5번의 category 자리가 정해지지 않아 pass 경로가 없다 | 기준 상태 정의와 4·5번이 놓일 키·impact 규칙을 범위에 명시 |
| B3 | 범위 전체 | 기존 기록 재계산 호환 요건이 없다 | "기존 pre 기록의 재계산 판정 불변"을 완료 기준으로. 방식(문구+추가 키만 / 규칙 판 구분)은 BR 설계로 |
| B4 | `BACKLOG.md:27-30` | 4·5번과 "구현 방식" 사이 경계 규칙이 없고 안전 목록이 fin-link 전용이다 | 목록을 일반화하고, 기준 누락은 blocking·기제 논박은 구현 후로 가르는 규칙 추가. 5번은 "목적·기준·안전을 지킬 수 없게 하는 구조"로 한정 |
| B5 | `BACKLOG.md:38` | "구현 후는 그대로"라 내려간 지적의 인계 경로와 삭제 대상 소유 항목 구멍이 남는다 | 인계 경로를 범위에 추가. 12항목 보강 여부는 결정 요청 |

**should_fix**
- 목표 절에서 원인 1~5를 설계·근거 절로 옮기고, 원인 3을 "해소됨(d4159d8)"으로 정정한다.
- 착수 근거에 "구조화 판정 이전 근거"임을 명시한다.
- 성공 지표를 회차 수가 아니라 구현 세부 blocking 0으로 둔다.
- 이미 반영된 항목(접근 짧게, 덧붙이기 금지)은 범위에서 "확인만"으로 줄인다.
- `pace-reviewer` 팀 원본과 호스트 동기화, `docs/README.md` 버전 줄, 재설치를 범위에 넣는다.

## 6. 착수한다면 권하는 구성

**브리프 2개**
- **BR01 사전 검토 질문과 기준 상태 재정의(코드):** 프롬프트 문구(첫 검토·재검토·한정 확인), `present` 정의, 4·5번 자리, 호환, 단위 테스트, P019 R1~R6 재판독 fixture.
- **BR02 문서·템플릿·역할 정렬과 인계 경로:** `reviewer.md`·`task-steps.md`·TASK 템플릿·팀 정의, 내려간 지적의 구현 후 전달, 실제 태스크 운영 대조.

**기준 초안**

| # | 기준 |
|---|---|
| P-1 | 사전 검토의 첫 검토·재검토·한정 확인 프롬프트가 blocking 사유를 다섯 기준으로 한정하고 비-blocking 목록을 담는다 |
| P-2 | 기준 상태 `present`가 "판정 가능 + 시험 하나 이상 연결"로 요청되고, 검출력 보강 사유로 absent를 요구하지 않는다 |
| P-3 | P019 T01 R1~R6과 기존 pass 기록 fixture를 새 코드로 재계산한 판정이 원장과 같다 |
| P-4 | 같은 안전 부류가 category 선택으로 blocking과 note로 갈리지 않는다 (R2 F5와 R6 F3 대조 fixture) |
| P-5 | 새 프롬프트로 P019 표본을 실제 교차 검토 1회 이상 돌린 결과에서 구현 세부 blocking이 0이다 |
| P-6 | 사전 검토에서 내려간 지적이 구현 후 tester나 reviewer 입력에 닿는 경로가 문서와 도구에 있다 |
| P-7 | 문서·템플릿·팀 정의·설치본이 같은 기준을 말하고 `npm run check`가 통과한다 |
| P-8 | 실제 태스크 1~2개의 운영 결과(회차, 지적 부류)가 기록된다 |

## 결정 요청 (결정 주체: owner, 허브가 전달)

11-25 승인은 fin-link에서 시험한 다섯 기준 문구에 대한 것이다. 아래는 그 범위를 넘고 A-3(독립 검토 약화)에 해당한다.

1. **`present` 재정의.** 필수 증거 요건이 낮아진다. 선택지: (가) 재정의한다 (나) 그대로 두고 검출력 absent는 A-3 건별 처리. 추천은 (가)다. (나)는 프롬프트를 고쳐도 unknown에서 멈춘다.
2. **기제 수준의 데이터 손실 지적.** 선택지: (가) 기준이 있으면 구현 후로 넘긴다 (나) 영향이 `data_loss`·`irreversible`이고 TASK에 적힌 경로로 재현되면 사전에서도 막는다. 추천은 (나)에 구멍 2 보강을 함께 하는 것이다. 되돌릴 수 없는 삭제는 구현 뒤 발견 비용이 크고, P019에서 slot 1이 같은 삭제를 실행으로 재현했다.
3. **P019 T01 적용.** 선택지: (가) 병합·재설치 뒤 새 기준으로 재개 (나) 지금 계약 변경 경로로 먼저 끝낸다. 판단 자료가 부족해 추천을 보류한다. T01의 현재 에스컬레이션 상태를 허브가 확인해야 한다.

## 검증 계획

- **해소 관측:** P-3 fixture 재계산 일치. P-5에서 detection 꼴 blocking 0이고 R5·R6 표본이 pass 또는 업무·안전 기준 blocking만 남는다.
- **음성 대조:** 기준이 빠진 표본(R1 F4 당시 스냅숏)은 새 기준에서도 blocking이어야 한다. `생략`인데 삭제가 있는 TASK는 계속 blocking이어야 한다.
- **실패 시 다음 수:** P-5에서 구현 세부 blocking이 다시 나오면 문구가 아니라 판정 코드 강제(규칙 판 구분)로 간다. 경계 부류가 다시 갈리면 결정 요청 2를 다시 올린다.

## 남은 불확실성

- 새 문구로 codex가 실제로 `present`를 주는지는 실행하지 않았다(추정).
- 20건 경계 부류의 분류는 내 읽기다.
- P019 T01의 현재 TASK(00:31 수정본)와 에스컬레이션 진행은 확인하지 않았다.
- fin-link v5~v24 원문은 표본으로 읽지 않았다(원장과 R21~R24만 확인).

## 참조 경로

- `/Volumes/Data/AIStudio/workspace/pace/backlogs/BL261125_04_사전_검토_기준_재정의/BACKLOG.md`
- `/Volumes/Data/AIStudio/workspace/pace/src/agent/structured-review.ts`
- `/Volumes/Data/AIStudio/workspace/pace/src/agent/verify.ts`
- `/Volumes/Data/AIStudio/workspace/pace/src/agent/verify-cli.ts`
- `/Volumes/Data/AIStudio/workspace/pace.wt/P019/projects/P019_261128_프로젝트_대시보드와_E2E_시나리오_뷰어/tasks/T01_대시보드_데이터_생성/review-records/` (R1~R6.json)
- `/Volumes/Data/StoreLinkStudio/fin-link/projects/P032_261125_세금계산서_발행·입금_요청_구현/tasks/` (T02의 REVIEW-LOG.jsonl, prereview-purpose-v26.md)
