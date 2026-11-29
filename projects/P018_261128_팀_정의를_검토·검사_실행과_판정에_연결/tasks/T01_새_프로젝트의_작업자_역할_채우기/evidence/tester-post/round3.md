```text
판정: **fail**

독립 목표 대조: **맞음** — 계약서를 열기 전에 BR01과 결과물을 대조했다. 커밋된 팀의 유일한 lead를 새 PROJECT에 기록하고, start에서 그 역할을 선택해 팀 측정을 켜는 흐름이 owner Q2와 일치한다.

목표 달성: **달성** — 정상 팀으로 시작한 실제 Orca 세션에서 제우스 프로필 첨부와 지정 lead 본문 전체 수신을 확인했다. 해당 start 사건에 `teamMetricsVersion: 1`이 기록됐다. 손상된 팀 원본을 처리하는 계약은 T-2에서 실패했다.

기준:

- **T-1 pass** — 예약 메타파일이 있어도 lead 이름과 템플릿 주석이 유지됐고, start가 `role.source: project`로 선택했다. 작업본에서만 lead를 지우거나 maker 경로를 폴더로 바꾼 두 사례도 통과했다. 임시 사본에서 자동 채움을 제거하자 S-1이 실패했다.
- **T-2 fail** — 정상 legacy lead인 `.pace/team/pm.md`와 함께 `.pace/team/agents` 자체를 심볼릭 링크 또는 일반 파일로 커밋했다. 두 경우 모두 `new`는 종료 0이었지만 역할 칸에 `pm`을 썼고, `start --no-launch`는 종료 1이었다. `ls-tree`가 `agents/`의 하위 항목만 조회해 손상된 상위 경로를 빈 목록으로 처리한다. 임시 사본에서 경로 자체의 Git 항목 유형을 확인하자 두 경우 모두 빈칸과 start 종료 0을 확인했다. [worker-role.ts](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/team/worker-role.ts:42)
- **T-3 pass** — 가짜 Orca에서 역할 지시의 경로·지문, 모델·effort 인자, 측정 사건과 `hasTeamContract`를 확인했다. 측정 값을 제거하자 S-3이 실패했다. 실제 Orca는 재실행 없이 원문을 대조했다. `hook` mask는 프로필 수신을, `lead` mask는 정의 수신을 각각 미확인으로 만들었다.
- **T-4 pass** — 기존 빈칸은 역할과 측정 없이 시작했다. Cursor는 worktree·브랜치·Orca 호출 전에 거부됐고, 역할과 측정이 없는 실패 감사 행 한 건만 남았다. 팀 계약은 거짓이었고, 실패 감사 경로를 변형하자 S-4가 실패했다.
- **T-5 pass** — PM의 전체 검사 5회차는 종료 0으로 1,546건 통과, 18건 건너뜀, 실패 0건이었다. 이 환경에서는 daemon 단독 시험도 루프백 `listen EPERM`으로 실패해, 전체 검사는 PM 기록과 직접 실행한 타입·대상·회귀 검사로 판정했다. [check.md](/Volumes/Data/AiStudio/workspace/pace.wt/P018/projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/tasks/T01_새_프로젝트의_작업자_역할_채우기/evidence/check.md)

signals: 타입 검사 통과, 대상 **16/16**, 지정 회귀 **147/147**, 테스트 실행기 **8/8**. `same_class=true` — 커밋된 팀 경로 손상이 후보 열거에서 사라지는 결함이 상위 경로에서 재발했다. `superficial_fix=false` — 직전 수정은 구성원 경로의 폴더와 gitlink를 모두 막았고 구성원 심볼릭 링크도 빈칸으로 처리됐다. 상위 경로 검사는 빠져 있었다. 비-blob 항목을 다시 건너뛰게 하자 이번에 추가된 폴더 시험이 실패했다.

시작과 종료의 `git diff | shasum -a 256`은 모두 `97af73d0c451d46a4fbce597ad09a44f10a37937fe9fa25859f9b8a0812e056b`였다. 두 시점의 `git status --short`도 아래와 동일했다. 구현 변형과 추가 시험은 `mktemp` 사본에서 수행했다.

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
