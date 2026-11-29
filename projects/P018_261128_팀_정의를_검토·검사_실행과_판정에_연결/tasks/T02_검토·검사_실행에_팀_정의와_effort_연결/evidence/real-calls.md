# 실제 호출 관측 (T-5 · S-5)

- 일시: 2026-11-29 11:35~11:36 KST. 실행: 이 worktree의 source CLI `node bin/pace.ts`(설치본 아님), 격리 PACE_HOME(스크래치패드 `t02-real/home`, 등급 설정 없음 → 기본 매핑).
- 저장소: 스크래치패드의 임시 Git 저장소 `t02-real/app`. 이 저장소의 `.pace/team/agents/`에서 `pace-reviewer`·`pace-tester`·`pace-project-lead`(그 뒤 `pace-implementer`)를 복사해 커밋했다. P018 저장소·원장에는 쓰지 않았다.
- 준비: `project new "팀 호출 관측"` → 새 PROJECT의 `- 작업자 역할: pace-project-lead`(T01 채움). `project start P001 --agent codex --no-launch` → start 사건 `ok: true`, `role.name: pace-project-lead`, `settingsStatus: planned`, `data.teamMetricsVersion: 1`(팀 채택). 이후 호출은 worktree `t02-real/app.wt/P001`(브랜치 `project/P001`)에서 했다.

## 호출과 원장 행

| 호출 | 명령(요지) | 원장 `agent`·`engine`·`route` | status | model 요청 → 실제(host) | effort 요청 → 실제(host) | `definition` | 총 토큰 |
|---|---|---|---|---|---|---|---|
| verify | `agent verify --target <프로젝트>/observe.md --author-agent claude --purpose … --call-agent pace-reviewer` | pace-reviewer · codex · verify | completed | gpt-6.2-sol → gpt-6.2-sol | **high → high** | `3a462c1a…0c063` | 30,930 |
| tester run | `agent run --agent codex --mode p --write --prompt-file <요청> --call-agent pace-tester` | pace-tester · codex · p | completed | gpt-6.2-sol → gpt-6.2-sol | **high → high** | `3ead80a0…dad09` | 16,610 |

- 두 구성원 원본(`.pace/team/agents/<이름>.md`)을 CRLF→LF 정규화한 UTF-8 SHA256을 직접 계산한 값과 원장 `definition`이 각각 같다: pace-reviewer `3a462c1a136286cd87c5bfbfa2fa2f342f13b30830d578094c1dd9bacac0c063`, pace-tester `3ead80a0313353a8b48da7c7be61c9fb662d6f2adf49fb9657a41298cc2dad09`.
- 두 구성원 모두 등급 `high`(정의 frontmatter `tier: high`). 실제값이 요청과 같아 `docs/TEAM.md` 실제 적용 절차(불일치 시 재시험)는 필요 없었다.
- verify 결과: 판정 pass, `cross: true`(작성자 claude → Codex 검토). tester run 결과: 요청한 한 줄 명령의 출력(`v24.22.3`)만 보고.
- 요청 원문·응답 전문·세션 ID는 남기지 않았다. tester 요청은 작업 폴더에서 Node 버전 출력 한 줄을 보고하라는 고정 문장이고, 파일 수정 금지를 지시했다.

## 팀 지표(사용 집계)와 음성 관측

- 지문 없는 완료 라벨 행 1개를 `project log P001 --type agent_call --call-file`로 넣었다. tester 행을 복사해 `id`를 바꾸고 `agent: pace-implementer`로 바꾼 뒤 `definition`은 빼서 만들었다 → 기록 성공.
- 같은 라벨 행에 `definition: "000…0"`을 붙여 새 ID로 넣으면 거부됐다(종료 1, `정의 지문은 팀 구성원을 적용한 호출 명령만 기록한다`). 원장은 3행 그대로였다.
- `project stats P001 --json`의 `team`(채택, 구간 start 02:35:18Z ~ 조회 시각):
  - `unusedRoleCandidates`: `["pace-implementer"]` — pace-reviewer·pace-tester는 지문 있는 완료 호출로 사용으로 셌다. 라벨 행만 있는 pace-implementer는 완료여도 후보에 남았다(거짓 사용 없음).
  - `requiredRoleNonParticipation`: 없음(이 임시 저장소에 필수 역할 표지가 없다).
