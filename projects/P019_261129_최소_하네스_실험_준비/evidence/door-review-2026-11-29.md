# 병합 전 독립 검토 (2026-11-29)

main으로 들어가기 전에 다른 제공자가 전체 변경을 한 번 본 기록이다. 대상 `0ce8e42..efe7821`, 검토자 Codex(gpt-6.2-sol, effort medium, 읽기 전용), 191초, 약 16만 토큰. 판정은 fail이었고, 허브 PM이 지적마다 아래처럼 정한 뒤 병합했다(owner 위임 — owner가 직접 답한 것이 아니다). 보안·데이터 손실로 분류된 지적은 없다.

## 허브의 처리

| # | 검토자의 분류 | 허브 판단 | 이유 |
|---|---|---|---|
| 1 | 완료 정의 위반(문이 약해짐) | 설계된 동작 | owner 결정 2026-11-29: main을 반영한 뒤에는 기계 검사만 돈다. 전체 검사는 반영 전에 기준 브랜치의 선언으로 한 번 돈다(`harness.ts` `executionCommand`는 기준 브랜치 선언이 먼저다). 남는 사실: 기계 검사를 선언하지 않은 저장소는 반영 뒤 아무 검사도 돌지 않는다 — owner 보고에 적는다 |
| 2 | 완료 정의 위반 | 문구를 고칠 일 | PM이 먼저 main을 반영하고 finish를 돌리면 전체 검사가 반영된 작업본에서 돈다. 검사가 더 넓게 도는 쪽이라 해가 없다. "반영 전에 한 번"이라는 문장을 정비 프로젝트에서 고친다 |
| 3 | 그 밖 | 문제 아님 | 사용자 예외와 TASK.md 실행 비트 변경이 함께 있어야 닿고, 결과는 문서 파일의 모드뿐이다 |
| 4 | 그 밖 | 정비 프로젝트에서 고침 | 마감 문서가 없으면 병합 미리보기가 그 사실을 말해야 한다 |
| 5 | 완료 정의 1 | 정비 프로젝트에서 고침 | 커밋 훅의 알림도 사건 로그에 남긴다 |
| 6 | 완료 정의 1 | 정비 프로젝트에서 고침 | done이 백로그 문서의 형식 때문에 멈추는 세 곳을 알림으로 바꾼다 |
| 7 | 완료 정의 4 | 정비 프로젝트에서 고침 | Codex 호스트의 팀 역할 호출과 마지막 done 뒤에 끝난 호출이 로그에 안 남는다. Codex로 워크트리 PM을 띄우기 전에 필요하다 |
| 8 | 완료 정의 4 | 한계로 둠, 정비 프로젝트에서 다시 봄 | 팀장 행의 토큰에 하위 에이전트 몫이 섞인다(T03이 남긴 한계와 같다) |

완료 정의 1("항상 실패하지 않는다")과 4("항상 남는다")는 대부분의 경로에서 성립하지만 5~8의 경로에서는 아직 아니다.

## 검토 원문

**예. `0ce8e42` 대비 main 진입 보호가 약해졌습니다.** 전체 검사만 선언한 저장소에서는 rebase 후 회귀를 차단하던 검사가 사라졌습니다. 사용자 예외 경로에서는 검토 대상 파일의 모드 변경이 알림으로 내려갔고, 프로젝트 마감 문서가 빠져도 그 사실이 병합 미리보기에 표시되지 않습니다.

검토 범위는 `0ce8e42..efe7821`입니다. 판정은 읽기 전용 diff와 코드 경로 추적에 근거합니다.

## main 진입 보호

1. **`breaks-definition` · rebase 후 회귀가 main에 들어갈 수 있습니다.** `검사`만 선언한 저장소에서 프로젝트와 main에 각각 통과하는 변경을 커밋합니다. 두 변경이 합쳐질 때만 회귀가 발생하면, P019의 `finish`는 rebase 전 전체 검사를 통과하고 rebase 후 검사를 생략합니다. 이후 승인된 `merge`는 그 커밋을 fast-forward합니다. 기준 버전의 `finish`는 `기계 검사`가 없을 때 rebase 후 `검사`를 실행해 같은 회귀를 막았습니다. worktree에만 `기계 검사`를 새로 선언한 경우에도 기준 버전은 전체 검사를 우선했지만 P019는 새 기계 검사를 실행합니다. 또 main 직접 마감은 기준 버전에서 실행하던 선언된 `기계 검사`를 건너뛰므로, 전체 검사와 별개의 기계 검사가 실패해도 완료 커밋을 만들 수 있습니다. [harness.ts:1803](src/project/harness.ts:1803), [harness.ts:2035](src/project/harness.ts:2035), [harness.ts:2244](src/project/harness.ts:2244), [project-harness.test.ts:964](test/project-harness.test.ts:964)

2. **`breaks-definition` · 안내된 수동 반영 순서에서는 전체 검사가 main 반영 뒤에 실행됩니다.** main이 앞선 상태에서 프로젝트 스킬의 지시대로 PM이 먼저 rebase 또는 merge한 뒤 `finish`를 실행합니다. `finish`는 이미 반영된 작업본에서 전체 검사를 실행합니다. 전체 검사 **반영 전 1회**, 반영 뒤 **기계 검사만**이라는 완료 정의가 문서가 안내하는 경로에서 성립하지 않습니다. [SKILL.md:66](skills/pace-project-dev/SKILL.md:66), [harness.ts:1635](src/project/harness.ts:1635), [harness.ts:1835](src/project/harness.ts:1835), [harness.ts:1986](src/project/harness.ts:1986)

3. **`other` · 사전 검토 예외 경로에서 파일 모드 보호가 약해졌습니다.** 앞선 사전 검토에서 허가를 받은 뒤 재검토 실패에 대해 유효한 사용자 예외를 기록한 태스크가 대상입니다. 여기서 `TASK.md`의 실행 비트까지 바뀌면 기준 버전은 모드 불일치로 차단했습니다. P019는 일반 허가 경로에서는 모드 불일치를 차단하지만, 예외 경로에서는 같은 불일치를 원문 확인 실패로 반환합니다. 그 메시지는 알림으로 분류됩니다. `100755`도 앞단의 일반 파일 검사에는 통과하므로, 실행 비트 변경이 태그 커밋과 `finish`를 지날 수 있습니다. 사용자 예외와 모드 변경이 함께 필요한 드문 경로입니다. 확인한 영향은 검토한 파일 모드와 다른 모드의 병합 허용입니다. [pre-review.ts:307](src/project/pre-review.ts:307), [pre-review.ts:329](src/project/pre-review.ts:329), [harness.ts:1376](src/project/harness.ts:1376), [harness.ts:1582](src/project/harness.ts:1582)

4. **`other` · 마감 문서가 빠지면 병합 승인 화면의 정보가 줄어듭니다.** `PROJECT-CLOSE.md`를 빠뜨린 채 나머지 조건을 충족해 `finish`하면 병합 대기가 됩니다. main의 미리보기는 그 파일에서 기준 대조·보안·남은 일을 추출하며, 파일이 없으면 세 항목과 누락 안내가 모두 빠집니다. 기준 버전은 마감 문서 누락을 `finish`에서 차단했습니다. 승인 대상 SHA, 환경 선언 변경, worktree 제거 시 지워질 항목을 보여 주는 경로는 유지됩니다. [harness.ts:1941](src/project/harness.ts:1941), [harness.ts:2184](src/project/harness.ts:2184), [harness.ts:2195](src/project/harness.ts:2195)

비밀 탐지 규칙과 제외 목록에는 변경이 없습니다. `finish`의 프로젝트 폴더 비밀 탐지와 선언된 보안 검사 명령도 실패 시 차단을 유지합니다. [secret-scan.ts:15](scripts/secret-scan.ts:15), [harness.ts:1753](src/project/harness.ts:1753), [harness.ts:1974](src/project/harness.ts:1974)

## 워크트리 명령과 호출 원장

5. **`breaks-definition` · 태그 커밋의 알림이 사건 로그에 남지 않습니다.** `TASK-CLOSE.md`에 빠진 항목이 있는 태스크를 정상 태그로 커밋하면 훅이 알림을 출력하고 커밋을 허용합니다. 훅 경로는 사건 기록을 담당하는 `observed`를 건너뜁니다. 별도로 `check`나 `done`을 실행할 때까지 기다리더라도 커밋 시점에 발견한 항목의 로그는 생기지 않습니다. 변경된 테스트도 훅이 로그를 쓰지 않는다고 명시합니다. [harness.ts:789](src/project/harness.ts:789), [harness.ts:2432](src/project/harness.ts:2432), [project-harness.test.ts:2146](test/project-harness.test.ts:2146)

6. **`breaks-definition` · `done`은 여전히 문서 형식 오류로 실패합니다.** 백로그에서 시작한 태스크의 BR 문서에서 `- 상태:` 줄을 빠뜨리거나 `진행 현황` 행을 편집하다 중복시키면, `done`은 예외로 종료하고 완료를 기록하지 않습니다. 현재 BL 형식과 이전 단계형 백로그 양쪽에 이 차단이 남아 있습니다. 태스크 폴더는 남고 `TASK.md`가 빠진 경우에도 `done`은 종료하며, `check`가 모은 알림은 사용자에게 반환되지 않습니다. [harness.ts:1083](src/project/harness.ts:1083), [harness.ts:1102](src/project/harness.ts:1102), [harness.ts:1119](src/project/harness.ts:1119)

7. **`breaks-definition` · Codex의 팀 역할 호출과 마지막 `done` 뒤의 호출 측정이 빠집니다.** 지원되는 `--agent codex`로 시작한 PM이 저장소의 Codex 팀 역할을 호스트에서 직접 호출하면, 자동 호출 훅은 Claude만 분기하므로 그 역할의 행을 만들지 않습니다. Claude에서도 마지막 `done` 시점에 백그라운드 자식 구간이 아직 닫히지 않았다면 보강을 건너뜁니다. 이후 자식이 종료되고 PM이 `finish`로 가면 보강이 다시 실행되지 않아 시간과 토큰이 미확인으로 남을 수 있습니다. [call-hook.ts:134](src/agent/call-hook.ts:134), [team-calls.ts:54](src/project/team-calls.ts:54), [tokens.ts:188](src/project/tokens.ts:188), [harness.ts:2436](src/project/harness.ts:2436)

8. **`breaks-definition` · Claude 팀장과 자식의 토큰 귀속이 섞입니다.** Claude 팀장이 같은 worktree에서 구현자를 호출하고 `done`을 실행하면, 팀장 행은 자식 전사까지 재귀적으로 읽은 **태스크 전체** 토큰을 팀장 사용량으로 기록합니다. 같은 자식은 자기 호출 행에도 집계됩니다. 또한 여러 모델 요청을 한 자식의 경우, 훅이 주는 마지막 요청의 토큰이 이미 있으면 전체 전사 합으로 보강하지 않고, 훅이 늦게 오면 기록된 전사 합을 마지막 요청 값으로 덮을 수 있습니다. 결과적으로 팀장 행에 자식 사용량이 포함되고 자식 행은 실제 호출보다 적게 기록될 수 있습니다. [team-calls.ts:29](src/project/team-calls.ts:29), [tokens.ts:84](src/project/tokens.ts:84), [team-calls.ts:65](src/project/team-calls.ts:65), [agent-calls.ts:114](src/project/agent-calls.ts:114), [AGENT-CALL.md:47](docs/AGENT-CALL.md:47)

정의 3의 한 장짜리 시작 지시는 Orca 실행과 수동 실행 모두에 전달되며, 팀 에이전트에게 일을 맡기도록 명시합니다. [harness.ts:701](src/project/harness.ts:701), [harness.ts:751](src/project/harness.ts:751), [harness.ts:764](src/project/harness.ts:764)

VERDICT: fail
