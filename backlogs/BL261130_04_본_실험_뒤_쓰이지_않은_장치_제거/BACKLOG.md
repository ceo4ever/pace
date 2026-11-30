# BL261130_04 본 실험 뒤 쓰이지 않은 장치 제거

- 상태: 완료
- 작성: 2026-11-30
- 프로젝트 기준 경로: projects/

<!-- 개발 업무의 예시 형식. 형식·추적 정본: pace-project-dev의 references/document-shape.md. -->

## 목표

본 실험 결과를 보고 지우기로 한 장치 넷을 지운다. 검토 횟수 예산과 후속 사다리, 사전 검토 기록과 허가 범위, 팀 측정, 역할 적재 점검이다. 지울 때 그 테스트와 문서·스킬·양식의 언급도 같이 지운다. 문(finish·merge)이 지키던 것과 검토 호출 자체는 그대로 둔다.

- **상위 목적**: [원칙](../../docs/PRINCIPLES.md)의 최소 하네스. 도구는 되돌릴 수 없는 일만 막는다. 이미 있는 것은 재활용하거나 지운다([Remodeling PACE](../../docs/PRINCIPLES.md#remodeling-pace)). 이 넷은 알림으로 바꾼 채 본 실험을 돌렸고, 본 실험에서 값을 내지 않았다(아래 근거). 이 백로그가 main에 들어가야 [BL261130_01](../BL261130_01_테스트를_원칙에_맞추는_정비/BACKLOG.md)(테스트 정비)을 착수할 수 있다.
- **출처**: [BL261129_05](../BL261129_05_기존_기능을_원칙에_맞추는_정비/BACKLOG.md#기존-장치의-처리) 표의 "본 실험 뒤" 행. 그 행의 조건은 "알림으로 바꾼 채 실험하고 결과를 본 뒤 지운다"였다. 순서는 owner가 확정했다(2026-11-30): 본 실험 → 이 백로그 → BL261130_01. 발의는 허브가 했다(2026-11-30).
- **팀 측정의 처리(허브 결정 2026-11-30, Q0)**: 팀 측정은 본 실험에서 계약이 켜져 마감 분기를 탔다(아래 근거). 하지만 BL261129_05 58행의 제거 조건은 "값이 수집되지 않음"이었고, 본 실험에서도 값은 수집되지 않았다. 분기를 탄 것은 장치가 일한 것이 아니라 표지가 경로를 고른 것이다. 그래서 측정·집계·영수증·회고 대조와 start의 표지 기입은 지운다. 마감 분기는 지우지 않고 하나로 합친다(Q1).
- **고른 길**: 한 프로젝트에서 넷을 함께 지운다. 넷은 같은 파일(`verify-cli.ts`, `harness.ts`, `metrics-report.ts`, 문서)에 얽혀 있다. 나눠서 지우면 같은 파일을 여러 번 연다.
- **버린 길**: (가) 장치별 파일만 통째로 지우기. 아래 [섞인 파일](#섞인-파일--통째로-지우지-않는다)에 남길 함수가 있고, `test/team-metrics.test.ts`에는 문 시험이 섞여 있다. (나) 팀 측정을 남기고 값 수집만 고치기. 본 실험에서 값이 수집되지 않았고, 원칙은 측정 양식을 하네스로 본다.
- **받는 위험**: (1) 팀 측정 표지가 고르던 마감 분기가 하나로 합쳐진다. 그 분기에만 있던 문 성질을 놓치면 문이 약해진다. 정의 2로 막는다. (2) 허가 범위가 있을 때만 돌던 저장소 전체 링크 검사가 함께 사라진다(Q6). (3) 다른 저장소가 설치본으로 이 장치들을 쓰고 있을 수 있다. 0.1.8의 Windows 수정(아래 근거)이 그 흔적일 수 있다. 설치본은 재설치로 맞춘다.
- **재료**: [기존 기능 지도](../BL261129_05_기존_기능을_원칙에_맞추는_정비/evidence/existing-features-map-2026-11-29.md) 10~13·17·18·23·24번, `projects/P021_*`, `projects/P022_*`. 따를 의무는 없다.

## 네 장치의 경계

코드에서 확인한 경계다(main 61bb74a).

- **검토 횟수 예산과 후속 사다리**: `pace agent verify`가 태스크·백로그 단계마다 호출과 판정 횟수를 센다(`review-budget.ts`의 판정 2회·호출 4회). 넘으면 호출을 보류하거나 공동 시도·한정 확인·상위 검토·owner 결정으로 넘긴다. 이 셈과 상태 계산, 그 원장(`REVIEW-FOLLOWUPS.jsonl`, `REVIEW-ESCALATION-*.json`), 그리고 `pace agent review-note`가 이 장치다.
- **사전 검토 기록과 허가 범위**: `pace agent review-pre`가 TASK.md의 사전 판정을 `PRE-REVIEW.json`으로 옮긴다. check·done·finish는 그 기록과 표지(`- 사전 검토: v1`)를 대조한다. verify pass가 허가한 파일·TASK 줄(원장의 `permission`·`permission_basis`, `evidence/REVIEW-APPLIED.json`) 밖의 변경도 찾는다. 이 생성·판독·대조가 이 장치다.
- **팀 측정**: 팀 채택 계약과 그 아래의 집계·대조를 합한 것이다. 계약은 프로젝트 머리의 `- 팀 측정: v1` 표지, start 사건의 `teamMetricsVersion: 1`, `TEAM-MEASUREMENT.json` 가운데 하나로 켜진다(`team-contract.ts`). 그 아래에서 손작업·개입·요청 도달·역할별 참여·필수 역할 비참여를 모으고, METRICS.md "팀 측정" 절을 만들고, 회고·영수증을 대조한다. 계약이 켜지면 finish가 다른 분기를 탄다. 그 분기 자체는 지우지 않고 하나로 합친다(정의 2).
- **역할 적재 점검**: `pace team verify`다. 역할 원본을 읽기 전용 세션에 싣고 고정 네 질문의 답을 대조해 `.pace/team/verify/`에 남긴다(`src/team/verify.ts`). 역할 동기화(`team sync`)와 호출에 역할을 싣는 경로(`--call-agent`, 역할 메모리)는 이 장치가 아니다.

## 본 실험에서 쓰였나

본 실험은 P021(BL261127_02, 2026-11-29T23:12Z start → 2026-11-30T00:55Z merge)이다. 그 뒤 P022도 같은 하네스로 끝났다. 표에는 확인한 사실만 적는다. 추정은 따로 표시했다.

| 장치 | 판정 | 근거 |
|---|---|---|
| 예산·후속 사다리 | 쓰이지 않음 | P021·P022에 `REVIEW-LOG.jsonl`·`REVIEW-FOLLOWUPS.jsonl`·`REVIEW-ESCALATION-*.json`·`review-records/`가 없다. P021 METRICS "검토 원장 집계"의 태스크 4행은 모두 "원장 없음"이다. 같은 표의 공동 2·진단/상위 1은 BL261127_02 백로그 원장의 2026-11-27~28 기획 단계 기록이다. 저장소 전체에서 마지막 REVIEW-LOG 행은 2026-11-29T14:11Z(P020 T06), 마지막 FOLLOWUPS 행은 2026-11-29T04:46Z(P018 T03)다 |
| (참고) `pace agent verify` 자체 | 저장소에 남은 원장·호출 로그 기준 0건 | 위와 같다. 병합 뒤 허브의 교차 검토는 이 산출물에 들지 않는다. 검토 사건 14건(P021 9, P022 5)은 모두 `by: agent`가 수동으로 남긴 기록이다. P021 `calls/log.jsonl` 3행은 모두 pace-project-lead manual이고, P022에는 calls 폴더가 없다. 이웃으로 남기지만 허브에 알린다 |
| 사전 검토 기록·허가 범위 | 쓰이지 않음 | P021·P022에 `PRE-REVIEW.json`·`REVIEW-APPLIED.json`이 없다. TASK.md에 `사전 검토: v1`·`TASK 형식: v2` 표지가 없다. 원장이 없으니 `permission_basis`도 없다. 로그의 "사전 검토" 1건(P021 T01)은 pace-reviewer의 native 사전 검토 사건이다. **본 실험 밖**: `bce099f`(0.1.8, 2026-11-30)가 고친 문제가 있다. Windows에서 허가 범위 검사가 check·done·finish를 실패시켰다. 어느 저장소·프로젝트였는지 저장소에 원문이 없다(미확인) |
| 팀 측정 | **값은 쓰이지 않음, 계약은 켜져 있었음** | P021·P022 PROJECT.md에 `- 팀 측정: v1`이 있다. 역할을 고른 start가 자동으로 넣는다(`adoptTeamMetrics`). 성공 finish 사건 네 건(P021 2, P022 2)에 `src: "finish:…"`가 있다. 이 값은 `harness.ts`에서 `finalTeamRequired`일 때만 붙으므로 두 프로젝트 모두 팀 채택 마감 분기를 탔다. 그 결과 METRICS.md "팀 측정" 절이 생겼지만 손작업 9행은 "uncollected", 역할 7개는 "unconfirmed"이다. `TEAM-MEASUREMENT.json`·`TEAM-RETROSPECTIVE.json`은 없다. finish마다 `notice_contract` 1건이 있다. 팀 회고 알림으로 **추정**한다(PROJECT-CLOSE 회고에 팀 행이 없다). 확인은 하지 않았다. **본 실험의 산출물이 읽는 곳**: 프로젝트 대시보드(`src/project/project-dashboard.ts`, P021 T01)가 팀 측정의 역할별 출력 토큰(`stats.team.roles`)을 "역할·도구별 출력 토큰" 카드에 싣는다(`src/dashboard/project/app.js` 460행). P021·P022 METRICS의 역할 7개는 모두 출력 "미확인"(null)이고, 카드는 null을 건너뛴다. 그래서 표시된 역할 줄은 없었을 것으로 **추정**한다. 같은 자료에 `reviewLedger`(검토 원장 집계)도 실리지만 `app.js`는 그것을 그리지 않는다 |
| (참고) 팀 표지가 고르던 다른 경로 | 본 실험에서 돌았음 | 팀 표지는 마감 분기만 고른 것이 아니다. 검토 사건을 판독·집계하는 방식도 골랐다(`event-log.ts` 120~153행 `reviewMessageData(…, adopted)`, `metrics-report.ts` 50~69행 `strictTeam`, `project-dashboard.ts` 178~183행). 표지가 켜지면 TASK-CLOSE와 사건 로그의 검토 수치를 겹침 미확인 하한으로 합친다. P021 METRICS의 "리뷰 출처 겹침 미확인" 3건(T01~T03)이 이 경로의 관측값이다 |
| 역할 적재 점검 | 쓰이지 않음 | `.pace/team/verify/` 결과는 4건이고 마지막 커밋은 `234665a`(2026-11-28)다. P021·P022 로그·호출 로그에 `team verify`가 0건이다 |

팀 측정의 계약이 고르던 마감 분기와 검토 수치 판독 경로는 실제로 돌았다. 대시보드는 역할 토큰 칸을 읽는다. 허브는 팀 측정을 대상에 남겼다(Q0). 분기는 지우지 않고 하나로 합친다(정의 2, Q1). 대시보드의 역할 토큰 칸은 팀 측정과 함께 빠진다. 작업자·코디네이터 토큰 줄은 그대로다(정의 3).

## 정의

1. 지운 소스로 새 프로젝트를 시작부터 병합까지 돌리면, 네 장치는 항상 어떤 파일·사건·알림·거부도 만들지 않는다. `pace agent review-note`, `pace agent review-pre`, `pace team verify`는 없는 명령으로 답한다. `pace agent verify`는 횟수나 후속 상태를 이유로 호출을 거부·보류하지 않는다. start는 `- 팀 측정` 표지를 쓰지 않는다.
2. 문은 항상 지금 새 프로젝트가 받는 보호를 그대로 준다. 지금 새 프로젝트는 팀 채택 분기를 탄다. 보호는 다음과 같다. main을 반영한 후보에서 선언된 전체 검사를 한 번 돌린다. 비밀·보안 검사를 한다. merge는 검사한 tree만 받는다(`TEAM-FINISH.json` 대조). merge는 미리보기에서 승인한 전체 SHA의 후보만 받는다(`project merge --yes --commit <SHA>`). 미리보기 뒤 다시 마감한 다른 후보는 승인 없이 들어가지 않는다. 실패하면 작업본·인덱스·로그·원문을 보존한다. 커밋 원문 비공개를 검사한다. merge는 워크트리를 치우기 전에 항상 그 워크트리의 숨긴 추적 상태(assume-unchanged·skip-worktree 등)를 확인한다. 숨긴 상태가 있거나 확인할 수 없으면 워크트리를 치우지 않는다. 숨긴 미커밋 변경은 항상 남는다(Q6 가). 검사·보안 검사 명령이 프로젝트 파일을 바꾸면 finish는 항상 거부하고, 그 변경을 작업본에 보존한다(Q1, F7). finish·merge 경로는 하나이고 팀 채택 여부로 갈리지 않는다. main에서 바로 하는 작은 프로젝트(worktree 없음)의 마감은 지금처럼 main 작업본에서 검사·보안 검사를 통과한 뒤에만 커밋한다.
3. 검토 호출과 기록은 항상 그대로 동작한다(검토 수치의 보존 범위는 정의 6을 따른다). 여기에 드는 것은 `pace agent verify`의 호출, `REVIEW-LOG.jsonl`·`review-records/` 기록, 검토 사건 로그(`pace project log --type review`), 호출 로그, METRICS.md의 시간·토큰·게이트 알림 집계, 프로젝트 대시보드(제안, 작업자·코디네이터 토큰), 역할 동기화, 호출에 역할 정의와 역할 메모리를 싣는 경로다.
4. 이미 커밋된 옛 기록은 항상 실패 없이 읽히고, 원본은 바뀌지 않는다. 다시 집계한 수치가 지금과 같은 범위는 정의 6의 (2)까지다. 옛 기록은 P018~P022의 `- 팀 측정: v1` 표지, `teamMetricsVersion: 1` start 사건, `TEAM-RETROSPECTIVE.json`, `TEAM-FINISH.json`, 백로그·태스크의 `REVIEW-FOLLOWUPS.jsonl`·`PRE-REVIEW.json`·`REVIEW-ESCALATION-*.json`이다. 이런 파일이 있어도 `pace project list`·`stats`와 대시보드 조회가 실패하지 않는다. 옛 권한 필드(`permission`·`permission_basis`)나 후속 필드가 있는 검토 원장도 검토 집계(`review-metrics.ts`, `review-log.ts` 198~207행의 원장 판독)가 그 행을 거부하지 않고 계속 센다.
5. 보안·비밀 검사와 데이터 손실 방지의 코드·테스트와 판정 기준은 항상 그대로다. 장치 테스트 파일 안에 섞인 문·보존 시험도 여기에 든다(아래 [섞인 파일](#섞인-파일--통째로-지우지-않는다)).
6. 팀 표지가 경로를 고르던 곳은 어디든, 지금 새 프로젝트가 타는 쪽 하나만 남는다. 마감 분기와 검토 사건의 판독·집계 방식(`event-log.ts`, `metrics-report.ts`, `project-dashboard.ts`)이 여기에 든다. 그 결과는 다음 순서로 지킨다. (1) 새 프로젝트의 검토 집계는 지금 P021·P022와 같은 방식이다. (2) 표지가 있는 P018~P022의 `pace project stats` 검토 수치는 지금과 같다. (3) 표지가 없는 P017 이전(옛 하네스) 프로젝트는 다시 집계하면 수치가 달라질 수 있고, 이를 받아들인다. 검토가 든 예는 P017 T02로, blocking이 25에서 18로, tester 실패가 3에서 1로 바뀐다. `AGENTS.md`는 옛 형식을 위한 별도 경로나 이중 판독을 만들지 않고 신판 하나로 고치라고 한다. 사건 로그 원본은 그대로 남고, 이미 커밋된 옛 METRICS.md는 다시 만들지 않는다(Q10).
7. docs·skills·templates·README·역할 원본·RULES에 지운 장치를 쓰라거나 있다고 말하는 문장이 항상 없다. 릴리즈 이력 줄과 이미 커밋된 백로그·프로젝트 기록은 고치지 않는다.

아래는 결과가 정해져 있지 않아 "항상"으로 쓰지 않고 프로젝트 보고에서 관측한다.

- 지운 코드·테스트·문서 줄 수와 파일 수. 다시 확인하다가 쓰이는 것으로 드러나 남긴 것.
- 전체 검사 시간의 전후. "전" 값은 [허브 측정](../BL261130_01_테스트를_원칙에_맞추는_정비/evidence/test-time-baseline-2026-11-30.md)이다(벽시계 612초, `team-metrics.test.ts` 522초). "후"는 마감 보고에서 같은 방법으로 잰다.
- 합친 마감 경로에서 팀 분기에만 있던 것 가운데 지운 것과 남긴 것.
- 다시 집계할 때 수치가 달라지는 옛 프로젝트와, `projects/METRICS.md` 비교 표에서 달라지는 행(정의 6의 (3)).

## 넘지 않을 선

- 보안·비밀 검사, 모든 프로젝트·태스크에 도는 경로 안전(`taskPathSafetyIssues` 등), 데이터 손실 방지(손상 파일 보존, 원자 저장, 실패 시 보존, 원문 비공개)의 코드와 테스트는 지우지 않는다. 허가 검토가 있을 때만 돌던 링크·Gitlink 변경 차단, 허가 대상 작업 경로 차단, finish의 허가 후보 분기는 허가 범위 장치의 일부이므로 함께 지운다(Q6 나). merge가 워크트리를 치우기 전의 숨긴 추적 상태 확인은 남긴다(Q6 가, 정의 2). 테스트 파일을 통째로 지우기 전에 그 안의 지우지 않을 시험을 이름으로 찾는다.
- 이미 커밋된 옛 프로젝트·백로그 기록은 그대로 둔다. 옛 기록을 읽는 것은 허용하지만 구판 호환 장치(별도 경로·표지·이중 판독)는 만들지 않는다(`AGENTS.md`).
- `pace boot`는 어떤 오류에도 종료 코드 0과 유효한 훅 형식을 낸다.
- `docs/README.md` 환경의 하네스 라벨(`검사`·`보안 검사`·`worktree 준비`)의 이름을 바꾸지 않는다.
- 새 검사·관문·양식·스크립트를 만들지 않는다. 합친 마감 경로에 새 차단을 더하지 않는다. merge가 워크트리를 치우기 전에 숨긴 추적 상태를 확인하는 것은 새 차단이 아니다. 기존 판정(`git ls-files -v`)을 재활용해 기존 보호를 남기는 것이다(Q6 가).
- 설치본(`~/.pace`)은 건드리지 않는다. main 병합 뒤 재설치로 맞춘다. 설치는 main에서만 한다.
- 이 백로그 밖의 장치는 지우지 않는다. 반복 신호(`review-signals.ts`), 역할 동기화, 실행기의 체인과 ACP가 여기에 든다. 58행 밖인데 함께 걸리는 것은 [정의 질문](#정의-질문)의 답을 따른다.

## 기존 장치의 처리

### 지운다

| 장치 | 코드(현재 main) | 테스트 | 문서·양식 |
|---|---|---|---|
| 예산·후속 사다리 | `src/agent/review-admission.ts`, `review-followup.ts`, `review-recovery.ts`. `review-budget.ts`의 셈(남길 것은 아래). `verify-cli.ts`의 `review-note`·소진 보고·후속 분기. `review-metrics.ts`의 후속 열(Q3). `cli.ts`의 `review-note` 진입과 도움말 | `test/agent-review-followup.test.ts`, `test/project-review-metrics.test.ts`의 후속 열 시험. `agent-review-log`·`agent-structured-review`·`agent-team-call`·`agent-verify` 안의 예산·후속 시험 | `docs/AGENT-CALL.md`의 후속·소진·waiver 절, `skills/pace-project-dev/references/reviewer.md` "반복 실패" 절, `decision-rights.md`의 `review-note` 언급, `docs/TEAM.md`의 상위 검토 문단, `skills/pace-project-dev/evals/scenarios.md` |
| 사전 검토 기록·허가 범위 | `src/agent/review-pre.ts`, `src/project/review-permission.ts`. `pre-review.ts`의 기록 판독·`reviewIssues`·`hasPermissionReview`(남길 것은 아래). `harness.ts`의 `permissionScopeIssues`와 check·done의 허가 분기. verify의 허가 기록. `cli.ts`의 `review-pre` 진입 | `test/agent-review-pre.test.ts`, `test/pre-review.test.ts`의 기록 판독 시험, `project-harness`의 "허가 범위"·"PRE-REVIEW" 시험 | `docs/WORK-PROCESS.md` 20행, `docs/AGENT-CALL.md` 45행, `reviewer.md` "사전 검토 기록 v1" 절 |
| 팀 측정 | `src/project/team-metrics.ts`(남길 것은 아래), `team-metrics-document.ts`, `team-input.ts`의 측정 입력·영수증(남길 것은 아래), `team-contract.ts`의 채택 판정, `team-retrospective.ts`의 `adoptTeamMetrics`, `harness.ts`의 채택 분기, `metrics-report.ts`·`metrics-document.ts`의 팀 절, `event-log.ts`의 `teamMetricsVersion` 검증 | `test/team-metrics.test.ts`의 측정·영수증·표지 판독 시험(문 시험은 남긴다) | `docs/TEAM-METRICS.md`(170줄), `docs/WORK-PROCESS.md` 9·81·83행, `docs/TEAM.md` 필수 역할 표지 절, `templates/project/PROJECT.md` 9행, `skills/pace-team/SKILL.md` 18·30행, `skills/pace-project-dev/references/finish.md` 7행, `docs/SKILLS.md` 12행, `docs/README.md` 문서 표 115행 |
| 역할 적재 점검 | `src/team/verify.ts`, `cli.ts`의 `team verify` 진입과 도움말 | `test/team-verify.test.ts` | `docs/TEAM.md` "실제 적재 빠른 점검" 절, `docs/AGENT-CALL.md` 7행, `docs/SECURITY.md` 4행, `docs/ARCHITECTURE.md` 29행, `docs/README.md` 49행, `README.md` 20행, `skills/pace-team/SKILL.md` 26행 |

### 섞인 파일 — 통째로 지우지 않는다

다른 장치가 쓰는 함수가 들어 있다. 옮기거나 남긴다.

| 파일 | 남길 것 | 쓰는 곳 |
|---|---|---|
| `src/agent/review-budget.ts` | `reviewBudgetScope`(원장 위치)와 호출 행 기록 | verify와 검토 원장. 이 파일은 src 10개 파일이 불러온다 |
| `src/project/pre-review.ts` | `taskFormat`, `taskPlanWarnings`, `reviewHash`, `UNSAFE_PATH`·`UNSAFE_TASK_MODE`. Q7에 따라 `proofScopeIssues`·`reviewerLineIssues`, 그리고 check·done이 그 판정을 지금처럼 알리는 경로(`harness.ts` 1653행 → `reviewIssues`)도 남긴다 | verify 요청문(`verify.ts`, `review-criteria.ts`, `verify-cli.ts`), check의 계획 경고, 경로 안전 문구 |
| `src/project/review-permission.ts` | `permissionPath`(경로 판정). 남기거나 옮긴다 | 호출 기록(`agent-calls.ts` 88~104행), 반복 신호(`review-signals.ts` 43행) |
| `src/agent/review-log.ts`, `src/project/review-metrics.ts` | 옛 `permission`·`permission_basis`·`followup` 필드가 있는 원장 행의 판독 | 검토 집계. 행을 거부하면 옛 수치가 빠진다(정의 4) |
| `src/project/team-metrics.ts` | `completeGateEvent` | `dashboard-suggestions.ts`(P021에서 만든 제안), `metrics-report.ts`의 게이트 알림 줄 |
| `src/project/team-input.ts` | `readTeamEvents`(손상·링크·크기 초과 사건 로그를 거부하는 판독), `metadataJson` | `src/test-runner/signals.ts`(`pace test changed`), `team-finish.ts` |
| `src/project/metrics-report.ts`, `project-dashboard.ts`, `src/dashboard/project/app.js` | 시간·토큰·게이트 집계, 대시보드의 작업자·코디네이터 토큰. 팀 절과 역할 토큰 칸만 빠진다 | METRICS.md, 프로젝트 대시보드. `cli.ts`가 `metrics-report.ts`를 정적으로 불러오고, 이 파일은 `review-metrics.ts` → `review-followup.ts`로 이어진다 |
| `src/project/team-contract.ts`, `team-finish.ts` | 검사한 tree만 병합하는 마감 영수증과 merge 대조 | 문(정의 2). BL261129_05가 재활용으로 분류한 장치다 |
| `test/team-metrics.test.ts`(3,106줄) | 문·보존 시험. T04 결합 후보 전체 검사 한 번, T04 경로 안전, R77 rebase 뒤 보안 검사, R23·R24·R75 보존, R76 원문, R45·R54·R57 병합 대상 판정, R62 미실행 표시. 검사·보안 검사 명령이 바꾼 파일을 finish가 거부하고 보존하는 시험: "R25 ${phase} 명령의 무관한 staged 자료는 finish 커밋으로 흡수하지 않는다"(413행, check·security 두 경우). R81 "비팀 보안 검사의 정상 산출물은 기존 목차 커밋으로 마감한다"(1744행)는 비팀 경로의 동작이라 남기지 않는다(F7). 병합 승인 SHA 결속 단언(392~400행)도 남긴다. 이 단언은 376행의 "project-start-to-merge 선언 입력은 실제 merge 뒤 지표를 생성한다" 안에 있고, 그 시험은 팀 측정 시험이다. 남기는 기준은 시험 이름이 아니라 단언이다. 그 시험을 지울 때 단언을 옮겨 남긴다 | 정의 2·5 |
| `test/project-harness.test.ts`, merge 시험 | 정의 2의 숨긴 추적 상태 결과는 실제 merge 경로에서 지킨다. 숨긴 미커밋 변경이 있는 워크트리를 merge해도 그 변경이 남는다. 지금은 그런 시험이 없다(check·done 자리의 허가 범위 시험만 있다). 그래서 이 백로그에서 그 결과를 지키는 시험이 생긴다. check·done 자리의 숨긴 상태 시험을 남겨도 정의 2를 충족한 것이 아니다. 링크 변경 시험은 장치와 함께 지운다(Q6 나) | 정의 2·5 |

### 남긴다(이웃)

`pace agent verify`와 `REVIEW-LOG.jsonl`·`review-records/`·`review-log.ts`·`structured-review.ts`·`review-criteria.ts`·`review-files.ts`·`review-signals.ts`. 검토 사건 로그. METRICS.md의 시간·토큰·게이트 집계와 `projects/METRICS.md`. 호출 로그(`agent-calls.ts`, `team-calls.ts`). `request-events.ts`. 역할 동기화(`team/model.ts`·`store.ts`·`sync.ts`·`instructions.ts`)·`worker-role.ts`·`role-record.ts`·역할 메모리. `handoff-files.ts`·`handoff-private.ts`(파일 안전 판독과 원문 비공개). `secrets.ts`, 보안 검사, `taskPathSafetyIssues`(태스크 경로 안전). `team-finish.ts`와 `TEAM-FINISH.json`.

### 규모 (main 61bb74a)

- 확인한 줄 수: 통째로 지울 후보 src 파일(`review-admission` 26, `review-followup` 654, `review-recovery` 115, `review-pre` 161, `review-permission` 148, `team/verify` 154, `team-metrics-document` 40)은 합계 1,298줄이다. 일부만 남길 파일(`team-metrics` 366, `team-input` 431, `review-budget` 166, `pre-review` 362, `review-metrics` 375, `team-retrospective` 212, `team-markdown` 150)은 2,062줄이다. 테스트 파일 통째 후보(`agent-review-followup` 698, `agent-review-pre` 220, `team-verify` 228)는 1,146줄이다. `team-metrics.test.ts`는 3,106줄이다. 문서는 `docs/TEAM-METRICS.md`가 170줄이다.
- 추정: src에서 약 3,000~4,000줄이 지워진다. 여기에는 `verify-cli.ts`(635줄)와 `harness.ts`의 분기가 들어간다. 테스트는 약 4,000~5,500줄이 지워진다. `team-metrics.test.ts`의 문 시험은 남기므로 이 파일은 전부 지워지지 않는다. 문서는 약 250~350줄이다. 실제 값은 프로젝트 보고에서 잰다.

## 정의 질문

허브가 2026-11-30에 모두 닫았다. owner에게 올릴 다섯 가지에 드는 것은 없다. Q6은 병합 보고에서 owner에게 알린다.

| 갈림길 | 추천 | 답 |
|---|---|---|
| Q0. **팀 측정을 대상에 남기나.** 계약은 본 실험에서 켜져 마감 분기를 탔다. 대시보드가 역할 토큰 칸을 읽는다. 값은 수집되지 않았다 | 남긴다. 측정·집계·영수증·회고 대조와 start의 표지 기입은 지운다. 마감 분기는 지우지 않고 하나로 합친다(Q1). 대시보드의 역할 토큰 칸은 값이 null이었으므로 함께 뺀다. | **남긴다**(허브 2026-11-30). 58행의 제거 조건은 "값이 수집되지 않음"이었고 본 실험에서도 값은 수집되지 않았다. 분기를 탄 것은 장치가 일한 것이 아니라 표지가 경로를 고른 것이다. 분기는 지우지 않고 하나로 합친다 |
| Q1. 팀 채택 분기와 비팀 분기를 하나로 합칠 때 무엇을 남기나. 코드에서 본 차이가 있다. 팀 분기는 더러운 작업본을 거부하고(`cleanTeamWorktree`·`cleanFinishWorktree`), 커밋의 원문 비공개를 검사하고(`handoffCommitPrivacyIssues`), 측정·회고를 대조하다 실패하면 finish를 보류한다. 비팀 분기는 작업본 원문 비공개를 검사하고(`handoffPrivacyIssues`) 목차 갱신 커밋을 만든다. main 직접 작은 프로젝트(`mainDirect`)는 두 분기 안에서 또 갈린다 | 지금 새 프로젝트가 타는 팀 분기의 문 성질을 남긴다(정의 2). 더러운 작업본 거부, 커밋 원문 비공개 검사, 검사한 tree만 병합이 여기에 든다. 측정·회고 대조와 그 실패로 finish를 보류하는 것만 지운다. 목차 갱신 커밋과 main 직접 프로젝트의 처리는 팀이 합치면서 판단해 보고한다. main 직접 프로젝트는 지금처럼 검사 통과 뒤에만 커밋한다(정의 2) | **추천대로**(허브 2026-11-30). 더러운 작업본 거부, 커밋 원문 비공개 검사, 검사한 tree만 병합은 남긴다. 측정·회고 대조와 그 실패로 finish를 보류하는 것만 지운다. 합치기 전후로 문의 성질이 같다는 것을 팀이 실제 finish·merge 경로에서 보인다. 방법은 팀이 정한다. 교차 검토(F1) 뒤 더함: merge가 미리보기에서 승인한 전체 SHA의 후보만 받는 것(`harness.ts` 2389행 근처 `teamTarget`, `cli.ts` 806~811행)도 남길 문의 성질이다. 2회차 검토(F7) 뒤 더함: 검사·보안 검사 명령이 프로젝트 파일을 바꾸면 finish는 거부하고 그 변경을 작업본에 보존한다. 지금 팀 경로의 동작이다(`harness.ts` 1959~1982행). 비팀 경로의 "산출물을 목차 커밋에 담아 성공"은 사라진다 |
| Q2. 팀 회고 영수증(`TEAM-RETROSPECTIVE.json`, `team-retrospective.ts`의 회고 검증)을 지우나. 58행에는 없다. 하지만 팀 측정 계약이 켜고 팀 지표 후보와 대조한다. BL261129_05는 그 "역할 정의를 무엇을 왜 바꿨나" 칸을 재활용으로 분류했다 | 함께 지운다. 역할 정의 변경의 이유는 원칙대로 프로젝트 보고와 허브의 병합 뒤 판단에 적는다. P021·P022의 PROJECT-CLOSE는 팀 회고와 역할 메모리 반영을 허브에 넘긴다고 적었다. 이 파일은 두 프로젝트 모두 0건이다 | **영수증(`TEAM-RETROSPECTIVE.json`)과 그 검증 코드는 지운다**(허브 2026-11-30). 허브는 마감 문서 양식의 "역할 정의를 무엇을 왜 바꿨나" 칸은 남기라고 했다. 확인해 보니 그런 양식 칸은 **없다**. `templates/project/PROJECT-CLOSE.md`에는 `## 회고` 절("예상과 실제의 차이, 다음 프로젝트에서 바꿀 것")만 있다. BL261129_05가 재활용으로 분류한 칸은 영수증 안의 `definitionChanges` 필드다. 그 필드를 쓰는 곳은 `team-retrospective.ts`, `docs/TEAM-METRICS.md`, `skills/pace-team/SKILL.md`이다. 그러므로 영수증과 함께 사라진다. 역할 정의 변경의 이유는 원칙("How the team learns")대로 프로젝트 보고에 적는다. 새 양식 칸은 만들지 않았다 |
| Q3. METRICS.md "검토 원장 집계" 절(`review-metrics.ts`)은 옛 후속 원장을 읽는다(BR01이 맡는다) | 후속 사다리 열(공동, owner 요청, 진단/상위 검토, 강등 사유, 직전 지적 영향별 재검토)만 지운다. 호출·판정·시간·토큰·blocking 집계는 남긴다. 로그 집계는 줄이지 않는다 | **추천대로**(허브 2026-11-30) |
| Q4. `.pace/team/required-roles.json`과 필수 역할 표지. 코드에서는 `team-metrics.ts`만 읽는다 | 판독 코드와 json 파일, `docs/TEAM.md` 필수 역할 표지 절을 지운다. `skills/pace-team/references/required-roles.md`(팀 설계 재료)는 남긴다 | **추천대로**(허브 2026-11-30) |
| Q5. `.pace/team/verify/` 결과 4건 | 그대로 둔다. 이미 커밋된 기록이다. 읽는 코드가 없어져도 해가 없다 | **추천대로**(허브 2026-11-30) |
| Q6. **(보안 경계)** 허가 검토가 있을 때만 돌던 차단. check·done의 저장소 전체 링크·Gitlink·숨긴 추적 상태 차단(`harness.ts` 1600~1620행), `permissionScopeIssues`가 링크·특수 모드·안전하지 않은 작업 경로를 막는 부분, finish의 허가 후보 분기(2112~2122행) | 함께 지운다 | **둘로 나눈다**(허브 2026-11-30, 교차 검토 F2 뒤 수정). **(가) 숨긴 추적 상태 거부는 남긴다.** 숨긴 미커밋 변경은 상태 확인에 보이지 않는다. 그래서 merge가 워크트리를 치울 때 Git 이력 없이 사라진다. 되돌릴 수 없는 손실이고, 원칙이 도구에 맡긴 일이다. `skills/pace-project-dev/references/commands.md` 10행도 경로 안전 거부에 숨긴 추적 상태를 이미 적고 있다. 정의 2에 넣었다(2회차 F2 뒤 위치를 못 박음). merge는 워크트리를 치우기 전에 항상 숨긴 추적 상태를 확인한다. 있거나 확인할 수 없으면 치우지 않는다. 검사는 기존 `git ls-files -v` 판정을 재활용한다. 병합을 거부할지, 병합하고 워크트리만 남길지는 팀이 정한다. 어느 쪽이든 숨긴 변경은 남는다. check·done의 지금 자리에 남길지는 정의와 무관하고 팀이 정한다. 워크트리 안은 막지 않는 것이 원칙이다. **(나) 나머지는 장치와 함께 지운다.** 링크·Gitlink 변경 차단, 허가 대상 작업 경로 차단, finish의 허가 후보 분기가 여기에 든다. 허가 범위 확인을 지키던 하위 검사라서 지킬 대상이 없어진다. 모든 태스크에 도는 `taskPathSafetyIssues`와 문의 비밀·보안 검사는 그대로다. 검토도 링크 자체로 인한 노출 증거는 없다고 했다. 위험을 기존 보호로 해소하므로 owner 결정 범위 4에 들지 않는다. 병합 보고에서 owner에게 알린다 |
| Q7. `TASK 형식: v2` 판독(`taskFormat`, `proofScopeIssues`, `reviewerLineIssues`). 사전 검토와 함께 들어왔다. 템플릿에서는 이미 표지가 빠졌다 | 58행 밖이므로 남긴다. 지울지는 BL261130_01이나 별도 발의로 넘긴다 | **추천대로**(허브 2026-11-30). check·done이 그 판정을 지금처럼 알리는 경로(`harness.ts` 1653행 → `reviewIssues`)까지 남긴다(F3) |
| Q8. `pace agent review-note`의 `--void`·`--diagnosis`. 예산 셈과 후속 사다리의 입력이다 | 명령 전체를 지운다. 무효 기록이나 진단은 사건 로그 note로 남긴다 | **추천대로**(허브 2026-11-30) |
| Q10. 옛 프로젝트의 METRICS.md는 생성 파일이다. 누가 `pace project stats --write`로 다시 만들면 팀 절과 후속 열이 빠진다 | 허용한다. 생성 파일이고 원본(로그·원장)은 남는다. 프로젝트가 옛 METRICS.md를 일괄로 다시 만들지는 않는다 | **추천대로**(허브 2026-11-30) |
| Q9. 메모리 규칙 `검토-소진-공동-시도마다-문제-해결자-호출`이 `budget_exhausted`·`review-note --joint`를 가리킨다 | 병합 뒤 허브가 닫거나 고친다. 반복은 [Stopping endless loops](../../docs/PRINCIPLES.md#stopping-endless-loops)가 다룬다. 메모리는 허브의 일이라 프로젝트 범위에 넣지 않는다 | **추천대로**(허브 2026-11-30). 병합 뒤 허브가 메모리를 고친다. 프로젝트 범위 밖이다 |

## 선행과 충돌

- **선행: 본 실험(BL261127_02, 완료).** P021로 병합됐다. 그 뒤 P022도 같은 하네스로 끝났다.
- **착수 조건**: 2026-11-30 13:59 `git worktree list`로 확인했을 때 진행 중인 worktree가 없었다. 착수 때 다시 본다. 진행 중인 프로젝트가 있으면 그 프로젝트의 finish·merge가 바뀐 경로를 만난다.
- **후행: BL261130_01**(테스트 정비). 이 백로그가 main에 들어간 뒤 착수한다. 그쪽 표의 "선행(이 백로그 밖)" 행은 테스트 파일을 통째로 지우는 것처럼 읽힌다. 하지만 `team-metrics.test.ts`·`project-harness.test.ts`의 문 시험은 여기서 남긴다. 남은 시험의 정리는 BL261130_01 BR03·BR04가 맡는다.
- **관계: BL261129_04**(Windows 실측). "역할-지문-crlf-호스트-대조" 항목은 역할 지문을 다룬다. 역할 지문은 동기화·start도 쓰므로 이 백로그가 지우지 않는다.
- **증명의 주의**: 이 프로젝트 자신의 start·finish·merge는 설치본(`~/.pace`, 지우기 전 하네스)으로 돌 수 있다. 그러면 그 마감은 지운 소스의 증명이 되지 않는다. 어느 쪽으로 도는지는 확인하지 않았다. 정의 1·2의 증명은 지운 소스(`./bin/pace.ts`, 임시 `PACE_HOME`)로 한다.

## 브리프 나눔

폴더로 나눠 두 브리프가 같은 파일을 고치지 않게 했다. `review-metrics.ts`는 BR01에 넣었다. `cli.ts` → `metrics-report.ts` → `review-metrics.ts` → `review-followup.ts`로 이어져서, BR01이 후속 원장 모듈을 지우면 그 파일도 같이 고쳐야 명령이 뜬다. 순서는 BR01 → BR02다. `src/agent`가 `pre-review.ts`·`review-permission.ts`를 불러오므로, BR02가 그 파일을 지우려면 BR01이 먼저 끝나야 한다. `src/cli.ts`와 `.pace/test-map.json`은 두 브리프가 차례로 고친다(BR01 → BR02). 동시에 고치지 않는다. 지도가 지워진 테스트를 가리키면 지도 검증이 깨지고 `pace test changed`가 전체 검사로 넘어가므로, 테스트를 지우는 쪽이 그 항목도 같이 고친다. 두 브리프 사이에 BR02 소유 테스트가 깨지는 것은 워크트리 안이므로 허용한다. 전체 검사는 문에서 한 번 돈다.

| 브리프 | 맡는 정의 | 고치는 파일 | 장치 |
|---|---|---|---|
| BR01 | 1(명령 쪽), 3 | `src/agent/**`, `src/cli.ts`(`project merge` 부분 제외), `src/team/**`, `src/project/review-metrics.ts`, `test/agent-*.test.ts`, `test/team-verify.test.ts`, `test/project-review-metrics.test.ts`, `.pace/test-map.json`에서 자기가 지우는 테스트의 항목(예: 60행 `test/team-verify.test.ts`) | 예산·후속 사다리(전부, Q3 포함), 사전 검토 기록 생성과 verify의 허가 기록, 역할 적재 점검(전부) |
| BR02 | 1(하네스 쪽), 2, 4, 5, 6, 7 | `src/cli.ts`의 `project merge` 부분(BR01 뒤), `.pace/test-map.json`에서 자기가 지우는 테스트의 항목, `src/project/**`(`review-metrics.ts` 제외), `src/test-runner/**`, `src/dashboard/**`, `templates/**`, `docs/**`, `skills/**`, `README.md`, `.pace/team/required-roles.json`(Q4), 나머지 테스트(`test/project-*.test.ts`, `test/team-metrics.test.ts`, `test/pre-review.test.ts` 등) | 허가 범위 판독, 팀 측정, 마감 분기 합치기, 모든 문서·스킬·양식 언급 |

## 진행 현황

| 브리프 | 상태 | 선행 | 프로젝트 | 비고 |
|---|---|---|---|---|
| [BR01 검토 호출의 예산·후속·사전 기록과 역할 적재 점검 제거](BR01_검토_호출의_예산·후속·사전_기록과_역할_적재_점검_제거.md) | 완료 | — | — | 명령 쪽 |
| [BR02 프로젝트 하네스의 허가 범위·팀 측정 제거와 언급 정리](BR02_프로젝트_하네스의_허가_범위·팀_측정_제거와_언급_정리.md) | 완료 | BR01 | — | 문 성질 보존, 문서 정리 |

## 결정·기록

<!-- 작성일시는 로컬 시각 YYYY-MM-DD HH:mm(프로젝트 결정·진행 메모와 같은 형식), 아래에 한 줄씩 덧붙인다. 끝난 백로그에는 브리프를 덧붙이지 않는다. 새 묶음은 새 백로그로 만든다. -->

| 작성일시 | 내용 |
|---|---|
| 2026-11-30 13:59 | 생성(백로그 기획자, 허브 위임). 허브가 확인한 로그 문자열 0건을 코드 경로와 산출물로 다시 확인했다(main 61bb74a). 허브 재료와 다른 점은 네 가지다. (1) 팀 측정은 P021·P022에서 계약이 켜져 마감 분기를 탔다. 본 실험 산출물인 프로젝트 대시보드도 역할 토큰 칸을 읽는다. 값은 수집되지 않았다. 대상에 남길지는 Q0으로 허브에 돌렸다(아래 14:09 결정). (2) `pace agent verify` 자체도 본 실험에서 0회였다. 이웃으로 남긴다. (3) 허브 출발점의 파일 가운데 `review-budget`·`pre-review`·`team-metrics`·`team-input`·`team-contract`에는 다른 기능이 쓰는 함수가 있다. 통째로 지우지 않는다. (4) `test/team-metrics.test.ts`에 문·보존 시험이 섞여 있어 남긴다. 착수는 허브가 정한다. |
| 2026-11-30 14:09 | 허브 결정으로 정의 질문을 모두 닫았다. Q0=남긴다(제거 조건은 값 미수집이고 분기는 표지가 고른 경로라서, 분기는 하나로 합친다). Q1=추천대로, 합치기 전후 문의 성질이 같음을 팀이 실제 finish·merge에서 보인다. Q2=영수증과 검증 코드는 지운다. 남기라던 양식 칸은 `templates/project/PROJECT-CLOSE.md`에 없고 영수증 안의 `definitionChanges`뿐이어서 함께 사라진다. 역할 정의 변경 이유는 프로젝트 보고에 적는다. Q6=함께 지운다(허가 범위를 지키는 하위 검사, `harness.ts` 1595~1622행). 넘지 않을 선의 경로 안전 문장을 다듬었고 병합 보고에서 owner에게 알린다. Q3·Q4·Q5·Q7·Q8·Q9·Q10=추천대로. 관측에 전체 검사 시간의 "전" 값(612초)을 연결했다. |
| 2026-11-30 14:15 | 교차 검토(Codex, fail: blocking 2·should_fix 3, 원문은 이 폴더의 `REVIEW-LOG.jsonl`·`review-records/`)를 다섯 건 모두 반영했다(허브 판단). F1: 병합 승인 SHA 결속을 정의 2·Q1의 문 성질과 남길 단언에 넣고, `cli.ts`의 `project merge`는 BR02가 고친다. F2: Q6 답을 고쳤다. 숨긴 추적 상태 거부는 남기고(정의 2), 나머지 허가 하위 차단은 지운다. F3: `permissionPath`, 옛 권한 필드 원장의 판독, Q7의 check·done 알림 경로를 남길 것에 넣었다. F4: 정의 7을 더했다(표지가 고르던 경로는 새 프로젝트 쪽 하나만). F5: 테스트를 지우는 브리프가 `.pace/test-map.json` 항목도 고친다. |
| 2026-11-30 14:20 | 2회차 교차 검토(Codex)는 fail이었다. F1이 해소된 것을 확인했고 F2·F6·F7·F8을 반영했다. 같은 영역(Q6)을 다시 지적받아, 건별로 덧대지 않고 정의에서 경우를 없앴다. 정의 2는 merge가 워크트리를 치우기 전에 숨긴 추적 상태를 확인하는 것으로 바꿨다. 정의 6에 수치 보존의 순서를 정했다(P017 이전은 달라질 수 있음을 받아들인다). F7: 검사가 바꾼 파일은 finish가 거부하고 보존한다(R81 대신 R25가 남는다). F8: 승인 SHA 단언은 376행 시험 안에 있다. 3회차 검토는 하지 않는다. 구현의 독립 검토는 원칙대로 문에서 한 번 한다. |
| 2026-11-30 17:09 | 번호를 BL261130_02에서 BL261130_04로 옮겼다(owner·허브 결정, 백로그 기획자). Windows PC 세션이 같은 번호로 먼저 푸시한 `BL261130_02 Windows 실행 파일 이름 해석`과 `BL261130_03`이 원격에 있어 그 번호를 살리고 이 백로그를 그날 다음 빈 번호로 옮겼다. 폴더·머리·브리프·BL261130_01·P024 `PROJECT.md`의 참조를 고쳤다. 이 폴더의 `REVIEW-LOG.jsonl`·`calls/`·`review-records/`는 당시 기록이라 옛 번호·경로를 그대로 둔다. |
