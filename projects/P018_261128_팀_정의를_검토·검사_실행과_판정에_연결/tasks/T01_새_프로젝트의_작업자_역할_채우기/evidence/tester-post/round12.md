```text
판정: **pass**

독립 목표 대조: **맞음** — TASK를 열기 전에 BR01, 제품 diff, 실행 증거를 대조했다. 새 PROJECT에 커밋된 유일한 lead를 기록하는 변경이 기존 `start`의 역할 선택을 거쳐 Orca 작업자의 lead 정의 적용과 팀 측정으로 이어진다.

목표 달성: **달성** — 지원 Git에서 자동 채움과 역할 선택을 직접 확인했다. 기존 실제 Orca 세션의 호스트 원문에서 제우스 프로필 첨부와 lead 전문 수신을 확인했고, 같은 실행의 start 기록에서 팀 측정 v1을 확인했다. 대상 **37/37**, 회귀 **168/168** 통과.

기준:

- **T-1 pass** — 정상 팀과 예약 메타파일이 있는 팀에서 lead 이름, 템플릿 주석, `role.source: project`를 확인했다. 별도 임시 Git 저장소에 비구성원 파일 4,000개를 커밋해도 자동 채움과 `start --no-launch`가 성공했다. 임시 코드 사본에서 버퍼를 1 MiB로 되돌리자 4,000개 회귀 시험이 빈칸을 검출해 실패했다.
- **T-2 pass** — 계약의 빈칸 사례에서 `new`는 종료 0, `start`는 역할 없음이었다. 지원 Git 2.55.0과 로컬 `file://` 원격으로 역할 객체가 로컬에 있으면 채움, blob이나 tree가 누락되면 빈칸, 모두 fetch 0건을 확인했다. 미지원 Git **모사**에서는 일반 저장소와 부분 클론 모두 역할 객체 조회 0건, fetch 0건, 빈칸, 종료 0이었다. 미지원 호스트 모사로 대상 전체를 돌려 16건 통과, 21건 건너뜀, 실패 0건을 확인했다. 임시 사본에서 미지원 Git의 조회를 허용한 뒤 결과만 버려도 두 시험이 실패했고, 지원 경로에서 fetch 차단 옵션을 빼자 blob·tree 누락 시험이 각각 실패했다.
- **T-3 pass** — 가짜 Orca에서 spec 첫 줄의 경로·지문, tier 인자, 팀 측정 v1, `hasTeamContract`를 확인했다. 실제 Orca는 재실행 없이 호스트 원문과 커밋된 lead 전문을 대조했다. `hook` 마스크는 프로필 수신을, `lead` 마스크는 정의 수신을 각각 미확인으로 바꿨다. 임시 사본에서 측정 버전을 2로 바꾸자 S-3이 실패했다.
- **T-4 pass** — 기존 빈칸 PROJECT는 역할·측정 없이 시작했다. Cursor 거부는 worktree·브랜치·Orca 호출 없이 역할·측정이 없는 실패 감사 행 한 줄만 남겼고, `hasTeamContract`는 거짓이었다. 미지원 도구 가드를 우회한 임시 사본은 S-4에서 실패했다.
- **T-5 pass** — PM 15회차 `PACE_SKIP_BROWSER_E2E=1 npm run check` 기록은 종료 0, 1,567건 통과, 18건 건너뜀이었다. 이번 독립 검증에서는 소요 시간을 고려해 전체 검사를 재실행하지 않았으며, 타입 검사와 대상·회귀 검사를 직접 통과했다. [check.md](/Volumes/Data/AiStudio/workspace/pace.wt/P018/projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/tasks/T01_새_프로젝트의_작업자_역할_채우기/evidence/check.md:24)

signals:

- **should_fix — 같은 부류의 잔여 한계.** 일반 Git 저장소에 비구성원 파일 32,000개를 커밋하고 정상 `pace project new`를 실행하자, 목록이 9,216,159바이트로 8 MiB를 넘어 유일한 lead가 있어도 빈칸이 남았다. `new`는 종료 0이었고 같은 프로젝트에 역할을 수동 기입한 `start --no-launch`는 성공했다. 안전 쪽 거부이며 보안·데이터 손실·비가역 변경이 관측되지 않아 owner Q1에 따라 비차단으로 분류했다.
- **작업본 기록.** 변형과 재현용 쓰기는 임시 사본에서만 수행했다. 브랜치는 시작·종료 모두 `project/P018`이었고 제품·시험 세 파일의 diff blob ID도 같았다. 검사 중 P018의 `PROJECT.md`와 `log.jsonl`에 별도 결정 기록이 갱신되고 프로젝트 수준 `evidence/`가 추가되어, 전체 작업본이 동일했다는 확인은 성립하지 않았다.

| 시점 | `git diff \| shasum -a 256` |
|---|---|
| 시작 | `bc5e13684ac14e5292e1d82473030ea5e5e4b3a7cf76bcf0dade50c8c69e51be` |
| 종료 | `2984f263893d05b14e2737841a58f99a66db4e0b0abe325eefa31a55fdabf984` |

`git status --short`에서 아래 항목은 시작·종료에 공통이었다. `<P018>`은 `projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결`이다.

```text
 M .pace/memory/status.md
 M backlogs/dashboard/data.js
 M <P018>/PROJECT.md
 M <P018>/log.jsonl
 M src/project/harness.ts
 M src/team/worker-role.ts
 M test/project-role.test.ts
?? <P018>/calls/
?? <P018>/tasks/
```

종료에만 `?? <P018>/evidence/`가 있었다.
```
