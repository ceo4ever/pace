# P019 T02 독립 테스트

대상은 `project/P019`의 HEAD `bab4b2356ea62e51216d6505dbd19ea1a897a248`와 미커밋 작업본이다. 역할 수정 7개와 생성물 14개, 시작 CLI, 테스트와 coordinator 변경을 포함한다. 검증한 구현·테스트·역할·coordinator 경로의 `git diff HEAD` SHA-256은 `5b28c1c94e00c593de940375a1a36c8b78cfebba641eb87902047f875c1f7962`이다.

실행 전에 TASK·BR02·PRINCIPLES를 대조했다. 목표·완료 정의·선으로 위임한다는 상위 목적과 T-1·T-2·T-4 검증이 일치한다. T-3은 PM의 별도 관측이고, T-5의 TASK 원문은 전체 검사지만 이번 위임은 PM이 이미 실행했다고 밝힌 전체 검사의 재실행을 제외하고 세 파일의 독립 재검증을 지정했다. 검증 결과를 이 범위로 한정했다.

macOS arm64, Node v24.22.3, Git 2.55.0에서 실행했다. 새 환경에 임시 HOME·USERPROFILE·PACE_HOME·TMPDIR를 주고 사용자 Git 설정과 상속 세션 변수를 제외했다. 실제 임시 Git 저장소를 사용했다. 수동 시작은 Codex 선택값으로, Orca 경로는 로컬 stub이 수신한 인자로 확인했다. 실제 Orca·Codex·Claude 세션과 Linux·Windows에서는 실행하지 않았다.

| 기준 | 판정 | 근거 |
|---|---|---|
| T-1 / S-1 | 통과 | 수동 시작 역할 있음·없음 종료 0. 각 마지막 인자가 한 장이며 로컬 Orca stub의 `--spec`과 일치. 시작 경로 추가 테스트 2건 통과. |
| T-2 / S-2 | 실패 | 역할 명단 7개 동일, 동기화 및 검사 종료 0. 화면 설계자·검토자·문제 해결 담당의 맡는 일에 방법 또는 통과 선행 조건이 남았다. |
| T-3 / S-3 | PM 담당 | 새 에이전트가 받은 한 장으로 태스크를 완주하는 실행은 별도 증거가 필요하다. |
| T-4 / S-4 | 통과 | coordinator 7행이 착수 추정의 기록 위치와 완료 뒤 예상·실제 병기를 명시한다. |
| T-5 / S-5 | 지정 검사 통과, 전체 검사 독립 미확인 | 세 파일의 120건 통과, 실패·건너뜀 0. TASK의 전체 검사 결과는 PM의 실행 근거로 확인할 항목이다. |

## T-1 · 실제 시작 출력

아래 명령은 현재 작업본의 `./bin/pace.ts`를 절대 경로로 지정하고 각 임시 저장소를 실행 위치로 사용했다. 별도의 `project new one-page-probe` 두 번과 Git 초기화·커밋은 모두 종료 0이었다. 한 장의 제목 아래 항목 여덟 개를 줄 단위로 검사했다. 수동 출력의 셸 인용을 해석해 Codex 마지막 인자 한 개에 한 장 전체가 들어 있는지 확인했다.

| 명령 | 종료 | 관측 |
|---|---:|---|
| `./bin/pace.ts project start P001 --agent codex --no-launch` | 0 | `작업자 세션: --no-launch`, 역할 접두 없이 `[목표]`를 포함한 한 장 |
| `./bin/pace.ts project start P001 --agent codex --role pace-project-lead --no-launch` | 0 | `먼저 .pace/team/agents/pace-project-lead.md를 읽고`와 지문, 이어서 같은 구성의 한 장 |
| `./bin/pace.ts project start P001 --agent codex --launch` | 0 | stub의 `worker-start --spec` 값이 같은 fixture의 수동 마지막 인자와 동일 |
| `./bin/pace.ts project start P001 --agent codex --role pace-project-lead --launch` | 0 | 역할 접두 포함, stub의 `--spec` 값이 같은 fixture의 수동 마지막 인자와 동일 |

출력 발췌

```text
[목표] … PROJECT.md의 목적 … 백로그의 목표·정의를 이룬다.
[완료 정의] 출처 백로그의 정의("항상 ~이다")가 실제 사용 경로에서 관측된다.
[넘지 않을 선] … 비밀 검사·보안 검사를 약하게 하지 않는다. … (푸시·배포·삭제·외부 전송)은 하지 않는다.
[방법] 순서와 방법은 PM이 정한다. 일은 팀 에이전트 … 에게 목표·완료 정의·넘지 않을 선만 주어 맡긴다.
[검토] 태스크마다 구현 전에 계약 검토를 한 번 받는다. 보안·데이터 손실 지적은 항상 처리한다. … 병합 전에는 허브가 다른 제공자의 AI로 전체 변경을 한 번 독립 검토하고 지적별로 한 일을 기록한다.
[한도] … 닿으면 멈추고 추천을 붙여 허브에 보고한다: 한계를 적고 끝낸다, 범위를 줄인다, 문제 해결 담당을 부른다 중 하나.
[로그] 결정과 이유는 … --type decision으로 남긴다. … --type note --by agent로 남긴다.
[허브에 올릴 것] … 결정 주체는 … A로 판정하고 …
```

`TASK.md → 구현 → 테스트`, `upper_review`, `budget_exhausted`, `test_failures`는 네 경로의 지시에서 관측되지 않았다. `node --test --test-name-pattern='작업자 설정 CLI와 실행별 우선순위 및 사전 오류|Orca 안이면 start가 작업자 세션을 띄우고' test/project-harness.test.ts` 종료 0, `tests 2 / pass 2 / fail 0`. 모델 인자와 셸 인용 회귀를 함께 확인했다.

검출력은 임시 소스 사본에서 `node --test --test-name-pattern='every start path hands the one page' test/project-role.test.ts`로 확인했다. 원래 입력의 기대·실제는 종료 0 및 1건 통과였다. 필수 안전 문장 `보안·데이터 손실 지적은 항상 처리한다.`만 삭제한 입력과 `[방법]`에 옛 순서 `TASK.md → 구현 → 테스트`를 넣은 입력은 각각 기대대로 종료 1 및 1건 실패였다.

## T-2 · 역할 원본과 동기화

`git diff HEAD -- .pace/team/agents` 종료 0. `git ls-tree -r --name-only HEAD -- .pace/team/agents` 종료 0. 작업본과 비교한 명단은 양쪽 모두 `pace-backlog-planner`, `pace-implementer`, `pace-project-lead`, `pace-reviewer`, `pace-screen-designer`, `pace-tester`, `pace-troubleshooter`였다. 역할의 `맡는 일`과 선을 명시하는 `하지 않는 일`을 읽었다. 확인한 문장과 위치는 다음과 같다.

| 역할 | 해당 문장과 판정 |
|---|---|
| 백로그 기획자 | 18–27행. 초안과 근거 반환, 기준별 관찰값, 브리프 범위·승인 경계가 결과 중심이다. 25행의 `pace backlog refresh`는 공유 목차 재생성 규칙을 구체화한다. |
| 구현자 | 18–22행. 변경 완료 상태, 실제 검사 결과, 검증 버전을 요구한다. 임시 PACE_HOME은 실행 환경의 선이다. |
| 워크트리 PM | 18–25행. 마감에 필요한 증거, 팀 위임, 반복과 한도에서의 결정, 보안·데이터 손실 처리 기준을 담는다. |
| 검토자 | 18–26행. 독립 판정과 증거를 받는 상태는 명시됐다. 24행은 `tester가 통과시킨 diff`만 구현 후 검토 대상으로 명시해 선행 통과 조건이 남았다. |
| 화면 설계자 | 20–29행. 편집 가능한 Canvas와 plan.json 및 화면의 상태가 명시됐다. 24–27행의 스크래치 렌더, 화면별 canvas-read PNG 육안 확인, ID 확인 도구, 구체적인 검증 명령은 여전히 수행 방법을 지정한다. |
| 테스터 | 18–24행. 계약의 실제 검증과 근거 반환, 임시 환경·미실행 판정의 선, 반복 지적의 인계를 명시한다. |
| 문제 해결 담당 | 18–23행. 검증 가능한 해결안과 근거·추천·불확실성의 반환이 명시됐다. 20행의 `여러 원인 후보를 반증으로 좁힌`은 근거를 갖춘 원인 층의 반환에 더해 도달 방법을 요구한다. |

같은 부류의 지적은 위 세 역할에 모았다. 재현 입력은 현재 `.pace/team/agents/pace-{reviewer,screen-designer,troubleshooter}.md`의 `맡는 일`이다. 기대 결과는 맡은 결과와 지켜야 할 선이 정의되어 있고, 결과에 이르는 방법과 사전 통과 조건을 역할 지시가 지정하지 않는 것이다. 실제로 위 문장들이 방법·검토 진입 조건을 지정한다. 영향은 위임 계약이며, 이 지적의 보안·데이터 손실 영향은 확인되지 않았다.

| 명령 | 종료 | 출력 및 검출력 |
|---|---:|---|
| 작업본에서 `./bin/pace.ts team sync --check` | 0 | `팀 7명 · 두 호스트 생성물 일치` |
| 복제한 팀에서 `./bin/pace.ts team sync --check` → `./bin/pace.ts team sync` → `./bin/pace.ts team sync --check` | 각각 0 | 두 검사에서 일치, 중간 `팀 7명 · 두 호스트 생성물 동기화`. 생성물 14개 SHA-256 전후 일치. |
| 복제한 Claude 생성물 `pace-screen-designer.md`에 임의 행을 붙인 뒤 `./bin/pace.ts team sync --check` | 1 | 기대한 내용 차이 검출. `생성물 내용 차이: .claude/agents/pace-screen-designer.md` |

동기화 검사에는 역할 문장에 남은 절차와 통과 조건을 판독하는 단언이 없다. T-2의 해당 판정은 원본과 diff를 읽은 결과다.

## T-4 · 허브의 예상과 실제

`git diff HEAD -- skills/pace-project-dev/references/coordinator.md` 종료 0. 7행에 지난 로그를 사용해 예상 시간·비용을 정하고 `PROJECT.md` 결정 메모와 사건 로그에 적는다고 명시한다. 이어서 `끝나면 프로젝트 보고에 실제 값을 예상 옆에 나란히 적고`라고 한다. 같은 diff의 30행은 예상·실제 비교를 실험 관측에 포함한다. 기존 기록 위치를 사용하며 새 양식은 추가되지 않았다.

## T-5 · 지정 검사

`node --test test/project-role.test.ts test/project-dev-skill.test.ts test/agent-structured-review.test.ts` 종료 0.

```text
ℹ tests 120
ℹ pass 120
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ duration_ms 94081.318042
```

`PACE_SKIP_BROWSER_E2E=1 npm run check`는 이번 위임에서 PM의 기존 실행으로 지정됐다. 이 판정에서는 실행하지 않았고 해당 작업본의 전체 검사 종료 코드와 원출력은 독립 확인하지 못했다.

## 원출력과 작업본 대조

로컬 증거 루트는 `/tmp/pace-p019-t02.9ItJWdg1/`이다. `probe.log`와 `{no-role,role}-{manual,orca}.{out,spec}`에 시작 명령·종료·원출력과 전달 인자가 있다. `team-check-worktree.out`, `team-check-{before,after}.out`, `team-sync-copy.out`에 동기화 증거가 있다. `targeted.tap`, `harness-start.tap`, `mutation.log`, `mutation-*.tap`에 실행과 음성 대조의 전체 출력을 남겼다.

`git status --porcelain=v1 -uall`의 시작·끝 원출력은 각각 `git-status-start.txt`·`git-status-end.txt`다. 파일 목록에는 이 증거 문서가 추가됐고, 시작에 있던 T02의 `REVIEW-LOG.lock`은 종료에 관측되지 않았다. 전체 `git diff HEAD | shasum -a 256`의 값은 시작 `2408a67e2c322cf410a119a7d737197e31793660765bead98635a2cc11895ac8`, 종료 관측은 `git-diff-end.sha256`에 남겼다. 수행 중 이미 수정 상태였던 `calls/log.jsonl`에 native 호출 행이 추가된 것이 관측됐다. 이 검증 명령은 원본 사건·호출 로그에 쓰지 않았다.

## 사건 노트

원본 작업본의 쓰기 범위가 이 증거 파일 하나로 지정되어 `./bin/pace.ts project log P019 T02 --type note --by agent --msg '…'`는 P019의 로컬 임시 사본에서 실행했다. 첫 시도는 빈 Git HEAD 때문에 종료 1이었고, 임시 초기 커밋 뒤 세 건 모두 종료 0과 `사건 기록`을 확인했다. `note-command.out`과 `log-copy/projects/P019_261129_최소_하네스_실험_준비/log.jsonl`에 증거가 있다. 아래 세 줄이 PM에게 넘기는 원문이다.

시작 지시 두 가지를 실제 CLI에서 꺼내 가짜 Orca가 받은 지시와 대조했고, 지정 테스트 120건과 동기화를 확인했다.

역할 동기화는 맞았지만 역할 본문에 방법과 검토 진입 조건이 남았다. 전체 검사 원출력은 PM 확인 범위다.

다음에는 동기화가 증명하는 범위와 사람 또는 에이전트가 역할 문장으로 판정할 범위를 처음부터 나눠 보겠다.
