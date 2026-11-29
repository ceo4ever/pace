```text
판정: **fail**

독립 목표 대조: **맞음** — TASK.md를 열기 전에 BR01, 제품 diff, 실행 증거를 대조했다. 커밋된 단일 lead를 새 PROJECT에 기입하고, 그 칸으로 워크트리 PM의 역할 선택과 팀 측정 v1을 켜는 변경은 owner Q2와 일치한다.

목표 달성: **미달** — 정상 경로에서는 실제 세션이 제우스 프로필과 지정 lead 본문을 받았다. 로컬 replace ref가 있는 별도 저장소에서는 `new`가 원래 커밋의 lead를 골랐는데도 `start`가 교체된 maker 본문을 작업자에게 전달하고 팀 측정 v1을 기록했다.

기준:

- **T-1 fail** — 예약 메타파일이 있는 정상 팀에서 lead 기입, 템플릿 주석 유지, `role.source: project` 선택을 확인했다. 별도 fixture에서 유효한 커밋 lead의 blob에 잘못된 본문을 가리키는 replace ref를 두자 `new`는 `pm`을 기입했지만 `start --no-launch`는 `팀 frontmatter가 필요하다`로 종료 1이었다. [start의 역할 판독](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/project/harness.ts:836)
- **T-2 fail** — 계약의 빈칸 사례와 R1의 F1~F3은 통과했다. 구형 Git 모사에서 설정 확인 직후 `remote.origin.promisor`가 켜지는 별도 fixture는 누락된 lead blob을 `file://` 원격에서 가져와 `pm`을 기입했다. `new` 종료 0, fetch 시작 1건, upload-pack 시작 1건, 로컬 객체 부재→존재를 확인했다. **F1과 같은 부류의 재발**이다. 설정 확인과 객체 판독이 별도 Git 프로세스에서 서로 다른 설정을 사용할 수 있다. [구형 Git 분기](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/team/worker-role.ts:79)
- **T-3 fail** — 정상 가짜 Orca 시험에서 경로·지문·tier 인자·측정 v1·팀 계약을 확인했다. 기존 실제 launch의 transcript를 커밋 원문과 `s5check.py`로 직접 대조했다. 프로필 첨부와 lead 전문이 일치했고, `hook`과 `lead` 마스크는 각각 해당 수신을 미확인으로 바꿨다. 별도 가짜 Orca fixture에서는 start 종료 0, 측정 v1이었으나 spec 첫 줄과 start 사건 지문이 커밋된 lead 대신 교체된 maker 본문과 일치했다. `new`는 replace ref를 차단하지만 start의 사전 판독과 checkout은 모두 교체본을 사용해 실행 직전 대조도 통과했다. **F2의 원본 혼동이 `new`→`start` 경계에 남아 있다.** [실행 직전 대조](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/project/harness.ts:733)
- **T-4 pass** — 기존 빈칸 PROJECT는 역할·측정 없이 시작했다. Cursor는 기존 미지원 오류로 거부됐고 worktree·브랜치·Orca 호출이 없었다. 역할·측정이 없는 실패 감사 행 한 건만 남았으며 팀 계약은 거짓이었다. 임시 사본에서 도구 거부 분기를 제거하자 S-4가 실패했다.
- **T-5 pass** — PM 13회차 전체 검사 종료 0, 1,568건 통과, 18건 건너뜀을 확인했다. 독립 타입 검사, 대상 38/38, 지정 회귀 169/169도 통과했다. 전체 검사는 PM 기록을 사용했다. [PM 검사 기록](/Volumes/Data/AiStudio/workspace/pace.wt/P018/projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/tasks/T01_새_프로젝트의_작업자_역할_채우기/evidence/check.md:22)

signals:

- 독립 fixture에서 **F1**은 종료 0·빈칸·역할 객체 조회 0건·fetch 0건이었다. **F2**는 지원 Git과 구형 Git 모사 모두 종료 0·빈칸이었다. **F3**은 목록 조회 직후 HEAD가 이동해도 12개 `ls-tree` 호출이 모두 처음 커밋을 사용했고 종료 0·빈칸이었다. **F4**는 옵션 미지원 모사에서 부분 클론 시험 5건이 명시적으로 건너뛰어지는 것을 확인했다.
- 실측 Git 2.55.0에서 blob 누락과 tree 누락은 각각 종료 0·빈칸·fetch 0건이었다. 차단 옵션을 뺀 양성 대조에서는 각각 fetch 1건이 시작됐다. 역할 객체가 로컬에 있는 부분 클론과 일반 저장소는 `pm`을 기입했고 fetch는 0건이었다. 구형 Git 결과는 모사이며, 모든 fetch 대조는 로컬 `file://` 원격에서 수행했다.
- `mktemp` 사본에서 F1~F3 수정 사항을 각각 되돌리자 대응 시험이 모두 실패했다. 역할 기입 제거, 측정 버전 변경, 미지원 도구 거부 분기 제거도 각각 S-1·S-3·S-4에 검출됐다. 실제 Orca launch는 재실행하지 않았다.

`project/P018`의 시작·끝 `git diff | shasum -a 256`은 모두 `c79cad2fa08650a01f104375af6bf45be0c1410915065a822df2a7434885b032`였다. 시작·끝 `git status --short`도 아래와 같았다.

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
