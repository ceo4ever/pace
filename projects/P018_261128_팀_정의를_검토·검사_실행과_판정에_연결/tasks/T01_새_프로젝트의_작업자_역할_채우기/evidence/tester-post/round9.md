```text
판정: **pass**

독립 목표 대조: **맞음** — TASK.md를 열기 전에 BR01, 제품 diff, 실행 증거를 대조했다. 새 PROJECT에 유일한 커밋 lead를 기입하고, 그 칸을 워크트리 PM의 역할 선택과 팀 측정 v1로 연결하는 변경은 owner Q2와 일치한다.

목표 달성: **달성** — `new`가 기입한 lead를 `start`가 선택했다. 기존 실제 Orca 세션의 호스트 원문에서 제우스 프로필 첨부와 커밋된 lead 전문 수신을 확인했다. 연결된 성공 start 사건에는 `teamMetricsVersion: 1`이 있었다.

기준:

- **T-1 pass** — 예약 메타파일이 있는 팀에서 유일한 커밋 lead가 템플릿 주석과 함께 기록됐고, `start --no-launch`는 `role.source: project`로 선택했다. 임시 사본에서 역할 기입을 제거하자 S-1이 실패했다.
- **T-2 pass** — 계약의 역할 없음·복수·손상·미커밋 사례가 모두 종료 0과 빈칸을 반환했고, 후속 `start --no-launch`에도 역할이 없었다. Git 2.55.0의 독립 `file://` fixture에서 blob 누락과 경로상 tree 누락은 각각 종료 0·빈칸·fetch 시작 0건·upload-pack 시작 0건이었다. 옵션을 빼고 누락 객체를 직접 읽은 양성 대조에서는 upload-pack이 각각 1건 시작됐다. 로컬 객체가 완전한 부분 클론과 일반 저장소는 lead를 기입했고 fetch 시작은 0건이었다. 구형 Git **모사**에서는 부분 클론 표지와 설정 판독 오류가 각각 역할 객체 조회 0건·빈칸으로 끝났고, 일반 저장소는 조회 12건·lead 기입으로 끝났다. diff에서 `new`의 폴더 자체·내용 열거, 별칭, 파일 경로·크기·본문 조회에 옵션이 전달되며, 객체 조회 실패 뒤 재시도 경로가 없음을 확인했다. `start`와 공용 Git은 기존 호출 정책을 유지했다. 임시 사본에서 옵션을 제거하자 blob·tree 누락 시험 두 건이 모두 실패했다.
- **T-3 pass** — 가짜 Orca에서 spec 첫 줄의 경로·지문, tier 모델·effort 인자, 측정 v1, `hasTeamContract=true`를 확인했다. 측정 버전을 바꾸자 S-3이 실패했다. 실제 launch는 재실행 없이 기존 transcript와 커밋 원문을 `s5check.py`로 대조했다. `hook` 마스크는 프로필 수신을, `lead` 마스크는 정의 수신을 각각 미확인으로 바꿨다.
- **T-4 pass** — 기존 빈칸 PROJECT는 역할·측정 없이 시작했다. Cursor는 worktree·브랜치·Orca 호출 전에 기존 오류로 거부됐다. 역할·측정 필드가 없는 실패 감사 행 1건만 남았고 `hasTeamContract=false`였다. 기존 도구 거부 분기를 제거하자 S-4가 실패했다.
- **T-5 pass** — 최신 PM 12회차 전체 검사는 종료 0으로 1,565건 통과, 18건 건너뜀이다. 독립 타입 검사, 대상 35/35, 지정 회귀 166/166이 통과했다. [PM 검사 기록](/Volumes/Data/AiStudio/workspace/pace.wt/P018/projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/tasks/T01_새_프로젝트의_작업자_역할_채우기/evidence/check.md:21)

signals: 독립 전체 검사는 루프백 `EPERM` 등 환경 제약에 따른 실패가 나타난 뒤 종료 요약 전에 중단했다. T-5에는 최신 PM 전체 검사와 독립 대상·회귀 결과를 사용했다. 구형 Git은 모사로 검증했다. R7-b의 잔여 영향은 계약 범위 밖에 있다. 유효한 커밋 원본이 체크아웃에서만 64KiB를 넘으면 `new`는 lead를 기입하고 기존 `start` 검사가 worker 실행 전에 거부한다.

`project/P018`의 시작·끝 `git diff | shasum -a 256`은 모두 `9cde53e66242224290e97cbf8e0e263b128d21ca515edc39a7d88bf94fd5c4d1`이었다. 구현 변형은 `mktemp` 사본에서만 했다. 시작·끝 `git status --short`도 동일했다.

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
