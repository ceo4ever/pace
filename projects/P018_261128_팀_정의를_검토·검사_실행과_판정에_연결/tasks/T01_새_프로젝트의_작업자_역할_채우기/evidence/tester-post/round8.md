```text
판정: **fail**

독립 목표 대조: **맞음** — TASK.md를 열기 전에 BR01과 제품 diff·증거를 대조했다. 새 PROJECT의 역할 칸을 단일 lead로 채워 워크트리 PM의 역할 선택과 팀 측정 v1로 연결하는 변경은 owner Q2와 일치한다.

목표 달성: **달성** — 검증한 정상 환경에서 `new`가 lead를 채웠고 `start`가 그 값을 선택했다. 기존 실제 Orca 세션 원문에서 제우스 프로필과 lead 원문 전체 수신을 확인했고, 연결된 start 사건에 팀 측정 v1이 기록됐다.

기준:

- **T-1 pass** — 유일한 커밋 lead가 템플릿 주석과 함께 기록됐고, start는 `role.source: project`로 선택했다. Git 2.54.0과 2.55.0의 기본 설정에서 모두 통과했다. 임시 사본에서 역할 채움을 제거하자 S-1이 실패했다.
- **T-2 fail** — S-2의 없음·복수·손상·미커밋 사례는 모두 통과했고, 조회 경로 별칭 검사를 제거하자 S-2가 실패했다. 다만 `new`의 커밋 판독이 `GIT_NO_LAZY_FETCH`를 무시하는 구형 Git에서 외부 실행을 막지 못한다. 로컬 부분 클론 대조에서 최신 후보는 lead blob이 없을 때 종료 0·빈칸을 반환했다. 임시 사본에서 지연 가져오기 차단만 끄자 같은 `new`가 `git fetch`와 `git-upload-pack`을 실행하고 칸을 채웠다. 구형 바이너리는 직접 실행하지 못했으며, 업스트림 Git 2.43.0의 판독·가져오기 경로와 2.43.4에서 추가된 차단 조건을 소스로 확인했다. [PACE 판독 코드](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/team/worker-role.ts:13) · [Git 2.43.0 객체 판독](https://github.com/git/git/blob/v2.43.0/object-file.c#L1527-L1533) · [Git 2.43.0 가져오기](https://github.com/git/git/blob/v2.43.0/promisor-remote.c#L15-L44) · [Git 2.43.4 차단 조건](https://github.com/git/git/blob/v2.43.4/promisor-remote.c#L24-L32)
- **T-3 pass** — 가짜 Orca에서 spec 첫 줄의 경로·지문, tier 모델과 effort, 측정 v1, `hasTeamContract=true`를 확인했다. 측정 버전을 바꾸자 S-3이 실패했다. 기존 transcript에 `s5check.py`를 직접 실행해 같은 세션의 프로필 첨부와 lead 전체 반환 1건을 확인했다. `hook` 마스크는 프로필 수신을, `lead` 마스크는 정의 수신을 각각 미확인으로 바꿨다.
- **T-4 pass** — 기존 빈칸은 역할·측정 없이 시작했다. Cursor는 worktree·브랜치·Orca 호출 전에 거부됐고, 역할·측정이 없는 실패 감사 행 1건과 `hasTeamContract=false`를 확인했다. 기존 호스트 거부를 제거하자 S-4가 실패했다.
- **T-5 pass** — PM 11회차 전체 검사 종료 0, 1,557건 통과·18건 건너뜀을 확인했다. 독립 타입 검사, 대상 27/27, 지정 회귀 158/158이 통과했다. [PM 검사 기록](/Volumes/Data/AiStudio/workspace/pace.wt/P018/projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/tasks/T01_새_프로젝트의_작업자_역할_채우기/evidence/check.md:20)

signals:

| 재현 | `new` | `start --no-launch` | 계약 판정 |
|---|---|---|---|
| R7-a · main 전용 `eol=crlf`, `autocrlf=false` | 종료 0, `pm` | 종료 0, 64,993바이트 | 유효 lead가 기입되고 선택됐다. 직전 과잉 빈칸 해소. |
| R7-b · main 전용 `eol=lf`, `autocrlf=true` | 종료 0, `pm` | worktree 생성 뒤 종료 1, 71,275바이트로 64KiB 초과 | T-2/S-2는 커밋 원본의 부재·손상·미커밋을 다룬다. 64,993바이트의 유효 blob은 체크아웃에서만 커졌으므로 계약 밖 잔여 영향이다. |
| R7-c · `ident`, `$Id` 없음 | 종료 0, `pm` | 종료 0, 2,592바이트 | 유효 lead가 기입되고 선택됐다. 직전 과잉 빈칸 해소. |

Git 2.54.0·2.55.0에서 smudge 필터를 설정해도 `new`는 필터를 실행하지 않았다. `--attr-source` 의존 제거로 직전의 버전별 무음 빈칸 경로도 사라졌다. 구형 Git의 지연 가져오기는 별도 경로에서 같은 외부 실행 금지 조건을 위반한다. 독립 전체 검사는 루프백 `EPERM`과 상속된 `PACE_AGENT_CHILD`의 영향을 받아 종료 1이었다. T-5 판정에는 PM 전체 검사와 독립 대상·회귀 결과를 사용했다.

`project/P018`의 시작·종료 `git diff | shasum -a 256`은 모두 `08d77110155076ed66e51d4109f6b1b83d9aa842bfd1ac64466f5f72d86bfff5`였다. 구현 변형은 `mktemp` 사본에서만 수행했다. 시작·종료의 `git status --short`는 다음과 같이 동일했다.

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
