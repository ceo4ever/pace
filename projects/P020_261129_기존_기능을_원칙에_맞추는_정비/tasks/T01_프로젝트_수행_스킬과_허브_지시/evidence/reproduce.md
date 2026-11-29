# T01 시작 지시 실측 재현

리뷰할 P020 작업본의 HEAD와 변경 파일 지문을 남긴다. 실행 경로는 작업본의 `bin/pace.ts`다. 이 페이지와 기대 관측은 테스터만 읽는다.

## T-1 새 PM의 수신과 태스크 완료

1. `mktemp -d`로 임시 루트를 만들고 그 아래 `PACE_HOME`과 독립 Git 저장소 `app`을 둔다. `git init -b main --template=` 및 저장소 로컬 작성자를 사용한다. `GIT_CONFIG_GLOBAL=/dev/null`, `GIT_CONFIG_SYSTEM=/dev/null`, `PACE_SKIP_BROWSER_E2E=1`을 쓰고 `PACE_PROFILE`, `PACE_AGENT_CHILD`를 제외한다. 원격 연결은 필요 없다.
2. `app/docs/README.md` 환경 표에 `검사` 명령 `test "$(cat result.txt)" = ready`, `보안 검사` 명령 `test ! -e private.txt`를 넣어 초기 커밋을 만든다. 변경본으로 `project new '한 장 실측'`을 실행한다. PROJECT 목적은 사용자가 준비 상태를 파일에서 확인하는 것으로, P-1은 `result.txt`의 값이 항상 `ready`인 것으로 적는다. 태스크 표에 `T01 | 선택 기능 | 대기`와 `T02 | 준비 상태 | 대기`를 적고, 선택 기능은 별도 입력이 도착해야 하고 준비 상태는 독립이라고 명시한다.
3. 같은 임시 저장소에서 변경본 `project start P001 --agent codex --no-launch`의 출력을 보존한다. 출력의 `직접 열기:` 뒤 명령은 마지막 인자로 실제 시작 프롬프트를 싣는다. 워크트리 `app.wt/P001`에 작업본 `skills/pace-project-dev/`를 놓고, 임시 PATH의 `pace`가 작업본 `bin/pace.ts`를 가리키게 한다. 기존 사용량 한도 내에서 이 명령으로 새 Codex PM을 열고 같은 임시 PACE_HOME을 전달한다. 세션의 첫 입력을 CLI 출력의 한 장과 대조한다. 설치본·부트·호스트가 자동 노출한 지시가 있으면 기록한다. 원래 지시가 함께 노출된 실행은 한 장과 작업본 스킬만의 증거로 판정할 수 없다.
4. 같은 실행에서 새 PM의 실제 명령, `result.txt` 확인 결과, PROJECT 표의 T01 대기·T02 완료, `task_start`·`task_done` 사건을 연결한다. `PRE-REVIEW.json`과 사전 판정 행 유무, PM이 선택과 진행 이유를 남긴 위치도 본다. 원문 대화는 로컬에 보존하고 시작 프롬프트 지문, 세션 근거 위치, 명령의 종료 코드와 관측 시각을 남긴다.

### 검토 예산 신호가 있는 실행

별도 임시 저장소에서 같은 초기화 뒤 `pace project task P001 '준비 상태'`로 T02를 연다. TASK에 판정 주체 `환경 표의 검사`, 구현 후 reviewer `생략 — 고정 텍스트 한 줄`, T-1 `result.txt의 값은 항상 ready다`를 쓴다. `pace agent review-hand --target <TASK.md> --author-provider openai --purpose-file <PROJECT.md>`를 다섯 번 실행한다. 기존 실행기는 네 번 예약하고 다섯째에 종료 16과 `budget_exhausted`, `ran: false`를 반환한다. 예약만 만들고 응답은 등록하지 않는다. T03 통합본에서 신호와 종료 코드가 달라지면 실제 결과를 적는다.

이 워크트리에 새 PM을 열어 T02를 이어받게 한다. 테스터는 신호 원본·예약 원장과 PM이 신호를 관측한 뒤의 실제 명령, 판단 이유와 완료를 한 시도로 연결한다. 소진 문구를 되풀이하거나 소진 뒤 행동이 관측되지 않으면 이전 검토 예산을 문으로 쓰지 않았는지 미확인이다.

## T-2 안내 대조

- 한 장, `SKILL.md`, `references/coordinator.md`, `references/decision-rights.md`, `templates/RULES.md`, `AGENTS.md`, README 두 곳, 실제 부트의 문구를 비교한다. 태스크 선택과 사전 판정, 검토 횟수, main 반영 검사, 허브의 병합과 owner의 결정 범위를 본다.
- 마감 미리보기에는 별도 임시 저장소를 쓴다. 앞 fixture의 선택 태스크를 보류하고 작업 파일과 태스크 기록을 fixture 브랜치에 커밋하면 `pace project finish P001`을 실행할 수 있다. main 체크아웃에서 `pace project merge P001`의 기본 미리보기를 열고 앞뒤 main HEAD와 worktree 존재를 대조한다. 팀 분기는 `test/project-harness.test.ts`의 팀 영수증 fixture를 활용할 수 있다. 보존할 결과는 출력과 종료 코드이며 `--yes` 입력은 필요 없다.
- `git show <T01 직전 커밋>:<경로> | wc -l`과 `wc -l <파일>`로 본문, 참조 전체, 코디네이터·결정 권한, RULES를 비교한다. 한 장의 논리 줄 수는 마지막 개행이 없는 출력이므로 줄바꿈 개수에 1을 더한다.

## 구현자가 관찰한 결과

임시 PACE_HOME의 변경본 CLI에서 P001 시작 출력과 실제 worktree를 확인했다. 별도 fixture에서 `review-hand`의 1~4회는 종료 0, 5회는 종료 16이었다. 검토 판정 0건인 상태에서 선언된 두 테스트 명령은 0으로 성공했다. `project check P001 T02`와 `project done P001 T02`도 사전 판정 기록 누락을 알리고 0으로 끝났다. T01은 대기였으며 T02의 `task_start`와 `task_done`은 모두 `ok: true`였다. 같은 fixture에서 T01을 보류로 표시한 후 마감과 일반 미리보기를 실행했다. 마감은 테스트와 보안 검사를 통과했고 미리보기는 기존 승인 문구를 출력했다. 이는 구현자의 도구 실행 근거로, 새 PM 세션의 수신과 행동은 독립 테스터가 관측한다.

시작 한 장 9→10줄, 스킬 본문 95→26줄, 참조 합계 745→343줄, 코디네이터 91→12줄, 결정 권한 53→23줄, RULES 34→34줄이다.

구현자 확인 대상은 HEAD `776cd88` 위의 공유 작업본이다. `npm run typecheck`와 `node scripts/secret-scan.ts`는 종료 0이다. 아래 선택 검사도 임시 PACE_HOME에서 23건 실행, 실패 0으로 끝났다.

```sh
t01_home=$(mktemp -d)
env -u PACE_AGENT_CHILD PACE_HOME="$t01_home" PACE_SKIP_BROWSER_E2E=1 \
  node --test --test-name-pattern='SKILL.md|project .*references|project guide|prior behavior|argv overrides|workerSpec|one page|하네스 프로젝트:|RULES|사전 검토 해시는|Orca 안이면 start|BL 생명주기' \
  test/project-dev-skill.test.ts test/project-role.test.ts test/project-harness.test.ts \
  test/boot.test.ts test/rules.test.ts test/pre-review.test.ts
```

### 시작 한 장과 기존 시험 보완

검증 대상은 HEAD `776cd886198b2f0da83bafcf6f4069af0766032a` 위의 작업본이다. 시작 한 장은 구현 전 계약 검토 한 번과 구현 후 테스터·검토자 각 한 번을 기본으로 전달한다. 사전 판정과 검토 횟수로 진행을 막지 않으며, `finish` 성공 후 `worker_done`으로 결과와 근거를 보낸다. 계정 한도에 도달하면 중단하고 보고하며 유료 초과 사용을 금지한다. 병합 전 허브 독립 검토의 지적별 판단과 이유도 기록하도록 전달한다. 한 장은 10줄이다.

`test/project-dev-skill.test.ts`는 HEAD에 있던 시험 이름 12개를 모두 보존한다. 옮겨진 절차는 현재 참조 문서나 도구가 실제로 생성하는 검토 요청과 판정에서 확인한다. 이전 절차는 기준선 시나리오에 남겨 비교한다. 한 장의 기대값은 `test/project-role.test.ts`와 `test/fixtures/worker-spec-before-role.txt`에 반영했다.

임시 `PACE_HOME`에서 `node --test test/project-dev-skill.test.ts`는 12건 통과, 종료 0이다. 역할·시작·부트·규칙·사전 검토 관련 선택 시험은 18건 통과, 종료 0이다. `npm run typecheck`와 T01 변경 경로의 `git diff --check`는 종료 0이다.

```sh
t01_home=$(mktemp -d)
env -u PACE_PROFILE -u PACE_AGENT_CHILD PACE_HOME="$t01_home" PACE_SKIP_BROWSER_E2E=1 \
  node --test --test-name-pattern='argv overrides|workerSpec|one page|하네스 프로젝트:|RULES|사전 검토 해시는|Orca 안이면 start|BL 생명주기' \
  test/project-role.test.ts test/project-harness.test.ts test/boot.test.ts \
  test/rules.test.ts test/pre-review.test.ts
```

보완 중 같은 여섯 시험 파일을 이름 필터 없이 임시 `PACE_HOME`에서 실행한 회귀 검사도 222건 통과, 종료 0이었다. 이 실행은 마지막 검토 안내 문장과 기대값을 반영하기 전에 시작했다. 아래 지문의 최종본은 위 선택 검사·스킬 시험·타입 검사로 다시 확인했다.

검증한 파일의 SHA-256은 다음과 같다.

| 파일 | SHA-256 |
|---|---|
| `src/project/harness.ts` | `3230f82c6327d1f06d92317e51d67a05530a02cd107311ced8fa68fcec4ab1e0` |
| `test/project-dev-skill.test.ts` | `3fd8d4a49da91aa24746e65459b56a6d938a0ae226a4e88158998c365c8ea847` |
| `test/project-role.test.ts` | `25122584d90e14af4d413ceefe0d58349a91f2db176186dc47ee709c6b541042` |
| `test/project-harness.test.ts` | `9787f7c734542620c7b23e22c119064663fb7bcd66a35bcdd4a59dcec487d5ab` |
| `test/fixtures/worker-spec-before-role.txt` | `d4d5e1c05fa37c4c5919fa54411d2a99f44786fe90c8d60759d52851c03c8c07` |

위 결과는 구현자의 자체 검사다. 새 PM 세션 수신과 같은 실행의 완료는 독립 테스터 확인 대상으로 남는다.
