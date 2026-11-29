```text
판정: **fail**

독립 목표 대조: **맞음** — TASK.md를 열기 전에 BR01과 제품 변경·증거를 대조했다. 커밋된 유일한 lead를 새 PROJECT의 역할 칸에 넣고, 그 값으로 워크트리 PM에 lead 정의를 전달해 팀 측정을 켜는 흐름은 owner Q2와 일치한다.

목표 달성: **미달** — 실제 Orca 세션에서 제우스 프로필과 lead 원문 수신, 팀 측정 v1을 확인했다. 별도 임시 저장소에서는 정상 lead가 빈칸으로 남는 경우와, 자동으로 채운 lead 때문에 첫 `start`가 실패하는 경우를 모두 재현했다.

기준:

- **T-1 fail** — 직전 회차의 큰 LF lead와 전각 폴더 양성 대조는 통과했다. 그러나 `core.attributesFile=local-attributes`, `core.autocrlf=false`에서 main에만 있는 속성 파일이 `text eol=crlf`를 지정하면 `new`는 **71,275바이트**를 보고 칸을 비웠다. 실제 워크트리의 lead는 **64,993바이트**였고, 명시적으로 `pm`을 선택한 대조에서는 시작과 팀 측정이 성공했다. 같은 lead blob과 경로 `.pace/team/agents/pm.md`를 조회했고, 양쪽 모두 일반 파일이었다. 처음 달라진 값은 렌더링 크기였으며 정규화 SHA-256은 같았다(`6d2ba96b…6d9b2`). [worker-role.ts](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/team/worker-role.ts:98)
- **T-2 fail** — 직전 회차의 `core.autocrlf=yes` 초과 사례는 통과했다. 그러나 같은 상대 속성 경로에 `text eol=lf`를 두고 `core.autocrlf=true`를 설정하면 `new`는 **64,993바이트**를 보고 `pm`을 썼다. 새 워크트리에서는 속성이 `unspecified`였고, 체크아웃 크기가 **71,275바이트**가 되어 `start --no-launch`가 64KiB 제한으로 종료 1을 반환했다. 같은 lead blob과 경로를 조회했고, 양쪽 모두 일반 파일이었다. 처음 달라진 값은 체크아웃 크기였으며 정규화 SHA-256은 같았다(`93730a35…57034`). 두 반례 모두 실제 `project new`와 `project start` 경로에서 재현했다. [worker-role.ts](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/team/worker-role.ts:98)
- **T-3 pass** — 가짜 Orca에서 시작 지시의 경로·지문, tier 모델·effort, 팀 측정 v1과 `hasTeamContract`를 확인했다. 실제 launch 재실행 없이 기존 transcript를 커밋된 lead와 훅이 사용한 `~/.pace`에 대조했다. 성공한 읽기 결과에 lead 전체가 있었고, `hook`과 `lead` 마스크는 각각 프로필 수신과 정의 수신을 미확인으로 바꿨다.
- **T-4 pass** — 기존 빈칸 프로젝트는 역할과 측정 없이 시작했다. Cursor는 worktree·브랜치·Orca 호출 전에 거부됐으며, 역할과 측정이 없는 실패 감사 행 한 건이 남았다. `hasTeamContract`는 거짓이었다.
- **T-5 pass** — `evidence/check.md` 9회차 전체 검사 종료 0을 확인했다. 1,558건 통과, 18건 건너뜀이다. 독립 타입 검사, 대상 **28/28**, 지정 회귀 **159/159**가 통과했다. 독립 전체 검사는 루프백 바인딩 `EPERM`을 확인해 대상·회귀로 대체했다.

signals: `same_class=true`, `superficial_fix=false`. Git에 변환을 맡겨 직전 재현 사례는 통과했지만, `--attr-source=HEAD`를 줘도 main과 새 워크트리가 상대 `core.attributesFile`을 서로 다른 위치에서 읽어 체크아웃 바이트가 달라졌다. 별도로 `$Id` 표식이 없는 `ident` 설정에서도 blob·렌더링·실제 체크아웃이 모두 2,592바이트로 같았으나 역할 칸은 비었다. `mktemp` 사본에서 역할 채움 제거, `--attr-source` 제거, 측정 버전 변경, Cursor 거부 제거를 각각 적용하자 해당 S-1~S-4가 실패했다.

`project/P018`의 시작·종료 `git diff | shasum -a 256`은 모두 `51c552fb207001758fcef1b037ac78388574bf658d63ae6f7a5a820061915a72`였다. `git status --short`도 두 시점에 동일했다. 구현 변형과 반례 재현은 임시 디렉터리에서만 수행했다.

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
