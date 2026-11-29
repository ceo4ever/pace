# P018 팀 정의를 검토·검사 실행과 판정에 연결 — 마감

- 프로젝트: [PROJECT.md](PROJECT.md) · 마감: 2026-11-29

## 목표 달성 판정

- 상위 목적 정합: 맞음. 출처 백로그의 목표는 PACE를 쓰는 프로젝트가 만들어 둔 팀을 실제 검토·검사에서 쓰게 하는 것이다(owner 원문 2026-11-28). 그 위 목적은 owner가 자리를 비워도 품질을 지키며 프로젝트를 끝내고, 검토 반복에 시간·토큰을 낭비하지 않는 것이다. 세 태스크는 이 목표의 세 고리에 대응한다: 작업자가 lead 정의로 뜬다(T01), 검토·검사가 구성원 정의와 effort로 실행된다(T02), 판정이 위험 크기를 따른다(T03).
- 달성: 달성(계약 목표). 근거는 각 태스크의 실제 관측이다.
  - T01: `--no-lazy-fetch` 지원 Git에서 `new`가 커밋된 단일 lead를 칸에 쓰고 start가 `role.source: project`로 선택했다. 실제 Orca launch 1회에서 제우스 프로필 첨부와 lead 원문 수신을 호스트 기록으로 확인했다.
  - T02: 격리 임시 저장소의 실제 호출에서 verify·tester run이 정의 본문과 effort high를 싣고(요청 high → 실제 high), 원장 지문이 원본 직접 계산값과 같았으며, 팀 지표가 두 역할을 참여로 셌다.
  - T03: 실제 실행에서 사전 프롬프트가 검출력을 묻지 않았고, 실제 경로의 보안 결함은 사전·구현 후 모두 blocking이었다.
- 독립 판단:
  - T01: tester 12회차 pass·목표 "달성".
  - T02: tester 3회차(상한)에서 T-2 시험 검출력 fail. 허브 결정으로 시험 1건을 보강했고, 구현 후 남은 blocking F5·F7·F8(문서 정합)은 허브가 수용했다.
  - T03: tester 1회차 T-1 fail. 허브 결정으로 전이 효과를 수용했다. 구현 후 reviewer R1은 pass.
  - 모든 허브 결정은 owner 사전 위임(P018)에 따른 것이며, owner가 각 건을 직접 답한 것은 아니다.
- 마감 보안: finish 전 보안 판단 검사가 blocking 3을 냈다. B1·B2는 owner 직접 판단으로 문제 아님, B3은 문서로 고쳤다(재확인 결과는 아래 보안 절).
- 마감 경과: finish 2회차가 사전 허가 범위 검사(팀 채택 프로젝트는 main 위로 rebase한 뒤 rebase 전 해시로 검사)로 막혔다. 허브가 main에서 마감 도구를 직접 고쳤고(5c517a9, 재설치), owner 결정(2026-11-29)으로 허가 범위는 태스크 완료 때만 확인하고 finish는 기준 브랜치 반영 뒤 선언된 기계 검사만 돌린다(반영 방법은 PM 선택).
- 미확인·한계(상위 목적의 일반 효과):
  - 이 변경은 설치 뒤부터 다른 프로젝트에 적용된다. 실제로 검토 반복이 줄었는지는 다음 프로젝트들의 지표로만 확인할 수 있다(이번 프로젝트는 설치 전이라 효과 관측 대상이 아니다).
  - P018 자신의 팀 지표는 설치본(라벨 동작)으로 기록돼 tester·reviewer가 미사용 후보로 나온다(아래 지표).

## 기준 대조

| # | 결과 | 증거 |
|---|---|---|
| P-1 | 통과 | T01 TASK-CLOSE 기준 T-1~T-5 — 임시 Git·격리 PACE_HOME 시험(채움·빈칸·손상·구형 Git·기존 start 회귀), 실제 Orca launch 증거(real-launch.md) |
| P-2 | 통과 | T02 TASK-CLOSE T-1~T-3 — 가짜 실행기 양성·음성(정의 본문·등급 model·effort, 필드별 명시값 우선, 미등록 이름 실행 전 거부, sandbox·ignore-user-config 유지), 실제 verify·tester run 원장(real-calls.md) |
| P-3 | 통과 | T02 T-4·T-5 — effort-none-probe.md(관측 보고), 지문 있는 완료 호출만 참여, 옛 라벨 행 비참여 |
| P-4 | 통과 | T03 TASK-CLOSE T-1~T-5 — 사전 질문 넷·인계 문장·impact 두 문장 시험, 옛 기록 재계산 판정 불변(P018 T01 R1), 실제 실행 인수(acceptance.md). T-1의 전이 효과는 허브 결정 한계 |
| P-5 | 통과 | 태스크마다 check 통과·전체 검사(T02 1592·0 fail, T03 1595·0 fail), `pace team sync --check` 일치, `intent lint --skill skills/pace-project-dev` 문제 0, 바꾼 고정 문구 시험의 이유는 각 TASK-CLOSE. 마감 전체·보안 검사는 finish |

## 태스크 결과

- T01 새 프로젝트의 작업자 역할 채우기 — 완료. `new`가 커밋된 단일 lead를 작업자 역할 칸에 쓰고, 없음·복수·손상·구형 Git은 빈칸 성공. [TASK-CLOSE](tasks/T01_새_프로젝트의_작업자_역할_채우기/TASK-CLOSE.md)
- T02 검토·검사 실행에 팀 정의와 effort 연결 — 완료. `--call-agent`가 정의 본문·등급 model·effort를 적용하고 원장에 정의 지문, 팀 지표는 지문 있는 완료 호출만 참여. [TASK-CLOSE](tasks/T02_검토·검사_실행에_팀_정의와_effort_연결/TASK-CLOSE.md)
- T03 위험 크기에 맞춘 검토 판정 — 완료. 사전 검토는 검출력을 묻지 않고 tester로 인계하며, 모든 단계 impact에 Q1 minor 문장. 판독 불변. [TASK-CLOSE](tasks/T03_위험_크기에_맞춘_검토_판정/TASK-CLOSE.md)

## 결정 주체

owner가 직접 답한 결정과, owner의 P018 사전 위임(evidence/owner-delegation-p018.md)에 따라 허브가 내린 결정(main 판단)을 나눈다. 허브 결정은 owner가 각 건을 직접 답한 것이 아니다.

| 구분 | 결정 | 출처 |
|---|---|---|
| owner 직접 | Q1 사전 검토는 검출력을 묻지 않음, 안전 쪽 과잉 거부·닿지 않는 입력 지적은 막지 않음, 보안·데이터 손실·비가역은 막음 | BACKLOG 결정·기록 2026-11-28 17:20 |
| owner 직접 | Q2 새 프로젝트의 작업자 역할 칸을 팀 lead로 채움 | BACKLOG 결정·기록 |
| owner 직접 | A-1 `--no-lazy-fetch` 미지원 Git은 자동 채움 끔(빈칸, 종료 0) | 2026-11-29 08:09, owner-decision-old-git.md(T01) |
| owner 직접 | A-1·A-3 T01 TASK 3줄 R4 판본 복귀·사전 범위 재검토 생략 후 재개, PRE-REVIEW waiver(해시 b26df1ed 한정) | 2026-11-29 08:22–08:37 |
| owner 직접 | P018 한정 사전 위임과 범위 추가(검토 소진 절차·Q1 비차단 판정·추가 검토 태스크당 2회 등, 푸시·배포·목적 변경·보안 검증 축소·새 비용은 owner) | 2026-11-29 08:41·08:42 |
| owner 직접 | 정의 원칙: 요구사항은 "항상 ~이다", 아닌 경우는 설계로 없애거나 정의 때 질문 | msg_82f06a126335 |
| owner 직접 | 보안 B1·B2 문제 아님(설계된 사용법·억지 가정), 마감·병합 진행 | 2026-11-29, msg_62c19aa579e9, evidence/owner-decision-security.md |
| 허브(위임) | T01: 실제 launch 증거 방식·공동 시도 1·2 관측 교체, 부분 클론 지연 가져오기 차단, `--no-replace-objects` 되돌림, 목록 버퍼 8MiB, 역할 탐색 순서 이동·경합 issue 발의, 사전 검토 재개 2회(위임 추가 검토) | PROJECT.md 결정 메모 2026-11-28 23:07 ~ 2026-11-29 10:46 |
| 허브(위임) | T02: 조합 실행 전 거부·`agent-calls.ts` 정본 추가, tester 2회차 (A)(B)(C), tester 3회차 시험 1건 보강, 구현 후 R1·R2 문서 수정, 남은 blocking F5·F7·F8 수용 | 결정 메모 11:02 ~ 13:28 |
| 허브(위임) | T03: "아닌 경우" 목록 처리, 판독 불변·질문만 변경 (A), pace-reviewer 정의 범위 포함, 공동 시도 R3 뒤 TASK 한 줄, tester 1회차 전이 효과 수용 | 결정 메모 13:21 ~ 14:11 |
| 허브(위임) | 보안 B3 문서 수정, 재확인 2회차 지적은 2단계 보고 지문 범위 보강만 | 결정 메모 14:21, msg_91ce23da0398 |

## 보안

- 기계 검사: `pace project finish`가 선언된 보안 검사(`node scripts/secret-scan.ts`)를 실행한다(finish 결과로 확인).
- 전체 diff 판단(새 맥락 pace-reviewer, 2026-11-29 14:17–14:19, [원문](evidence/security-review.md)): 1회차 fail — blocking 3.
  - B1 실행 cwd와 대상 체크아웃 불일치(`src/agent/call-context.ts:31`, `src/cli.ts:1027`, `src/agent/verify-cli.ts:407`): main에서 범위 지정 호출하면 정의·원장은 worktree, 실행기 cwd는 main. **owner 직접 판단(2026-11-29): 설계된 사용법, 문제 아님(수용한 위험이 아님) — 수정 없음.** issue `호출-범위가-실행-위치와-대상을-정한다`에 판단을 덧붙였다.
  - B2 미커밋 팀 정의 본문의 비밀 후보 검사 없이 호스트 전송(`src/agent/call-context.ts:90`, `src/agent/verify.ts:162`). **owner 직접 판단: 억지 가정, 문제 아님(수용한 위험이 아님) — 수정·후속 없음.** 원문 [owner-decision-security.md](evidence/owner-decision-security.md).
  - B3 tester 안내가 두 단계 모두 `--write`(T02가 넣은 문장): 허브 결정(msg_f33708e18782)으로 문서 수정 — 1단계는 항상 `--write` 없이, 2단계만 `--write`, 2단계 보고에 시작·끝 작업본 diff 해시(`tester.md`, `task-steps.md`). 코드 0.
  - B3 수정분 재확인(2회차, 14:50:43–14:51:29, 같은 원문 파일): fail — blocking 1. 1단계 쓰기 권한은 해소됐고, 2단계 보고 지문(`git diff`)이 스테이징·미추적 변경을 놓친다는 지적. 허브 결정(msg_91ce23da0398, owner 위임 — owner가 직접 답한 것이 아님): 2단계 `--write`는 시험 실행에 필요한 의도된 권한이고 tester 정의가 이미 작업본 불변·변형은 임시 사본을 요구하므로, 증거 범위 보강만 반영했다 — 2단계 보고 지문을 시작·끝의 `git status --porcelain=v1 -uall` 결과와 `git diff HEAD | shasum -a 256`으로(`tester.md`, `task-steps.md`). 격리 사본 절차는 채택하지 않았고 재확인은 더 돌리지 않았다.
  - 후속 후보(issue 없음): 2단계 쓰기 시험을 검토 대상과 같은 상태의 격리 사본에서 실행하는 절차.
- 증거의 비밀 노출: 실제 호출·launch 증거에는 세션 원문 ID·요청 원문·응답 전문을 옮기지 않았다(각 증거 머리말). 원장 call_id·grant는 도구가 만든 기록 식별자다. finish가 프로젝트 폴더의 비밀 노출을 검사한다.

## 정본 반영

| 정본 | 반영 | 비고 |
|---|---|---|
| 브레인(`.pace/brain/`) | 반영 | `flow/작업-하네스-흐름.md`(자동 lead 없음 문장을 T01 채움 규칙으로 정정, 팀 구성원 호출 적용 절), `concept/검토-반복-실패-하네스.md`(위험 크기 사전 판정 절과 버린 길·전이 효과), `synthesis/프로젝트-지표-해석과-세션-기록-함정.md`(지문 호출만 참여·결산 원장 한계), `flow/저장소-팀-설계와-갱신-흐름.md`(주장 확인, 날짜만). `harness.ts`·`cli.ts`를 근거로 가진 다른 페이지는 lead·작업자 역할·call-agent 주장이 없음을 검색으로 확인하고 고치지 않았다 |
| `src/project/harness.ts` | 반영(T01) | 역할 탐색·채움, 시험은 `test/project-role.test.ts` |
| `test/project-harness.test.ts` | 해당 없음 | T01 시험은 `test/project-role.test.ts`에 두었다(기존 start 회귀 포함) |
| `src/agent/verify*.ts`, `src/cli.ts`, `src/agent/call-context.ts`, `src/project/agent-calls.ts`, `src/project/team-metrics.ts`, 관련 test | 반영(T02) | 정의·등급 적용, 원장 지문, 참여 집계 |
| `docs/AGENT-CALL.md`·`TEAM.md`·`TEAM-METRICS.md`·`WORK-PROCESS.md`, `skills/pace-project-dev/references/` | 반영(T02·마감 보안 B3) | 호출 안내를 "항상 소유 worktree를 실행 위치로"로 통일, tester 두 단계 호출(1단계 `--write` 없이·2단계만 `--write`와 시작·끝 `git status`·`git diff HEAD` 지문 — 보안 B3), 구현 후 reviewer `--call-agent` |
| `src/agent/structured-review.ts`, `src/agent/verify.ts`, `.pace/team/agents/pace-reviewer.md`(sync 생성물 포함), `test/agent-structured-review.test.ts`, `reviewer.md` | 반영(T03) | 사전 질문·impact 지시, 판독 불변. 정본 목록 밖으로 `test/agent-verify.test.ts`의 사전 지시 단언을 바꿨다 |

## 남은 일

**설치 안내(병합 뒤 main에서 `bash scripts/install.sh`):**

- 설치 전에 detection 차단으로 fail한 사전 기록이 있는 진행 중 태스크는 다음 재검토에서 그 지적의 해소 여부를 한 번 더 질문받는다(전이 효과, 새 기록에는 생기지 않음).
- 이전 설치본으로 예약한 `review-hand`를 외부 검토 전에 새 설치본으로 전환하면 옛 detection 질문이 남을 수 있다(T03 F2, 같은 부류).
- 새 원장 필드 `definition`은 설치 전 설치본이 읽지 못한다 — 설치 뒤부터 지문이 남고 팀 지표 참여로 센다.

**받아들인 한계(T01~T03):**

- T01: `--no-lazy-fetch` 미지원 Git에서는 자동 채움 없음(owner A-1). launch 당시 옵션 확인 종료 코드 미기록(R7 F1). 로컬 `git replace`는 계약 밖. 체크아웃 변환으로 lead가 64KiB를 넘으면 첫 start가 크기 오류로 멈춤(R7-b, 복구: 역할 칸 비우기 또는 lead 줄여 커밋). should_fix: lead 채운 PROJECT.md 64KiB 초과 시 start 거부(F7), 팀 목록 8MiB 초과 시 빈칸. 실제 launch 1회·구형 Git은 모사만·부분 클론 시험은 POSIX 전용.
- T02: 구현 후 남은 blocking F5·F7(main 호출의 실행 cwd·상대 `--target`) · F8(호스트 기능 표와 팀 호출 우선순위)은 허브 수용·후속 issue. should_fix F3(effort 미지원 실행기 주입 시 예약 행 잔존)·F4(실행기 오류 출력에 정의 본문). tester 3회차 뒤 보강 시험은 PM 변형으로만 검출 확인. 마감·`stats --write`는 결산 체크아웃 원장만 읽어 main 호출이 빠질 수 있음. main native 호출은 원장 밖. effort `none` 의미 미판정.
- T03: 위 전이 효과(tester 1회차 T-1, 허브 수용). 검토자가 스스로 낸 detection 지적은 여전히 blocking. should_fix F1(관리 경로 밖 `--kind task`에서 인계 문장 빠짐)·F2(예약된 review-hand 전환).

**후속 issue(프로젝트 메모리):** `호출-범위가-실행-위치와-대상을-정한다`(T02 F5·F7, 보안 B1과 같은 부류), `호스트-기능-표와-팀-구성원-호출-우선순위`(T02 F8), `project-new-번호-할당과-쓰기-경합`(T01, main에도 있는 기존 결함).

**사람 손이 필요한 일:**

- T01 Orca 시험 저장소(`launch/app`) 등록 제거 — 숨김 처리했지만 등록이 남았고 Orca에 제거 명령이 없어 사용자가 앱에서 지운다.
- 병합·설치 뒤 P017 남은 일(설치 전 최종 설치 후보 + base 트리 재생)은 허브가 main에서 한다.

**effort `none` 관측 보고(BR02 첫 기준, 판정 없음):** 설치본 Codex p에서 effort를 지정하지 않은 실행은 머리글이 `reasoning effort: none`(토큰 22,121), `--effort high`는 `high`(토큰 13,852)였고 같은 고정 문제의 답은 같았다. `none`이 추론 없음인지 기본값 표시인지는 판정하지 않았다(T02 evidence/effort-none-probe.md). `--call-agent`를 쓰면 등급 effort가 명시된다.

## 회고

| 구분 | 입력 | 요약 |
|---|---|---|
| 팀 | [팀 회고](TEAM-RETROSPECTIVE.json) | 반복 지적 네 부류를 지표와 연결했고 pace-reviewer 정의의 사전·구현 후 역할 문장을 바꿨다. tester·reviewer·implementer 미사용 후보는 설치 전 라벨 기록 탓이라 미확인이고, screen-designer는 P018 업무에 화면 작업이 없었다(main에서 추가된 구성원). |

T01은 사전 검토 7회·tester 12회로 늘어졌다. 계약에 "아닌 경우"(구형 Git·손상·경계 입력)를 방어 분기로 덧붙일 때마다 검토가 새 갈래를 찾았기 때문이다. owner 지시(요구사항은 "항상 ~이다", 아닌 경우는 설계로 없애거나 정의 때 묻는다)를 적용한 T03은 착수 전 "아닌 경우" 목록을 허브 결정으로 정리했고, 사전 4회·tester 1회·구현 후 1회로 끝났다. 다음에는 같은 정의 방식을 프로젝트 정의 단계부터 쓴다.

## 지표

[지표 집계](METRICS.md)

리뷰 blocking 56·should_fix 13·tester fail 11은 대부분 T01(사전 7회·tester 12회)에서 나왔다(blocking 중 4건은 마감 보안 판단 검사 1·2회차). T02는 tester 3회·구현 후 3회, T03은 사전 4회·tester 1회·구현 후 1회로 줄었다. 팀 절의 tester·reviewer 미사용 후보는 실제 미사용이 아니다. P018 원장이 설치본(라벨 동작, 지문 없음)으로 기록된 결과다.

## 배포

해당 없음 — 병합 뒤 main에서 `bash scripts/install.sh`로 설치한다(위 설치 안내). 푸시·배포는 owner 결정.
