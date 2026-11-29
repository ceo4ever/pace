# P018 finish 전 보안 판단 검사 — 1회차

- 호출: 설치본 `pace agent run --agent codex --mode p`(읽기 전용) `--call-agent pace-reviewer --call-scope P018`, 2026-11-29 14:17:10–14:19:14 KST, 워크트리에서. 요청: 전체 diff(`git diff main...HEAD`) 보안 관점, 기준 security.md·docs/SECURITY.md, 민감 경로·판정 범위 명시. 세션 원문 ID는 남기지 않는다.
- 판정: fail — blocking 3. 수정하지 않고 허브 반환(미해결 blocking 우회 마감 금지).

## 반환 원문

**판정 `fail` · blocking 3건**

1. **blocking — 호출 대상과 실행 체크아웃이 달라도 정상 처리됩니다.** 실제 경로에 닿습니다. main에서 `agent run --call-scope P### --call-agent …`를 부르면 프로젝트 worktree의 팀 정의를 읽고 그 원장에 기록하지만, 실행기는 main을 작업 폴더로 받습니다. `agent verify`도 대상 파일의 체크아웃에서 정의를 읽으면서 실행에는 호출자의 `cwd`를 그대로 사용합니다. 상대 경로로 소스와 테스트를 확인하는 검토가 다른 버전을 보고 통과할 수 있습니다. `--write`를 준 tester는 main에 쓸 수 있습니다. **수정 방법**은 실행 전 `cwd`의 실제 경로가 대상 체크아웃에 속하는지 확인하고, 불일치하면 검토 예약이나 호스트 호출 전에 거부하는 것입니다. 서로 다른 체크아웃을 쓰는 기존 테스트에서 실행기의 실제 `cwd`도 검증해야 합니다. [call-context.ts](src/agent/call-context.ts:31) · [cli.ts](src/cli.ts:1027) · [verify-cli.ts](src/agent/verify-cli.ts:407) · [agent-team-call.test.ts](test/agent-team-call.test.ts:367)

2. **blocking — 미커밋 팀 정의의 비밀 후보가 호스트로 전송됩니다.** 실제 경로에 닿습니다. `run`과 `verify`의 `--call-agent`는 작업본의 팀 정의를 읽어 본문을 그대로 프롬프트에 넣습니다. 형식과 파일 안전 검사는 있지만, 본문에 실수로 붙여 넣은 API 키는 커밋 전 보안 검사를 거치기 전에 전송됩니다. 기존 `team verify`는 같은 종류의 본문을 `hasSecret`으로 먼저 검사합니다. **수정 방법**은 공통 정의 로딩 경로에서 본문과 최종 model·effort 값의 비밀 후보를 검사하고, 후보를 오류에 인용하지 않은 채 호스트 호출 전에 거부하는 것입니다. [call-context.ts](src/agent/call-context.ts:90) · [verify.ts](src/agent/verify.ts:162) · [team/verify.ts](src/team/verify.ts:94)

3. **blocking — 새 tester 절차가 검토 대상 작업본 전체에 쓰기 권한을 부여합니다.** 실제 경로에 닿습니다. 새 스킬 지침은 임시 폴더가 필요한 시험을 이유로 tester의 두 단계 호출 모두에 `--write`를 지정합니다. 첫 단계는 독립 판단 단계이고, 두 번째 단계의 임시 쓰기에도 대상 작업본 전체의 쓰기 권한은 필요하지 않습니다. 실제로 Codex는 `workspace-write`, Claude는 `acceptEdits`로 실행되어 테스트나 에이전트가 검토 대상 파일을 바꿀 수 있습니다. **수정 방법**은 첫 단계와 작업본 판독을 읽기 전용으로 실행하고, 쓰기가 필요한 시험은 검토할 버전의 격리된 임시 사본에서 실행하도록 절차를 바꾸는 것입니다. [tester.md](skills/pace-project-dev/references/tester.md:5) · [p-executor.ts](src/agent/p-executor.ts:56) · [p-executor.ts](src/agent/p-executor.ts:109)

**읽은 범위**는 `main...HEAD`의 요청 경로 27개 변경 파일입니다. `scripts/` 변경은 없었습니다. Git 객체 조회와 역할 선택, CLI와 실행기 인자, 지문 기록·병합, 팀 참여 집계, 검토 프롬프트와 관련 테스트를 대조했습니다. `projects/`·`backlogs/`는 비밀 노출만 확인했습니다. 범위 내 변경 파일 142개의 `HEAD` 내용을 패턴 검사했고 비밀 후보는 0건이었습니다. 저장소의 `scripts/secret-scan.ts`도 통과했습니다. 판정은 정적 검토에 근거하며, 테스트 스위트와 실제 호스트 호출은 실행하지 않았습니다. 파일은 수정하지 않았습니다.

# 2회차 — B3 수정분 재확인

- 호출: 설치본 `pace agent run --agent codex --mode p`(읽기 전용) `--call-agent pace-reviewer --call-scope P018`, 2026-11-29 14:50:43–14:51:29 KST. 입력: B3 수정 diff(254aa49..47eeff5 skills)와 owner 결정(B1·B2 재판정 제외).
- 판정: fail — blocking 1(B3 같은 부류 재발). 수정하지 않고 허브 반환.

## 반환 원문

**판정 `fail` · blocking 1건.** B3의 1단계 쓰기 권한은 제거됐습니다. 2단계는 여전히 검토 대상 worktree에 쓸 수 있고, 새 해시 보고는 그 변경을 놓칠 수 있습니다.

`--write`는 두 안내 모두 2단계에만 지정합니다. 1단계에서 플래그를 생략하면 CLI가 읽기 전용으로 요청하고, Claude는 `Read`, `Grep`, `Glob`으로 도구를 제한하며 Codex는 `read-only` 샌드박스를 사용합니다. [tester.md:5](skills/pace-project-dev/references/tester.md:5) · [task-steps.md:13](skills/pace-project-dev/references/task-steps.md:13) · [cli.ts:1022](src/cli.ts:1022) · [p-executor.ts:57](src/agent/p-executor.ts:57) · [p-executor.ts:110](src/agent/p-executor.ts:110)

- **Blocking · B3 잔존 및 새 보고 누락.** 2단계는 원본 worktree에서 쓰기 권한으로 실행됩니다. 새로 추가한 `git diff | shasum -a 256`은 인덱스와 작업 트리의 차이만 해시합니다. 테스트가 만든 미추적 파일이나 스테이징된 수정은 시작·끝 해시가 같아도 남을 수 있습니다. 원본은 읽기 전용으로 두고 쓰기가 필요한 시험은 검토 대상과 동일한 상태의 격리 사본에서 실행하세요. 원본의 변경 여부는 호출자가 전후 `HEAD`, 인덱스, 추적·미추적 파일의 경로와 내용을 대조해 보고하세요. [tester.md:5](skills/pace-project-dev/references/tester.md:5) · [task-steps.md:13](skills/pace-project-dev/references/task-steps.md:13)

**읽은 범위** · 두 수정 문서와 연결된 목표 대조·호출 안내, tester 팀 정의, CLI의 권한 전달과 Claude·Codex 실행기, 직전 보안 보고서의 B3와 owner 결정 기록을 확인했습니다. `docs`, `skills`, `.pace/team`에서 두 단계 모두 `--write`를 주는 다른 안내는 발견되지 않았습니다. B1·B2는 owner 결정에 따라 판정 범위에서 제외했습니다. 검토는 읽기 전용으로 수행했습니다.
