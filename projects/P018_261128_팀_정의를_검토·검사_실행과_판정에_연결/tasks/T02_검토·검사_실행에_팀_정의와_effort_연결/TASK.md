# T02 검토·검사 실행에 팀 정의와 effort 연결

- 프로젝트: [P018](../../PROJECT.md) · 백로그: [BL261128_01_팀_정의를_검토·검사_실행과_판정에_연결](../../../../backlogs/BL261128_01_팀_정의를_검토·검사_실행과_판정에_연결/BACKLOG.md)
- 상태: 완료
- 사전 검토: v1
- TASK 형식: v2

<!--
개발 업무의 예시 형식. 형식·추적 정본: pace-project-dev의 references/document-shape.md.
① 분석 → 목적·재료, ② 설계 → 기준·테스트·접근. 범위는 PROJECT·백로그 절을 링크하고 다시 쓰지 않는다.
착수 뒤에는 기준을 바꿀 때만 고친다(PROJECT.md 결정 메모에 이유). 작고 분명한 태스크는 각 절을 한두 줄로.
-->

## 목적

검토·검사 호출이 팀이 정한 구성원 정의와 등급 model·effort로 실제 실행되고, 호출 원장이 그 적용 사실(정의 지문)을 보이게 한다. 지금 `--call-agent`는 원장의 집계 이름만 바꿔 정의를 읽지 않은 호출도 구성원 사용으로 보인다(E7). Codex 검토에는 effort가 없어 실제값이 `none`으로 남는다(E1·E2). 계약 정본은 [BR02](../../../../backlogs/BL261128_01_팀_정의를_검토·검사_실행과_판정에_연결/BR02_검토·검사_실행에_팀_정의와_effort_연결.md)의 범위·완료 기준이다(P-2·P-3·P-5).

## 재료

- `src/agent/call-context.ts:71-75` `requireCallAgent` — 이름 형식과 범위만 본다. `:85-98` `observedAgentCall`은 `agent: callAgent ?? agent`로 라벨만 바꾼다.
- `src/cli.ts` `agent run`(p·acp 단일 실행과 `--chain`) — `validateRequest`가 `systemPrompt`·`model`·`effort`를 실행기 능력(`capabilities`)과 대조한다. `--chain`도 `requireCallAgent`를 쓴다.
- `src/agent/verify-cli.ts:293-294` 범위 확인·`requireCallAgent`가 예산 예약보다 앞이다. `src/agent/verify.ts:159` `runAgent` 요청은 `model`만 넘기고 effort가 없다(E1).
- `src/agent/p-executor.ts` — Claude p는 `systemPrompt`를 0600 임시 파일의 `--append-system-prompt-file`로, `--model`·`--effort`로 넘긴다. Codex p는 시스템 프롬프트 능력이 없고 `-m`·`-c model_reasoning_effort=…`·`--ignore-user-config`·`--sandbox`를 쓴다. ACP는 `effort` 능력이 어댑터 설정에 따라 없을 수 있다(`acp-executor.ts:36·49`).
- `src/core/worker-tiers.ts:63` `resolveTeamSettings(agent, tier)` — 등급의 model·effort 계산(가져다 쓰기만 한다). `src/team/store.ts:71` `loadTeamMember` — 작업본 팀 원본의 엄격 판독, `member.body`(frontmatter 다음)·`member.hash`(`normalizeLines` 뒤 SHA256 = start 시작 지문과 같은 값, `worker-role.ts:161`).
- `src/project/agent-calls.ts` — 원장 형식(`parseAgentCall`은 모르는 키를 거부), `enrich`의 같은 ID 병합, `review_claim`의 "검토 명령만 만들고 다른 기록은 보존" 규칙(`recordAgentCall`).
- `src/project/team-metrics.ts` — 참여 선언 `declared`는 구간 안 start 사건의 role과 소통 원장의 `agent:` 행뿐이다. 호출 원장은 참여 근거로 읽지 않는다(`docs/TEAM-METRICS.md:64`).
- 실측: `evidence/effort-none-probe.md` — effort 미지정 Codex p의 머리글은 `none`, `--effort high`는 `high`(판정 없이 허브 보고 완료).
- 앞 태스크(T01 TASK-CLOSE 남긴 것): TEAM.md·WORK-PROCESS.md의 new 채움 문서 정렬과 구형 Git(옵션 미지원)에서는 채움이 없다는 사실을 이 태스크에서 적는다.
- 허브 결정(main 판단, owner 사전 위임, 2026-11-29 msg_5b2c53449c8e): BR02 밖 선택 4건 — `--system-prompt-file`·effort 미지원 실행기·`--chain`과 `--call-agent` 조합은 실행 전 거부하고 거부 문구에 대안 명령을 적는다, 원장 형식 파일 `agent-calls.ts`를 PROJECT 정본 목록에 추가. 조건 확인: 저장소 문서·스킬·시험·팀 원본에 ACP·chain과 `--call-agent`를 함께 쓰는 기존 호출은 없다(검색, 프로젝트·백로그 기록 제외). `skills/pace-project-dev/references/tools.md:35-36`의 effort 설명은 `--call-agent` 적용과 맞춘다.
- P017 PROJECT-CLOSE 남은 일의 설치 전 재생(최종 설치 후보 + base 트리)은 병합 뒤 main에서 허브가 한다 — 이 태스크 범위 밖.

## 증명 범위

- 판정 주체: 자동 테스트(`node --test`, 가짜 실행기·임시 Git 저장소·격리 PACE_HOME) + 실제 호출 관측 증거는 구현 후 tester가 `evidence/` 원문으로 판정
- 구현 후 reviewer: 필요 — 호출 진입점에 새 거부 분기가 생기고(흐름 C·경계 A), 영속 호출 원장의 형식과 쓰기 규칙이 바뀌며(상태 B), 그 값이 팀 마감 지표의 사용 판정으로 이어진다
- 포함: `agent run`(단일 p·acp)과 `agent verify`의 `--call-agent` 처리(구성원 판독·거부·정의 본문과 등급 model·effort 적용), `--chain`과의 조합 거부, 호출 원장의 정의 지문 필드와 쓰기 규칙, 팀 마감 지표의 참여 판정, BR02 문서 정렬
- 범위 밖: 등급 계산기·팀 원본 판독기·호스트 훅(`call-hook.ts`, BR02 제외), `--call-agent` 없는 실행 경로(기존 동작 — 기존 회귀 시험 `test/agent-p.test.ts`·`agent-verify.test.ts`·`agent-chain.test.ts`와 BR02가 요구한 S-3 끝 회귀 단언), 팀 채택 판정 `hasTeamContract`(기존 동작 — 기존 회귀 시험 `test/team-metrics.test.ts`), main native 호출의 원장 기록(G4 축소 — 문서로 경계만 적는다)

<!--
경계(A): 예. 기존 진입점(agent run·verify)에 실행 전 거부 분기가 늘고 정의 본문이 실행기 입력으로 간다. 외부 전송·셸·삭제는 기존 실행기 그대로.
상태(B): 예. 호출 원장(calls/log.jsonl) 행에 선택 필드가 생기고 쓰기 규칙이 바뀐다.
흐름(C): 예. 거부 분기, 같은 ID 병합 규칙, 지표의 참여 판정이 바뀐다.
-->

## 기준

| # | 완료 기준 |
|---|---|
| T-1 | `agent run --call-agent <구성원> --call-scope …`(단일 p)은 호출 범위 저장소의 작업본 팀 원본에서 그 구성원을 엄격히 읽어 정의 본문과 등급 설정을 싣는다. Codex: 실행기 stdin 프롬프트가 정의 본문으로 시작하고 사용자 프롬프트가 뒤따르며, 인자에 `-m <등급 model>`·`-c model_reasoning_effort="<등급 effort>"`·`--ignore-user-config`·기존 sandbox 인자가 있다. Claude: `--append-system-prompt-file`이 가리키는 파일 내용이 정의 본문이고 `--model`·`--effort`가 등급 값이다. 명시한 `--model`·`--effort`는 필드별로 등급 값을 이긴다. 원장 행은 `agent`=구성원, `effort.requested`=실제 요청한 값, `definition`=정의 지문(start 시작 지문과 같은 계산)이다 (P-2) |
| T-2 | `agent verify --call-agent <구성원>`은 시도마다 그 실행기(claude·codex)의 등급 model·effort를 싣고, 검토 프롬프트가 구성원 정의 본문으로 시작한 뒤 기존 도구 프롬프트 전체가 뒤따른다. Codex 인자에 `-m <codex high 등급 model>`·`model_reasoning_effort="high"`(reviewer 등급)와 `--ignore-user-config`가 있다. `--model <값>`을 주면 model만 그 값이고 effort는 등급 값이다. 같은 제공자 대체 시도도 같다. 판정에 연결된 원장 행의 `effort.requested`가 `high`이고 `definition`이 지문이다 (P-2) |
| T-3 | 다음은 실행 전에 거부(종료≠0, `invalid_request`)되고 실행기 호출 0, 원장 행 없음이다: 형식은 맞지만 팀에 없는 이름(예: `claude`), 손상된 구성원 원본, 손상된 등급 설정, `--system-prompt-file`과 함께, effort를 실을 수 없는 실행기, `--chain`과 함께. 조합 거부 문구에는 대안 명령(예: `--call-agent`만 쓰거나 `--agent claude|codex --mode p`)을 적는다. verify의 거부는 검토 예산·원장에도 남지 않는다 (P-2) |
| T-4 | 원장의 `definition`은 선택 필드(64자리 소문자 16진)다. 도구의 직접 호출 기록만 새로 넣고, `project log --type agent_call --call-file`은 그 값을 새로 넣거나 바꾸지 못한다(같은 ID의 기존 값과 같으면 보존). 팀 채택 프로젝트의 마감 지표는 구간 안의 `completed`이고 `definition`이 있는 원장 행의 구성원을 참여로 센다 — 일반 구성원은 `unusedRoleCandidates`에서, 필수 역할은 비참여 분류에서 빠진다. `definition` 없는 행(완료여도)과 실패·중단 행은 참여로 세지 않는다. 미채택 프로젝트는 원장 행만으로 팀 절·회고 요구가 생기지 않는다 (P-3) |
| T-5 | 격리 임시 저장소·PACE_HOME에서 source CLI로 실제 호출 1회씩 — `verify --call-agent pace-reviewer`, `run --agent codex --write --call-agent pace-tester` — 의 원장 행에서 effort 요청값과 실제값(host)을 확인한다. 같은 프로젝트(역할로 start해 팀 채택)의 stats 팀 지표가 두 역할을 사용으로 세고, 같은 원장에 넣은 지문 없는 완료 라벨 행의 구성원은 사용으로 세지 않는다. 실제값이 `none`이거나 다르면 `docs/TEAM.md` 실제 적용 절차를 따른 결과를 함께 남긴다. 증거는 `evidence/real-calls.md` (P-2·P-3) |
| T-6 | 문서가 도구 의미와 맞다: `grep -n "system-prompt-file\|--effort medium" docs/TEAM.md`에 문제 해결자 손 지시가 없고, `pace team sync --check` 차이 없음, 바꾼 문서의 `pace intent check` 오류 없음. 바꾼 고정 문구 시험이 있으면 TASK-CLOSE에 줄과 이유를 적는다 (P-5) |
| T-7 | `PACE_SKIP_BROWSER_E2E=1 npm run check` 통과 (P-5) |

## 테스트

| ID | 유형 | 검증 기준 | 조건 | 행동 | 기대 결과 | 방법 |
|---|---|---|---|---|---|---|
| S-1 | unit | T-1 | 임시 Git 저장소(프로젝트·태스크 범위, `.pace/team/agents/`에 tester·reviewer 원본 커밋), 인자·stdin·시스템 파일 내용을 기록하는 가짜 `codex`·`claude` 실행 파일, 격리 PACE_HOME | `agent run --agent codex --mode p --call-agent pace-tester --call-scope P001 --call-task T01` / `--agent claude` / `--effort low` 명시 / `--model m` 명시 | Codex: stdin이 `member.body`로 시작하고 사용자 입력이 뒤에 있음, `-m`·`model_reasoning_effort`가 등급 값, `--ignore-user-config`·`--sandbox read-only` 유지. Claude: 시스템 파일 내용 = 본문, `--model`·`--effort` 등급 값. 명시 effort `low`·model `m`이 해당 필드만 이김. 원장 `agent`·`effort.requested`·`definition`(= 원본 정규화 SHA256 직접 계산값). 음성 대조: 본문을 싣지 않거나 등급 effort를 빼면 단언 실패 | `test/agent-team-call.test.ts` |
| S-2 | unit | T-2 | S-1 저장소, 대상 산출물, 가짜 codex(통과 응답)·claude(실패 → 같은 제공자 대체 확인용 조합 별도), 격리 PACE_HOME에 `worker-tiers.json`으로 codex·claude high 등급 model을 구별되는 값으로 지정 | `agent verify --target … --author-agent claude --call-agent pace-reviewer` / `--model m` / `--allow-same-provider` 대체 | Codex 인자 `-m <지정한 codex high model>`·`model_reasoning_effort="high"`·`--ignore-user-config`, 대체 Claude 시도는 `--model <지정한 claude high model>`·`--effort high`, stdin이 본문으로 시작하고 기존 검토 프롬프트 첫 줄("너는 독립 검토자다")이 본문 뒤에 있음, `--model m`이면 `-m m`·effort high, 대체 시도도 본문·effort 포함, 판정 연결 행 `effort.requested` high·`definition` 지문 | `test/agent-team-call.test.ts` |
| S-3 | unit | T-3, 끝 회귀는 BR02 필수 회귀(범위 밖 기존 경로) | S-1 저장소와 각 손상: 팀에 없는 `claude`, 구성원 원본 frontmatter 손상, PACE_HOME `worker-tiers.json` 손상, `--system-prompt-file` 동시, ACP(effort 미지원 가짜 어댑터), `--chain` 동시 | run·verify 각 해당 조합 | 종료≠0·`invalid_request`, 조합 거부의 stderr에 대안 명령, 가짜 실행기 호출 기록 0, `calls/log.jsonl` 없음 또는 불변, verify는 `REVIEW-LOG.jsonl`·예산 불변. 회귀(BR02 완료 기준, 기존 경로 확인): `--call-agent` 없는 run·verify는 기존 인자·프롬프트와 같고 원장 행에 `definition` 없음 | `test/agent-team-call.test.ts` |
| S-4 | unit | T-4 | 원장 행 입력 JSON, 팀 채택 fixture(기존 `test/team-metrics.test.ts` 방식) | `project log --type agent_call --call-file`(definition 새로 넣기·바꾸기·같은 값 보존), stats `--json` | 새로 넣기·바꾸기 거부·원장 불변, 같은 값 보존 허용. 채택 프로젝트: 지문 있는 completed 행의 일반 구성원이 `unusedRoleCandidates`에서, 필수 역할이 `requiredRoleNonParticipation`에서 빠짐. 지문 없는 completed 행·지문 있는 failed 행·구간 밖 행은 그대로 후보에 남음. 미채택 프로젝트: 지문 있는 행만으로 `team` 없음·METRICS 팀 절 없음 | `test/agent-calls.test.ts`·`test/team-metrics.test.ts` |
| S-5 | e2e | T-5 | 격리 임시 저장소(이 저장소의 `pace-reviewer`·`pace-tester` 원본 사본 커밋, PROJECT 역할 칸에 lead 사본)·격리 PACE_HOME, `./bin/pace.ts` | `project new`→`start --no-launch`(팀 채택), verify 1회·tester run 1회(작은 고정 요청), 지문 없는 라벨 행 1개를 `--call-file`로 추가, `project stats --json` | 두 행 `effort.requested`=`high`(등급)·`effort.actual` host 값·`definition` 지문, 팀 지표에서 두 구성원이 미사용 후보·비참여에 없음, 라벨 행 구성원은 후보에 남음. 실제값이 `none`이거나 다르면 TEAM.md 절차 결과 기록. 증거에는 세션 ID·비밀·프롬프트 원문 없음 | `evidence/real-calls.md` |
| S-6 | check | T-6 | 바꾼 문서 | `grep -n "system-prompt-file\|--effort medium" docs/TEAM.md`, `pace team sync --check`, `pace intent check <바꾼 문서>` | grep에 문제 해결자 손 지시 없음, sync 차이 없음, intent 오류 없음 | 검사 |
| S-7 | unit | T-7 | 전체 | `PACE_SKIP_BROWSER_E2E=1 npm run check` | 종료 0 | 검사 |

## 접근

- `call-context.ts`: `requireCallAgent`를 `resolveCallAgent(value, target)`로 바꾼다. 범위 확인 뒤 `loadTeamMember(target.root, name)`로 한 번 읽고(본문·지문을 같은 판독에서), `resolveTeamSettings`를 claude·codex 각각 미리 계산한다. 어떤 실패도 `AgentError("invalid_request", …, { started: false })`로 감싼다. 실행기별 요청 조립 함수가 정의 본문 위치(`systemPrompt` 능력이 있으면 시스템 프롬프트, 없으면 프롬프트 앞)와 필드별 model·effort(명시값 우선)를 정하고, effort 능력이 없으면 거부한다. `observedAgentCall`에 지문 인자를 더한다.
- `cli.ts` `agent run`: 단일 실행에서 위 함수를 쓰고 `--system-prompt-file`·`--chain`과의 조합을 실행 전에 거부한다.
- `verify.ts`·`verify-cli.ts`: 같은 위치(예산 예약 전)에서 구성원을 풀고, `crossVerify` 시도마다 실행기 별 등급 effort와 본문을 앞에 붙인 프롬프트를 넘긴다. `--model`은 기존대로 우선한다.
- `agent-calls.ts`: 선택 키 `definition`을 판독·병합(`equalOrMissing`)하고, `recordAgentCall`에 도구 직접 기록 옵션을 두어 그 경로만 새 값을 쓰게 한다(`review_claim` 규칙과 같은 방식).
- `team-metrics.ts`: 같은 입력 추적(`inputs`)으로 그 프로젝트 원장을 읽어, 채택 판정 뒤의 `declared`에만 구간 안 completed·지문 행의 구성원을 더한다.
- 문서: `docs/AGENT-CALL.md`(call-agent 의미·거부), `docs/TEAM.md`(문제 해결자 예시 한 줄·상위 검토 직접 p와 `call_ref`·new 채움과 구형 Git), `docs/WORK-PROCESS.md`(new 채움·원장 `definition` 필드), `docs/TEAM-METRICS.md`(main native 호출은 원장 밖·지문 행만 참여·미채택 경계), `skills/pace-project-dev/references/`의 `coordinator.md`·`tester.md`·`task-steps.md`·`reviewer.md`("저장소 팀에 그 구성원이 있으면" 조건으로 한 줄 명령)·`tools.md`(run·verify의 effort 설명에 `--call-agent` 등급 적용). 고정 문구 시험 `test/project-dev-skill.test.ts`는 바뀐 문장에 맞춰야 할 때만 고친다.
- 시험: 새 `test/agent-team-call.test.ts`, 기존 `test/agent-calls.test.ts`(현재 팀 원본 없이 `--call-agent`를 쓰는 fixture에 구성원 원본 추가·지문 규칙 시험)·`test/team-metrics.test.ts`(참여 판정).
- 변경 경로 전체: `src/agent/call-context.ts`, `src/agent/verify.ts`, `src/agent/verify-cli.ts`, `src/cli.ts`, `src/project/agent-calls.ts`, `src/project/team-metrics.ts`, `test/agent-team-call.test.ts`, `test/agent-calls.test.ts`, `test/team-metrics.test.ts`, `test/project-dev-skill.test.ts`, `docs/AGENT-CALL.md`, `docs/TEAM.md`, `docs/TEAM-METRICS.md`, `docs/WORK-PROCESS.md`, `skills/pace-project-dev/references/coordinator.md`, `skills/pace-project-dev/references/tester.md`, `skills/pace-project-dev/references/task-steps.md`, `skills/pace-project-dev/references/reviewer.md`, `skills/pace-project-dev/references/tools.md`, `projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/PROJECT.md`(정본 목록·결정 메모), `.pace/memory/status.md`·`.pace/memory/INDEX.md`(진행 기록).
