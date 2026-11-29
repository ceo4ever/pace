```text
판정: **fail**

독립 목표 대조: **맞음** — TASK.md를 열기 전에 BR01과 제품 변경·증거를 대조했다. 커밋된 단일 lead로 새 PROJECT의 역할 칸을 채우고, 그 값으로 PM에게 lead 정의를 전달해 팀 측정을 켜는 흐름은 owner Q2와 일치했다.

목표 달성: **미달** — 실제 Orca 세션에서 제우스 프로필과 지정 lead 원문 전체를 받았고 팀 측정 v1이 켜졌다. 다만 정상적으로 읽을 수 있는 lead를 빈칸으로 두는 경우와, 자동으로 채운 lead 때문에 첫 `start`가 실패하는 경우를 모두 재현했다.

기준:

- **T-1 fail** — 예약 `resources.md`가 있는 기본 양성 대조와 작은 CRLF lead는 통과했다. 그러나 `core.autocrlf=true`와 `*.md text eol=lf`를 함께 설정하면 `new`가 역할 칸을 비웠다. Git은 `eol=lf`를 적용했고, 커밋과 체크아웃 모두 `.pace/team/agents/pm.md`가 65,536바이트 일반 파일이었다. `.pace/team/pm.md`는 양쪽 모두 없었고 정규화 지문도 같았다. 처음 어긋난 값은 `new`의 CRLF 증가분 추정이며, 같은 팀 원본으로 `start --role pm --no-launch`는 성공했다. 별도로 전각 `ａｇｅｎｔｓ`가 있는 정상 legacy 팀도 빈칸이었다. 실제 체크아웃에서 `agents/pm.md`는 없고 `team/pm.md`는 크기와 지문이 같은 일반 파일이었으며, 명시 역할로 시작하면 성공했다. [worker-role.ts](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/team/worker-role.ts:72)
- **T-2 fail** — `git config core.autocrlf yes`를 설정한 임시 저장소에서 Git은 값을 `true`로 해석했지만 `new`는 문자열 `true`만 인식했다. 같은 팀 원본을 조회한 결과 `.pace/team/pm.md`는 양쪽 모두 없었고, `.pace/team/agents/pm.md`는 일반 파일이며 정규화 지문도 같았다. 처음 달라진 값은 크기로, 커밋의 **65,536바이트**가 체크아웃에서 **71,300바이트**가 됐다. `new`는 종료 0으로 `pm`을 채웠고 `start --no-launch`는 worktree 생성 뒤 64KiB 제한으로 종료 1이었다. 같은 팀 원본과 설정에서 역할 칸을 비운 대조는 종료 0이었다. [worker-role.ts](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/team/worker-role.ts:95)
- **T-3 pass** — 가짜 Orca에서 시작 지시의 경로·지문, tier 모델·effort 인자, 측정 사건과 `hasTeamContract`를 확인했다. 기존 실제 세션의 원문에서는 제우스 프로필 첨부와 커밋된 lead 전체의 일치를 직접 확인했다. `hook`과 `lead` mask는 각각 프로필 수신과 정의 수신을 미확인으로 바꿨다. 실제 launch 재실행 없이 검증했다.
- **T-4 pass** — 기존 빈칸 프로젝트는 역할과 측정 없이 시작했다. Cursor는 worktree·브랜치·Orca 호출 전에 거부됐고, 역할과 측정이 없는 실패 감사 행 한 건만 남았다. `hasTeamContract`는 거짓이었다.
- **T-5 pass** — PM 전체 검사 8회차 종료 0, 1,554건 통과, 18건 건너뜀을 확인했다. 독립 타입 검사, 대상 **24/24**, 지정 회귀 **155/155**가 통과했다. 독립 전체 실행은 중단했고, Gateway의 루프백 `listen EPERM`은 변경 전 사본에서도 재현했다. [check.md](/Volumes/Data/AiStudio/workspace/pace.wt/P018/projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/tasks/T01_새_프로젝트의_작업자_역할_채우기/evidence/check.md:17)

signals: `same_class=true`, `superficial_fix=false`. 직전의 `pm.MD`·`agentſ`·명시적 `eol=crlf` 사례는 이번 검사에서 빈칸으로 처리됐다. 새 반례는 모두 일반 `git add`·`git commit`과 실제 `new`·`start` 경로에서 재현됐다. 임시 사본에서 역할 채움, 예약 파일 제외, 별칭 검사, 체크아웃 검사, 측정 값, 미지원 도구 거부를 각각 변형하자 해당 시험이 실패했다.

`project/P018`의 시작·종료 `git diff | shasum -a 256`은 모두 `18e985f898187c53b28dc9eace9216b4594d22f3170d276a988f6b5922218ac4`였다. 두 시점의 `git status --short`도 아래와 같았다. 구현 변형과 반례 재현은 `mktemp` 사본에서만 수행했다.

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
