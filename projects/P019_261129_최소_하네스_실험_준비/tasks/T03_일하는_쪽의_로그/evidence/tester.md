# P019 T03 독립 테스트 판정

**T-1 통과 · T-2 코드 부분 실패 · S-1 통과.** 두 Git worktree의 Claude 경로 인코딩이 같으면 `done`이 다른 worktree 전사의 시간·토큰을 현재 호출 행에 기록했다.

## 범위와 대상

[Logs](../../../../../docs/PRINCIPLES.md#logs), [BR03](../../../../../backlogs/BL261129_03_최소_하네스_실험_준비/BR03_일하는_쪽의_로그.md), [PROJECT P-4](../../../PROJECT.md), [TASK](../TASK.md)를 대조했다. 호출 기록의 역할·시간·사용량이 학습 근거가 되려면 각 행의 귀속이 맞아야 한다. 위임은 T-1·T-2의 코드와 S-1이며, S-2 실제 관측은 워크트리 PM의 범위다. 이 위임은 직접 받았고 P019 프로젝트 루트에 참여 소통 원장이나 계획 파일이 없었다.

기준 커밋은 `39479bfa791cfc8e506a0768746fab35aa06b61e`이며 미커밋 T03 작업본을 실행했다. 시험 전과 모든 실행 직후의 `git diff HEAD | shasum -a 256`은 모두 `f47da4e897067797b18cf1d71dacd93efd1c76d30749ef5f2d1706ce892d1d32`였다. 아래는 초기 `git status --porcelain=v1 -uall`의 경로를 줄여 쓴 것이다.

```text
 M docs/{AGENT-CALL,TEAM-METRICS,WORK-PROCESS}.md
 M <P019>/{PROJECT.md,calls/log.jsonl,log.jsonl}
 M src/agent/call-hook.ts
 M src/project/{agent-calls,harness,tokens}.ts
 A src/project/team-calls.ts
 M test/{project-harness,project-role}.test.ts
?? <T03>/{TASK.md,REVIEW-LOG.jsonl,REVIEW-LOG.lock,review-records/R1.json}
?? <T03>/evidence/{REVIEW-LOG.jsonl,post-review-diff.md,review-records/R1.json}
```

최종 대조에서는 `?? <T03>/evidence/tester.md`가 추가됐고 `?? <T03>/REVIEW-LOG.lock`이 사라졌다. 이미 변경 상태였던 P019 호출 원장에 T03 `pace-reviewer`의 `verify` 행 1건이 추가돼 최종 전체 diff SHA-256은 `81d6a3bfe7500b4883c7ea4b17c795ac0da1cb621e959b476258dd2ddcf43240`이었다. 최종 `git diff HEAD -- src test docs`의 SHA-256은 `55016f79e00edfa5c76014cb5a1752eb849fecf408b2c867a10e52d44629af64`다. 테스터가 작업본에 쓴 파일은 이 증거 문서 한 건이다.

macOS arm64, Node `v24.22.3`, Git `2.55.0`에서 실행했다. `env -i`로 시작해 임시 `HOME`, `USERPROFILE`, `PACE_HOME`, `CLAUDE_CONFIG_DIR`, 빈 Git 설정 파일과 임시 저장소만 사용했다. Claude 입력은 합성 JSONL과 meta JSON이고, 직접 CLI 시험은 `--no-launch`로 실행했다.

## 기준별 판정

| 기준 | 판정 | 관찰 |
|---|---|---|
| T-1 팀장 행 | 통과 | 역할 시작 후 `agent=pace-project-lead`, `task=T01`, `route=manual` 행 1건. 최초 done의 경과 233ms와 일치. 입력 8·출력 100이 태스크 stats와 일치. 재실행 뒤 원장 바이트 동일. 샘플이 없으면 토큰 미확인, 역할이 없으면 원장 없음. |
| T-2 native 보강·역할 집계 | 실패 | 일치하는 native 행의 5,000ms·입력 4·출력 31 보강과 두 역할의 stats 집계는 통과. 전사·프롬프트 불일치, 외부 링크 3종, 원문 미포함 대조도 통과. **별도 worktree의 전사 `cwd`가 명시돼도 경로 인코딩이 겹치면 보강됨.** |
| S-1 | 통과 | 고정 시각 10초·30초·40초, 유/무 토큰 샘플, 역할 유/무 및 재실행 단언이 통과. 임시 사본에서 시간 +1,000ms 결함을 주입했을 때 관련 2건이 실패했다. |
| S-2 · T-3 | 미실행 | 실제 P019의 native 호출·stats·사건 관측은 워크트리 PM 범위. |
| S-3 · T-4 | 미실행 | 위임한 집중 검사만 실행. 전체 검사, 다른 OS와 실 Claude·Orca 실행은 미확인. 구현 후 독립 코드 리뷰는 별도 판정이다. |

## 실제 CLI 실행

원시 증거 루트는 `/private/tmp/pace-p019-t03-tester.weWkzJ9m`이다. 아래에서 `$PROBE`는 이 경로, `$SOURCE`는 검사 대상 P019 worktree다. `confirm/probe.mjs`가 각 자식 CLI에 임시 환경을 지정한다. CLI의 실제 argv, cwd, 종료 코드, stdout·stderr는 `$PROBE/confirm/{role-native,no-role,role-no-samples}/commands/*.json`에 저장했다. 실험 전체 출력은 `$PROBE/confirm/probe.log`다.

```sh
node "$PROBE/confirm/probe.mjs" "$SOURCE" "$PROBE/confirm"
```

각 임시 저장소에서 `git init -q -b main` 후 역할이 있는 경우 `"$SOURCE/bin/pace.ts" team new pace-project-lead --role lead`를 실행하고 원본을 커밋했다. main에서 프로젝트를 만들고, start가 만든 worktree에서 task 이후 명령을 실행했다.

| 실제 명령 (`$SOURCE/bin/pace.ts` 사용) | 종료 | 출력 발췌 |
|---|---:|---|
| `project new tester-role-native` | 0 | `P001` 생성 |
| `project start P001 --agent claude --no-launch --role pace-project-lead` | 0 | `작업자 세션: --no-launch — 작업자 도구 claude (명령 옵션)` |
| `project task P001 verify-logging` | 0 | `P001 T01: …/T01_verify-logging/TASK.md` |
| `project done P001 T01` 최초 | 0 | `P001 T01 완료` |
| `project stats P001`, `project stats P001 --json` | 각각 0 | 아래 역할 집계, JSON의 `T01` Claude Code 토큰 8·100 |
| `project done P001 T01` 재실행 | 0 | `바뀐 파일 없음 — 이미 완료` |
| 역할 없는 fixture의 `project start P001 --agent claude --no-launch`, `project task P001 verify-logging`, `project done P001 T01` 2회 | 각각 0 | 두 번째 done 뒤에도 `calls/log.jsonl`이 없음 |
| 토큰 샘플 없는 fixture의 역할 start → task → done | 각각 0 | 팀장 행 1건의 `input`, `output`, `total`이 모두 `{ "value": null, "source": "unknown" }` |

```text
task_start 2026-11-29T11:55:41.560Z
first done 2026-11-29T11:55:41.793Z
| T01 | Claude Code | 8 | 0 | 0 | 100 | 0 | 0 |
| pace-project-lead | claude | 1 | 233 | 8 | 100 | 미확인 (미확인 1건) |
| pace-implementer | claude | 6 | 5000 (미확인 5건) | 4 (미확인 5건) | 31 (미확인 5건) | 미확인 (미확인 6건) |
```

일치하는 행은 `fixture-session / valid / prompt-one`을 해시한 ID를 사용했다. `agent-valid.jsonl`에 5초 간격으로 두 기록을 놓고 `agent-valid.meta.json`에 `finished=true`를 넣었다. done 뒤 그 행은 `completed`였으며 `duration_ms=5000`, `input=4`, `output=31`의 출처는 모두 `tool`이었다. 전사가 없는 행과 같은 agent에서 prompt가 다른 행은 각각 기존 행과 동일했다. 외부를 가리키는 `agent-*.jsonl`, `subagents` 디렉터리, `agent-*.meta.json` 링크 3종 모두 행이 그대로였다. 호출 로그에 합성 전사 본문 표식과 확인한 호스트 ID 문자열이 없었다. 재실행 전후 원장이 바이트 단위로 같았다. SHA-256은 `f3945ed860d7565ef54b517913e548137a3655c68923eab6abfbf8888b4a46fb`다.

## T-2 차단 지적

**입력.** 임시 검사 worktree `app.wt/P001`에서 `git worktree add --detach <같은 부모>/app-wt/P001 HEAD`로 별도 worktree를 만들었다. Git 종료 0, 출력 `HEAD is now at 1f1df5f docs(P001): 정의 — 착수`. 두 경로는 Claude 규칙에서 같은 디렉터리 이름으로 인코딩된다. 현재 호출 원장에는 `fixture-session / foreign / prompt-one`으로 계산한 ID `7ddfb8862900f018492b8f549360a596da62e18b7a6f5fc4fb5b2b60355d9092`의 미확인 행을 추가했다. 공용 인코딩 폴더의 `fixture-session/subagents/agent-foreign.jsonl` 양쪽 기록에 실제 `cwd`로 별도 worktree인 `app-wt/P001`을 넣고, meta는 `finished=true`로 두었다. 검사 worktree의 전사로 쓸 수 있는 동일 ID의 별도 기록은 마련하지 않았다.

**기대.** `app.wt/P001`에서 `project done P001 T01`을 재실행해도 이 행은 `status=unknown`, 시간과 입력·출력 토큰은 `null`이어야 한다.

**실제.** CLI는 0으로 종료했고 행은 `completed`, 5,000ms, 입력 99, 출력 31로 바뀌었다. 해당 단언이 실패해 전체 독립 probe는 **종료 1, 8 통과·1 실패**였다. 같은 현상을 별도 디렉터리로 먼저 재현한 뒤 실제 Git worktree로 확인했다. `src/project/tokens.ts:106`은 인코딩된 폴더명을 선택하고, `:125`는 전사의 ID를 매칭한다. 그 사이 실제 `entry.cwd`를 대조하지 않는다. 증거는 `$PROBE/confirm/probe.log`의 `cwd expected`, `foreign row expected`, `FAIL`과 `role-native/commands/14-cwd-collision-done.json`에 있다.

**영향.** 보안·데이터 무결성 지적이 있다. 다른 worktree의 수치가 현재 태스크의 호출 원장에 귀속되고 미확인 상태를 덮는다. 전사 원문 유출이나 파일 삭제·손실은 관측되지 않았다.

HANDOFF: pace-project-lead | 인코딩이 충돌하는 다른 worktree 전사 부류의 계약 판정 및 재검증 | TASK T-2의 동일 worktree 조건과 위 재현

현 계약의 적용과 재검증 주체는 워크트리 PM이다. 이 부류를 T-2 안에 두고 실제 cwd 불일치가 보강을 막는지 확인하는 안을 추천한다. 두 worktree가 같은 저장 폴더를 공유할 수 있기 때문이다. 귀속 조건을 완화하는 선택은 A-1의 기준 변경으로 owner 결정이 필요하다.

## 집중 검사와 검출력

| 실행 | 종료 | 결과 |
|---|---:|---|
| `node --test --test-name-pattern="done 호출 행\|lead" test/project-harness.test.ts test/project-role.test.ts` | 0 | 28 통과, 실패·건너뜀 0. `$PROBE/focused.log` |
| `node --test --test-name-pattern="done writes the worker role's own call row" test/project-role.test.ts` | 0 | 1 통과, 실패·건너뜀 0. 앞 필터에 CLI 통합 테스트 이름이 포함되지 않아 별도 실행. `$PROBE/integration.log` |
| 임시 소스 사본에서 `node --test --test-name-pattern='done 호출 행' test/project-harness.test.ts` | 1 | 경과 시간 +1,000ms 변형으로 `expected 20000, actual 21000`. 관련 두 단언이 실패하고 native 단언 1건은 통과. `$PROBE/mutation.log` |

변형은 `$PROBE/mutant/src/project/team-calls.ts`에서 `Date.parse(firstDone) - Date.parse(started)`에만 적용했다. 변경된 기존 테스트는 없으며, 기존 회귀 사례와 새 테스트가 같은 명령에서 실행됐다. 현재 저장소의 집중 검사는 위 cwd 충돌을 검출하지 못했다.

## 테스터 메모

임시 저장소에서 done과 stats를 돌려 팀장 행 1건과 native 보강을 확인했다. 다른 worktree와 Claude 경로 인코딩이 겹치면 사용량이 섞였다. 다음에는 두 worktree의 충돌 입력을 회귀 시험에 넣겠다.

위 메모는 임시 P019 Git 저장소에서 `"$SOURCE/bin/pace.ts" project log P019 T03 --type note --by agent --msg "pace-tester: …"`로 기록했다. 빈 Git 저장소의 첫 시도는 HEAD가 없어 종료 1이었고, 임시 초기 커밋 후 종료 0과 `사건 기록`을 확인했다. 최종 사건은 `$PROBE/note-repo/projects/P019_261129_최소_하네스_실험_준비/log.jsonl`에 있다. 실제 P019 사건 로그는 위임의 파일 쓰기 범위에 포함되지 않는다.
