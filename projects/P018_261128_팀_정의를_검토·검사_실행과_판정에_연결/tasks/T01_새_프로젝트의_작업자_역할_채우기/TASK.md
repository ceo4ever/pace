# T01 새 프로젝트의 작업자 역할 채우기

- 프로젝트: [P018](../../PROJECT.md) · 백로그: [BL261128_01_팀_정의를_검토·검사_실행과_판정에_연결](../../../../backlogs/BL261128_01_팀_정의를_검토·검사_실행과_판정에_연결/BACKLOG.md)
- 상태: 완료
- 사전 검토: v1
- TASK 형식: v2

<!--
개발 업무의 예시 형식. 형식·추적 정본: pace-project-dev의 references/document-shape.md.
① 분석 → 목적·재료, ② 설계 → 기준·테스트·접근. 범위는 PROJECT·백로그 절을 링크하고 다시 쓰지 않는다.
착수 뒤에는 기준을 바꿀 때만 고친다(PROJECT.md 결정 메모에 이유). 작고 분명한 태스크는 각 절을 한두 줄로.
-->

## 목적

Orca 작업자가 팀 lead 정의로 실행되게 한다. 지금은 새 PROJECT.md의 `- 작업자 역할:` 칸을 채우는 주체가 없어 P015·P017이 빈칸으로 시작했다. 계약 정본은 [BR01](../../../../backlogs/BL261128_01_팀_정의를_검토·검사_실행과_판정에_연결/BR01_새_프로젝트의_작업자_역할_채우기.md)의 범위·완료 기준이다(P-1, owner Q2).

## 재료

- `src/project/harness.ts:522` `newProject` — 템플릿을 채워 PROJECT.md를 쓴다. 브레인 후보 검색은 실패해도 new를 막지 않는다(`brainCandidates`의 try/catch).
- `src/team/worker-role.ts` — start의 역할 선택(`--role` > PROJECT 칸 > 없음), 새 branch는 `HEAD`의 커밋된 원본을 `refText`로 엄격 판독(일반 파일·64KiB·UTF-8, 링크 거부), 미지원 도구 거부(`팀 역할은 --agent claude|codex에서 지원한다`). `docs/TEAM.md:159` "새 branch의 역할은 체크아웃될 HEAD의 커밋된 원본에서 읽는다".
- `src/team/store.ts` `findTeamSource`(agents·legacy 두 위치 중복 거부), `src/team/model.ts` `parseTeamSource`(role·tier 엄격), `src/project/role-record.ts` `safeRoleName`.
- `src/project/team-contract.ts:30` `hasTeamContract` — start 사건 `teamMetricsVersion: 1`이면 팀 계약 대상.
- 실제 launch 관측: 이 P018 작업자 세션 자체가 `pace project start P018`이 PROJECT 칸의 `pace-project-lead`로 띄운 Orca 세션이다(log.jsonl start 사건 `role.source: project`, `teamMetricsVersion: 1`). 이 세션은 칸을 허브가 채웠으므로 new→칸 연결의 증거로 쓰지 않는다. 허브 결정(main 판단): 구현 뒤 격리 임시 Git 저장소·PACE_HOME에서 source CLI(`./bin/pace.ts`)로 new→start를 실제 Orca launch 1회 한다(S-5).
- 앞 태스크: 없음(첫 태스크).
- 선례: 브레인 `작업-하네스-흐름`·`저장소-팀-설계와-갱신-흐름` — 자동 lead를 두지 않은 이유는 기존 프로젝트 재시작 동작 유지(BL261123_01 BR03:15). 이 태스크는 새 문서의 칸만 채우고 start 선택은 그대로 둔다.

## 증명 범위

- 판정 주체: 자동 테스트(`node --test`, 임시 Git 저장소·격리 PACE_HOME·가짜 Orca) + 실제 launch 관측 증거는 구현 후 tester가 `evidence/` 원문으로 판정
- 구현 후 reviewer: 필요 — 민감 경로(`harness.ts` new)가 영속 문서 필드를 새로 쓰고, 그 값이 start의 역할 선택과 팀 측정 활성화(상태 B·흐름 C)로 이어진다
- 포함: `pace project new`가 저장소 `HEAD`의 커밋된 팀 원본에서 role `lead` 구성원을 찾아 새 PROJECT.md `- 작업자 역할:` 값을 쓰는 경로, 그 칸을 읽는 새 프로젝트의 첫 `start`(역할 선택·미지원 도구 거부·팀 측정 기록)
- 범위 밖: start의 선택 규칙·역할 판독기·`launchWorker`(기존 동작 — 기존 회귀 시험 `test/project-role.test.ts`), 이미 있는 PROJECT.md(new만 쓴다), 문서 정렬 `docs/TEAM.md:155`·`docs/WORK-PROCESS.md:19`(BR02 → T02), 템플릿 파일

<!--
경계(A): 아니오. 새 진입점·인가·외부 전송 없음. 팀 원본 읽기는 기존 엄격 판독기(refText) 재사용.
상태(B): 예. new가 PROJECT.md에 역할 값을 쓰고 그 값이 start에서 팀 측정 v1을 켠다.
흐름(C): 예. 칸 값이 start의 역할 선택 분기로 이어진다.
-->

## 기준

| # | 완료 기준 |
|---|---|
| T-1 | `git --no-lazy-fetch --version`이 종료 0인 Git에서, 커밋된 팀 원본(예약 메타파일 `.pace/team/resources.md`가 함께 있어도)에 role `lead` 구성원이 정확히 하나면 `new`가 만든 PROJECT.md의 `- 작업자 역할:` 값이 그 이름이고, start의 판독기(`start --no-launch`)가 그 값을 `role.source: project`로 선택한다. 템플릿 주석은 줄에 남는다 (P-1) |
| T-2 | lead 0명, 2명, 팀 원본 없음, 손상(형식 오류·두 위치 중복·링크·다른 구성원 손상), lead가 커밋되지 않은 작업본에만 있음(새 파일, 또는 커밋된 maker 원본의 role만 작업본에서 lead로 바꿈) — 각각 `new`가 종료 0이고 칸이 빈칸이다(start 판독 결과 역할 없음). 정상 lead가 정확히 하나 커밋되어 있어도 옵션 미지원 Git에서는 new의 역할 탐색이 객체를 읽지 않으며(역할 객체 조회 0), new는 종료 0이고 칸은 빈칸이다 (P-1) |
| T-3 | `new`가 채운 칸으로 Orca start 하면 worker-start의 spec 첫 줄이 lead 원본 경로·지문의 역할 지시이고 tier model·effort가 인자로 가며, start 사건에 `teamMetricsVersion: 1`이 남고 `hasTeamContract`가 참이다. 그 칸으로 실제 Orca launch한 세션 하나에서, 호스트 기록으로 기존 프로필(제우스) 맥락의 첨부와 지정 lead 본문의 수신을 확인한 증거가 `evidence/`에 있다 — 작업자의 자기 보고 값 일치는 근거로 쓰지 않는다 (P-1) |
| T-4 | `new`가 채운 칸 + claude·codex가 아닌 도구(cursor) start는 worktree·Orca 호출 전에 기존 미지원 거부로 실패하고 worktree·`project/P###` 브랜치·Orca 호출이 남지 않는다. 기존 실패 감사 행(`type: start`, `ok: false`)만 남으며 그 행에 `role`·`data.teamMetricsVersion`이 없어 `hasTeamContract`가 거짓이다 (P-1) |
| T-5 | `PACE_SKIP_BROWSER_E2E=1 npm run check` 통과 (P-5) |

## 테스트

| ID | 유형 | 검증 기준 | 조건 | 행동 | 기대 결과 | 방법 |
|---|---|---|---|---|---|---|
| S-1 | unit | T-1 | `git --no-lazy-fetch --version` 종료 0인 Git(그 밖은 지원 전제 미확보로 SKIP)의 임시 저장소에 maker 1 + lead 1 + 정상 `.pace/team/resources.md` 커밋 | `pace project new` → `start --agent codex --no-launch` | 칸 값 = lead 이름, 줄에 템플릿 주석 유지, start 사건 `role.name`=lead·`source: project`. 음성 대조: 채움 코드를 빼면 칸 빈칸·role 없음으로, legacy의 `resources.md`를 후보에 넣으면 빈칸으로 실패 | `test/project-role.test.ts` |
| S-2 | unit | T-2 | 각 실패 사례(lead 0·2, 팀 폴더 없음, lead 원본 형식 오류, agents·legacy 중복, lead 원본 심볼릭 링크, maker 원본 손상+lead 정상, 새 lead 파일 미커밋, 커밋된 maker 원본의 role만 작업본에서 lead로 바꾸고 미커밋). 별도로 정상 lead 하나를 커밋한 일반 저장소와 역할 객체가 로컬에 있는 부분 클론에서 PATH의 Git 래퍼로 옵션 미지원을 모사한다. 이 모사는 Windows 또는 실제 Git의 옵션 미지원 시 사유를 남기고 SKIP한다 | `pace project new` | 원본·미커밋 사례마다 종료 0, 칸 빈칸, `start --no-launch` 성공 사건에 role 없음. 음성 대조: 이름 열거나 본문 중 하나라도 작업본에서 읽으면 두 미커밋 사례가, 오류를 무시하고 남은 lead를 세면 손상 사례가 실패. 미지원 모사 두 건은 new만 실행해 종료 0·빈칸을 확인한다. 준비 직후 비운 git.log에 래퍼가 옵션 거부 전부터 인자를 기록한다. new 동안 ls-tree·cat-file 호출 행 0건(roleReads가 빈 배열), upload-pack 호출 0건을 단언한다. 어느 한 조회라도 시도한 뒤 결과를 버리면 칸이 비어도 roleReads 단언이 실패한다. | `test/project-role.test.ts` |
| S-3 | unit | T-3 | `git --no-lazy-fetch --version` 종료 0인 Git(그 밖은 지원 전제 미확보로 SKIP)에 lead 1 커밋 + 가짜 Orca | `new` → `start --agent claude` | spec이 `먼저 .pace/team/agents/<lead>.md를 읽고`로 시작·지문 포함, `--model`·`--effort`가 tier 값, start 사건 `data.teamMetricsVersion: 1`, `hasTeamContract` 참 | `test/project-role.test.ts` |
| S-4 | unit | cursor는 T-4, 기존 빈칸은 BR01:26 필수 회귀 | 기존 빈칸 회귀는 Git 옵션 지원과 무관하게 빈칸 PROJECT를 준비한 뒤 lead 1명을 커밋 / cursor는 `git --no-lazy-fetch --version` 종료 0인 Git에서 new가 채운 칸 + 가짜 Orca(지원 전제 미확보 시 cursor만 SKIP) | `start` | 빈칸: role 없음·`teamMetricsVersion` 없음 / cursor: 종료≠0·미지원 거부 문구·worktree·`project/P###` 브랜치 없음·Orca 호출 0, main 프로젝트 log.jsonl의 start 행은 `ok: false` 한 줄뿐이고 `role`·`data.teamMetricsVersion` 없음, `hasTeamContract` 거짓 | `test/project-role.test.ts` |
| S-5 | e2e | T-3 | 실제 launch에 쓸 Git에서 `git --no-lazy-fetch --version` 종료 0을 확인한 격리 임시 저장소(지원 전제 미확보 시 사유와 함께 S-5 미실행·미확인으로 기록하고, 지원 환경의 실제 launch 증거로 판정)(lead 1 커밋), start 명령은 격리 PACE_HOME, 임시 PROJECT의 목적·기준은 역할·프로필 수신 보고로 한정 | `./bin/pace.ts project new` → `start --agent claude` 실제 Orca launch 1회, 작업자의 짧은 시작 응답 뒤 정상 종료 확인. PM이 그 세션의 호스트 transcript(실제 Claude 설정 루트에서 임시 worktree 경로로 찾음)를 읽기 전용으로 대조 | 같은 세션에서 연결: (1) new가 쓴 칸 값과 start 사건 `teamMetricsVersion: 1`·`settingsStatus: arguments` (2) 실제 시작 지시 첫 줄의 lead 원본 경로·지문 (3) `SessionStart` 훅 첨부(`hook_additional_context`) 내용에 프로필 표지 줄·SOUL·USER 절 — 기대 프로필은 훅이 실제 사용한 PACE 홈을 확인해 그 profiles 파일과 대조(기본 홈으로 단정하지 않음) (4) 지정 lead 경로를 읽은 호출에 연결된 성공 결과 한 건에서, 반환된 파일 내용을 해당 커밋의 지정 경로 원문 전체와 직접 대조해 처음부터 끝까지 일치함 — 도구 이름(Read·Bash)·호출 순서는 고정하지 않고, 그 결과가 잘리거나 없으면 미확인으로 허브에 반환 (5) 짧은 시작 응답. 음성 대조(같은 기록): 훅 첨부를 가리고 훅 성공·응답만 남기면 프로필 수신 미확인, 경로·지문·호출 성공·시작 응답은 유지하고 lead 읽기 결과에 `## 정체성`과 본문 첫 문장만 남기면 나머지 원문이 빠졌으므로 정의 수신 미확인으로 판정됨을 tester가 확인. Git에는 행 위치·최소 발췌·지문만, 세션 ID·프로필 본문·비밀 없음. 기록이 비면 같은 세션의 다른 호스트 원문을 찾고 그래도 비면 미확인으로 허브에 반환 | `evidence/real-launch.md` |
| S-6 | unit | T-5 | 전체 | `PACE_SKIP_BROWSER_E2E=1 npm run check` | 종료 0 | 검사 |

## 접근

- `project new` 전용 `soleLeadRole(root)`는 역할 탐색의 어떤 객체 조회보다 먼저 `git --no-lazy-fetch --version`으로 옵션 지원을 확인한다. 확인 실패 시 역할 객체를 읽지 않고 `undefined`를 반환해 new는 빈칸·종료 0이다. 지원 시 HEAD 커밋을 한 번 확정하고, 그 조회부터 팀 목록·경로·blob 판독까지 모든 역할 객체 조회에 `--no-lazy-fetch`를 붙인다. agents·legacy의 `.md` 후보(legacy의 `resources.md` 제외)를 `refText`·`findTeamSource`·`parseTeamSource`로 엄격히 읽어 안전한 이름의 lead가 정확히 하나면 그 이름을 반환한다. 필요한 객체가 누락되면 재시도 없이 빈칸으로 두며, 다른 판독 예외도 new를 막지 않는다.
- `newProject`는 템플릿을 채운 뒤 머리의 `- 작업자 역할:` 줄 값이 비어 있을 때만 이름을 주석 앞에 넣는다. 템플릿 파일은 바꾸지 않는다.
- 시험은 역할 fixture·`fakeOrca`가 있는 `test/project-role.test.ts`에 둔다(BR01이 이름 붙인 `test/project-harness.test.ts`의 new 시험과 같은 임시 Git 방식).
