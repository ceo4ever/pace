# T02 구현 후 R2 뒤 허브 결정과 문서 수정 위치

- 출처: 허브 회신 msg_df8a5b70df4a (2026-11-29, owner 위임 허브 결정 — "(main 판단)"). 질문 msg_de5bbc756520.
- 상황: 구현 후 reviewer R2(`review-records/R2.json`) fail, 예산 소진(post rounds 2/2). R1 F1·F2 해소. 새 blocking F5(`docs/TEAM.md:180` — 호출 cwd와 호출 범위 귀속 체크아웃 불일치, R1 F1과 같은 부류)·F6(`task-steps.md:14` — 구현 후 reviewer 배정에 `--call-agent` 안내 없음). should_fix F3·F4 유지.

## 결정 원문 요지

- 선택지 1: 문서만 고치고 `review-note --confirm` 한정 확인 1회로 닫는다. 코드 0.
- F5 부류: `--call-scope`·`--call-agent` 호출 안내 전체를 "프로젝트·태스크 범위의 호출은 항상 그 소유 worktree를 실행 위치로 부른다" 한 문장으로 통일한다(조건문으로 쓰지 않는다). 찾은 위치 목록을 남긴다. 근본 해결(도구가 호출 범위에서 실행 위치를 스스로 정함)은 하지 않고 TASK-CLOSE 남긴 것에 후속 제안으로 적는다.
- F6: 구현 후 reviewer 배정 줄과 reviewer.md 구현 후 절에 "저장소 팀에 reviewer 구성원이 있으면 항상 `--call-agent <reviewer>`로 `verify`를 부른다".
- F3·F4: should_fix 기록. 전체 검사는 finish 때. 한정 확인 fail이면 수정하지 않고 원문 반환. 전문가 호출은 하지 않는다(지적이 문서 문장에 한정, PM이 부류 원인을 짚음 — 허브 판단, 비용).

## 찾은 위치(`grep -rn -- "--call-scope\|--call-agent" docs skills`)와 처리

| 위치 | 내용 | 처리 |
|---|---|---|
| `docs/AGENT-CALL.md:41` | 호출 기록의 귀속 — "main에서 부르는 프로젝트 실행에는 `--call-scope`" | 통일 문장(`run`·`verify` 모두, 그 위치에서 호출하거나 `--cwd <소유 worktree>`) + 범위 지정 문법 |
| `docs/TEAM.md:184-187` | 문제 해결자 한 줄 호출 | 통일 문장 + 실패 원문의 상대 경로·재현 명령이 그 체크아웃을 가리킨다는 이유 |
| `skills/pace-project-dev/references/coordinator.md:34` | 상위 검토의 문제 해결자 호출 | 통일 문장 |
| `skills/pace-project-dev/references/reviewer.md:17` | 사전 검토 verify `--call-agent` | "항상" + 통일 문장 |
| `skills/pace-project-dev/references/reviewer.md:27` | 관점 — 구현 후 | F6 문장(대상 `evidence/post-review-diff.md`, 실행 위치는 항상 그 소유 worktree) |
| `skills/pace-project-dev/references/task-steps.md:13` | tester 배정 | 통일 문장으로 바꿈(R1 반영 문장 대체) |
| `skills/pace-project-dev/references/task-steps.md:14` | 구현 후 reviewer 배정 | F6 문장 |
| `skills/pace-project-dev/references/tester.md:5` | tester 호출 | 통일 문장 + tester도 항상 검사 대상 태스크의 소유 worktree |
| `skills/pace-project-dev/references/tools.md:36` | run·verify 옵션 설명 | 통일 문장(실행기는 실행 위치의 파일을 본다) 한 줄 추가 |
| `docs/WORK-PROCESS.md:66` | 원장 필드 정의(`definition`) | 호출 안내 아님 — 변경 없음 |

확인: `intent lint --skill skills/pace-project-dev` 문제 0, `intent index --check` 최신, `test/project-dev-skill.test.ts` 12/12, `pace team sync --check` 일치, `grep -n "system-prompt-file\|--effort medium" docs/TEAM.md` 없음. (`intent check`는 인계 문서만 검사해 `docs/*.md`에는 해당 없음.)
