```text
판정: **fail**

독립 목표 대조: **맞음** — TASK.md를 열기 전에 BR01과 제품 변경·증거를 대조했다. 새 프로젝트가 커밋된 단일 lead를 역할 칸에 기록하고, 그 값이 시작 지시와 팀 측정으로 이어지는 흐름은 owner Q2와 일치한다.

목표 달성: **달성** — 정상 팀의 실제 Orca 세션에서 제우스 프로필 첨부와 지정 lead 본문 전체 수신을 원문으로 확인했다. 연결된 start 사건에는 `teamMetricsVersion: 1`이 남았다. 손상된 팀을 처리하는 계약은 T-2에서 실패했다.

기준:

- **T-1 pass** — 예약 `resources.md`가 있어도 lead 이름과 템플릿 주석이 남았고, start가 `role.source: project`로 선택했다. 임시 사본에서 자동 채움을 제거하자 S-1 세 건이 실패했다.
- **T-2 fail** — 정확한 경로명의 `.pace`·`.pace/team`·`.pace/team/agents`가 파일·심볼릭 링크·gitlink인 경우와 구성원 경로가 손상된 경우는 빈칸으로 처리됐다. 그러나 대소문자를 구분하지 않는 macOS 임시 저장소에서 정상 `.pace/team/pm.md`와 `.pace/team/Agents`를 함께 커밋하면, `Agents`가 파일이든 심볼릭 링크든 `new`는 종료 0으로 `pm`을 채웠다. 이어 `start --no-launch`는 worktree를 만든 뒤 팀 경로 오류로 종료 1이었다. `ls-tree`의 소문자 경로 조회는 `Agents`를 놓치고, 체크아웃의 파일시스템은 두 이름을 같은 경로로 해석한다. 역할 칸을 비운 파일 대조에서는 start가 종료 0이었다. [worker-role.ts](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/team/worker-role.ts:43) · [store.ts](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/team/store.ts:23)
- **T-3 pass** — 가짜 Orca에서 시작 지시의 경로·지문, 모델·effort, 측정 사건과 팀 계약을 확인했다. 측정 값을 제거하자 S-3이 실패했다. 실제 launch는 다시 실행하지 않고 원문을 대조했다. `hook` mask는 프로필 수신을, `lead` mask는 정의 수신을 각각 미확인으로 바꿨다.
- **T-4 pass** — 기존 빈칸은 역할과 측정 없이 시작했다. Cursor는 worktree·브랜치·Orca 호출 전에 거부됐고, 역할과 측정이 없는 실패 감사 행 한 건만 남았다. 팀 계약은 거짓이었다. Cursor 거부를 우회하자 S-4가 실패했다.
- **T-5 pass** — PM의 전체 검사 6회차는 종료 0, 1,547건 통과, 18건 건너뜀, 실패 0건이다. 이 환경에서는 daemon 단독 시험도 루프백 `listen EPERM`으로 실패해, 전체 검사는 PM 기록과 직접 실행한 타입·대상·회귀 검사로 판정했다. [check.md](/Volumes/Data/AiStudio/workspace/pace.wt/P018/projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/tasks/T01_새_프로젝트의_작업자_역할_채우기/evidence/check.md:15)

signals: 타입 검사 통과, 대상 **17/17**, 지정 회귀 **148/148**. `same_class=true`, `superficial_fix=false` — 이번 수정은 정확한 이름의 `agents` 파일·링크·gitlink를 막고, 자체 유형 검사를 제거하면 새 S-2가 실패한다. 같은 경로 손상이 대소문자 별칭을 통해 후보 조회에서 빠지는 경우가 남았다.

`project/P018`의 시작·종료 `git diff | shasum -a 256`은 모두 `77920489540263e8a09c52d8127880247036038ae844a952d65345d9d32c7c8f`였다. 구현 변형과 추가 시험은 `mktemp` 사본에서 수행했다. 두 시점의 `git status --short`도 아래와 동일했다.

```text
 M .pace/memory/status.md
 M backlogs/dashboard/data.js
 M projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/PROJECT.md
 M projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/log.jsonl
 M src/project/harness.ts
 M src/team/worker-role.ts
 M test/project-role.test.ts
?? projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/calls/
?? projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/tasks/
```
```
