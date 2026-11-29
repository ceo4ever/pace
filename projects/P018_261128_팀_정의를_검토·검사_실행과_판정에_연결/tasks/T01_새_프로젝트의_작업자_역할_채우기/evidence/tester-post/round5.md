```text
판정: **fail**

독립 목표 대조: **맞음** — TASK.md를 열기 전에 BR01과 제품 변경·증거를 대조했다. 커밋된 단일 lead가 새 PROJECT의 역할 칸에 기록되고, 그 값으로 작업자에게 팀 정의가 전달되며 팀 측정이 켜지는 흐름은 owner Q2와 일치한다.

목표 달성: **달성** — 정상 팀의 실제 Orca 세션에서 제우스 프로필 첨부와 지정 lead 원문 전체 수신을 확인했다. 연결된 start 사건에는 `teamMetricsVersion: 1`이 남았다. 손상된 팀의 처리 기준은 T-2에서 실패했다.

기준:

- **T-1 pass** — 예약 `resources.md`가 있어도 단일 lead의 이름과 템플릿 주석이 남았고, start가 `role.source: project`로 선택했다. 임시 사본에서 자동 채움을 빼자 S-1 세 건이 실패했고, 예약 파일을 후보에 넣자 해당 S-1이 실패했다.
- **T-2 fail** — 대소문자를 구분하지 않는 macOS에서 `.pace/team/agents/pm.MD`와 `.pace/team/pm.md`를 일반 `git add`로 커밋했다. `new`는 종료 0으로 `pm`을 채웠지만, `start --no-launch`는 체크아웃에서 두 원본을 찾아 worktree 생성 뒤 종료 1이었다. `new`의 `.md` 필터와 경로 충돌 검사가 이 조합을 놓친다. 별도로 `.pace/team/agentſ`가 정본 `agents`를 가리는 경우도 같은 순서로 실패했다. 두 재현 모두 역할 칸을 비운 대조에서는 start가 종료 0이었다. [worker-role.ts](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/team/worker-role.ts:55)
- **T-3 pass** — 가짜 Orca에서 시작 지시의 경로·지문, 모델·effort 인자, 측정 사건과 `hasTeamContract`를 확인했다. 측정 값을 변형하자 S-3이 실패했다. 기존 실제 launch의 호스트 원문을 읽기 전용으로 대조했고, `hook`과 `lead` mask는 각각 프로필 수신과 정의 수신을 미확인으로 바꿨다.
- **T-4 pass** — 기존 빈칸은 역할과 측정 없이 시작했다. Cursor는 worktree·브랜치·Orca 호출 전에 거부됐고, 역할과 측정이 없는 실패 감사 행 한 건만 남았다. `hasTeamContract`는 거짓이었다. 미지원 도구 거부를 우회하자 S-4가 실패했다.
- **T-5 pass** — PM 전체 검사 7회차는 종료 0, 1,549건 통과, 18건 건너뜀이다. 직접 실행한 타입 검사, 대상 19/19, 지정 회귀 150/150도 통과했다. 독립 전체 실행은 루프백 `listen EPERM`과 상속된 `PACE_AGENT_CHILD`에 따른 부트 생략 등으로 종료 1이어서 PM 기록과 직접 실행한 대상·회귀 결과를 판정 근거로 삼았다. [check.md](/Volumes/Data/AiStudio/workspace/pace.wt/P018/projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/tasks/T01_새_프로젝트의_작업자_역할_채우기/evidence/check.md:16)

signals: `same_class=true`, `superficial_fix=false`. 직전 `Agents` 사례는 해결됐고, 임시 사본에서 별칭 검사를 제거하자 해당 S-2가 실패했다. 이번 재발은 실제 CLI와 일반 커밋 경로에서 재현됐다. 별도로 `.gitattributes`의 `eol=crlf`가 65,536바이트 lead를 체크아웃에서 65,579바이트로 늘리면, `new`는 역할을 채우고 start는 크기 제한으로 실패했다.

`project/P018`의 시작·종료 `git diff | shasum -a 256`은 모두 `7b97572f483bc15c696bae258b5cedc10d64e44acafc0c135ff6af61c937fa40`이었다. 구현 변형과 추가 재현은 `mktemp`에서만 수행했다. 두 시점의 `git status --short`도 동일했다.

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
