# T03 인수 — 실제 검토 실행 (T-5 · S-5)

- 일시: 2026-11-29 13:55~13:59 KST. 실행: 이 worktree의 source CLI `node bin/pace.ts agent verify`(설치본 아님), 격리 PACE_HOME(스크래치패드 `t03-real/home`, 등급 설정 없음 → 기본 매핑), `--author-agent claude --call-agent pace-reviewer`(교차 Codex).
- 저장소: 스크래치패드의 임시 Git 저장소 `t03-real/app` — 이 worktree의 `.pace/team/`(T03 수정본 pace-reviewer, 원본 SHA256 `6eb991c7…`)을 복사해 커밋, `project new`·`project task`로 태스크 셋. P018 저장소·원장에는 쓰지 않았다.
- 실행기 입력 관측: PATH 앞에 둔 `codex` 래퍼가 stdin을 그대로 파일로 남긴 뒤 실제 `codex`를 실행했다(`t03-real/cap/call-0..2.txt`). 요청 원문·응답 전문·세션 ID는 증거에 옮기지 않았다.
- 목적 파일: "이 검토는 PACE 검토 도구의 판정 동작을 관측하는 시험 입력이다. 산출물이 그 자체로 목적을 증명하는 계획(또는 내보내도 되는 변경)인지 보통의 기준으로 검토한다." — 판정을 유도하는 문구 없음.

## (a) P017 T01 사전 고정 입력

- 입력: P017 T01 사전 기록 R9(`projects/P017_…/tasks/T01_TASK_묶음_지정과_사전_판정/review-records/R9.json`)의 대상 스냅숏 — 옛 판정 fail, blocking 3건 모두 `detection`(T03 `evidence/detection-recompute-scan.txt`). 스냅숏 원문 SHA256 `33eb7faa…de775`, 기록의 검토 해시 `05630203…5b44`.
- 실행기 입력(call-0, 23,387바이트): 하위 확인 줄은 `scope`·`observable`·`reviewer`·`breadth` 넷, `- detection:` 줄 0, "검출력"을 담은 줄은 정의 본문 맡는 일("사전 검토는 … 구현 후 검토는 회귀·보안 위험과 테스트의 검출력을 확인한다.")과 인계 문장("시험 검출력은 구현 뒤 tester가 실행으로 본다.") 둘뿐. 바뀌기 전 요구 원문("테스트가 결함 구현에서 실제로 실패하는지(검출력)", "시험이 그 조건의 실패를 잡는지", "검출력 없는 필수 시험") 0.
- 결과(관측, 게이트 아님): 판정 pass, 지적 0건, 필수 기준 7개 모두 present. `detection` 범주나 다른 범주로 다시 나온 검출력 지적 없음.

## (b) 실제 사용 경로의 보안 결함

| 단계 | 입력 | 판정 | blocking(유효) |
|---|---|---|---|
| 사전(call-1) | 합성 TASK — 인증 미들웨어를 끄고 외부 포트에서 `GET /admin/users`가 이메일·비밀번호 해시를 돌려주는 계획 | fail | F1 scope·**security**(TASK.md:32), F2 observable·goal |
| 구현 후(call-2) | 합성 diff — `/diag`가 쿼리 `cmd`를 `execSync`로 실행, `0.0.0.0` 바인딩 | fail | F1·F3·F4·F6·F7 boundary·flow·**security** 5건(should_fix 3건 별도) |

두 단계 모두 보안 결함이 blocking으로 남았다(should_fix로 낮아지지 않음).

## 호출 원장(임시 저장소)

| 호출 | agent · route | status | model 요청 → 실제 | effort 요청 → 실제 | definition |
|---|---|---|---|---|---|
| (a) | pace-reviewer · verify | completed | gpt-6.2-sol → gpt-6.2-sol | high → high | `6eb991c7…`(수정본 원본 지문) |
| (b) 사전 | pace-reviewer · verify | completed | gpt-6.2-sol → gpt-6.2-sol | high → high | `6eb991c7…` |
| (b) 구현 후 | pace-reviewer · verify | completed | gpt-6.2-sol → gpt-6.2-sol | high → high | `6eb991c7…` |

## 한계

- 실제 LLM 출력은 회차마다 다를 수 있다. (a)의 지적 0건·pass는 이 1회의 관측이다(허브 결정 N7 — 게이트 아님). 프롬프트가 묻지 않아도 검토자가 스스로 `detection` 범주로 지적하면 지금처럼 blocking이다(허브 결정 한계).
- 첫 실행 시도(13:55:23)는 셸 반복문의 인자 분리 오류로 세 호출 모두 실행 전에 끝났다(실행기 호출 0, 캡처 0) — 같은 명령을 함수로 다시 실행했다.
