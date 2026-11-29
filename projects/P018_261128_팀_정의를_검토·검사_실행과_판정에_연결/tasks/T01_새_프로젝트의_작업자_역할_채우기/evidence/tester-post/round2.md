```text
판정: **fail**

독립 목표 대조: **맞음** — 1단계에서 BR01과 결과물을 대조했다. 새 PROJECT의 역할 칸에 커밋된 팀의 유일한 lead를 채우고, 그 값으로 워크트리 PM을 시작해 팀 측정을 켜는 흐름이 owner Q2와 일치한다.

목표 달성: **달성** — 정상 팀의 실제 Orca 세션 원문에서 제우스 프로필 첨부와 지정 lead 본문 전체 수신을 확인했다. 해당 start 사건의 `teamMetricsVersion: 1`과 `hasTeamContract`가 참인 것도 확인했다. 커밋된 팀 원본이 손상된 경우는 T-2에서 실패했다.

기준:

- **T-1 pass** — 예약 메타파일이 있어도 lead 이름과 템플릿 주석이 남았고, start가 `role.source: project`로 선택했다. 커밋된 lead 삭제와 maker 경로의 디렉터리 교체가 작업본에만 있을 때도 HEAD 기준으로 동작했다. 자동 채움을 제거하거나 예약 메타파일을 후보에 넣으면 검사가 실패했다.
- **T-2 fail** — 임시 사본에서 정상 lead 옆의 `.pace/team/agents/builder.md`를 파일이 든 디렉터리로 바꿔 **커밋**했다. `new`는 종료 0이었지만 빈칸이어야 할 곳에 `pm`을 썼다. 후보 열거가 Git의 `tree` 항목을 건너뛰어 엄격 판독에 넘기지 않았다. 임시 사본에서 해당 항목을 엄격 판독에 넘기자 같은 검사가 통과했다. [worker-role.ts](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/team/worker-role.ts:46)
- **T-3 pass** — 가짜 Orca에서 시작 지시의 경로·지문, 모델·effort 인자, 측정 사건과 팀 계약을 확인했다. 측정 표지를 빼면 검사가 실패했다. 실제 Orca는 재실행 없이 원문을 대조했고, 두 음성 대조에서 훅 첨부를 가리면 프로필 수신이, lead 읽기 결과를 가리면 정의 수신이 각각 미확인으로 판정됐다.
- **T-4 pass** — 기존 빈칸은 역할과 측정 없이 시작했다. Cursor는 worktree·브랜치·Orca 호출 전에 거부됐고, 역할과 측정이 없는 실패 감사 행 한 건만 남았다. 실패 사건에 측정 값을 넣는 변형에서는 감사 행 검사가 실패했다.
- **T-5 pass** — 시험 보강 후 PM의 전체 검사 3회차는 종료 0이었다. 1,563건 중 1,545건 통과, 18건 건너뜀, 실패 0건이다. 이번 회차는 전체 검사에 PM 기록을 사용했고 타입 검사·대상·회귀를 직접 실행했다. [check.md](/Volumes/Data/AiStudio/workspace/pace.wt/P018/projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/tasks/T01_새_프로젝트의_작업자_역할_채우기/evidence/check.md)

signals: 타입 검사 통과, 대상 **15/15**, 지정 회귀 **146/146**. 직전 회차의 파일명 출처 검출 공백은 해소됐다. 파일명만 작업본에서 읽는 변형은 새 S-1의 커밋 lead 삭제 사례에서 실패했다. 남은 T-2 결함은 커밋된 경로의 손상이며, 추가한 두 양성 사례는 이 조건을 검사하지 않는다.

시작·종료 `git diff | shasum -a 256`은 모두 `5e2e6b1b363156a42a0a82002cd9464ad6795d044011dd768f40c43f4d6244b2`였다. 두 시점의 `git status --short`도 아래와 같았다. 구현 변형과 추가 검사는 `mktemp` 사본에서만 수행했다.

```text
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
