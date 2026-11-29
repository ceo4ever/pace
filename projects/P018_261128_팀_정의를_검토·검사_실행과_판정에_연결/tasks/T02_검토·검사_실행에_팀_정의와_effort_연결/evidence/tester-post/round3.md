# T02 tester 3회차 (구현 후)

- 호출: `pace agent run --agent codex --mode p --write --call-agent pace-tester --call-scope P018 --call-task T02`(설치본, 라벨 동작) · 2026-11-29 12:51:48–13:00:59 KST · 종료 0 · 모델 gpt-6.2-sol(reported) · effort 머리글 none · 출력 토큰 151941 · 프로세스 정리 verified
- 요청문: 스크래치패드 t02-tester-prompt3.md(owner Q1 원문 첨부, 판정 유도 문구 없음). 세션 원문 ID는 남기지 않는다.
- 변형·독립 시험 기록은 tester 임시 사본(/private/tmp/pace-p018-test.6A0brtVE/m27.out, m27/post-probe.out)에 있다 — 작업본 밖, 보존 보장 없음.

## 반환 원문

판정: **fail**

독립 목표 대조: **맞음** — TASK를 읽기 전에 BR02와 결과물을 대조했다. `run`과 `verify`에 팀 역할 본문과 등급별 model·effort를 전달하고, 정의 지문이 있는 완료 호출을 팀 참여로 집계하는 변경은 상위 목적과 일치한다.

목표 달성: **달성** — 실제 reviewer·tester 호출에서 요청 effort와 호스트 보고값이 모두 `high`였고, 두 역할이 팀 참여로 집계됐다. 현재 구현의 사후 검토 입력도 독립 시험에서 전체 일치를 확인했다. 차단 사유는 이 경로에서 입력이 손실돼도 기존 시험이 잡지 못한다는 점이다.

기준:

- **T-1 pass** — S-1과 S-5에서 제공자별 전체 입력, 등급 인자와 명시값 우선순위, 정의 지문을 확인했다. main에서 프로젝트 범위를 지정한 호출이 소유 worktree 정의와 원장을 사용했다. 정의를 현재 폴더에서 읽게 바꾸면 S-5가 실패했다.
- **T-2 fail** — 2회차에서 놓친 일반 검토의 질문·판정 형식 삭제와 대체 시도 잘림은 이제 S-2가 검출한다. `recurrence: same_class`. **(a)** 구현 후 reviewer가 태스크의 `evidence/post-review-diff.md`를 `verify --call-agent pace-reviewer`로 검토하는 경로는 별도의 구조화 질문을 조립한다. 이 경로에서 질문만 제거하고 응답 형식을 보존한 변형도 관련 시험 140건을 모두 통과했다. 독립 CLI 시험은 원본에서 통과하고 변형에서 전체 입력 비교로 실패했다. **(b)** 안전 쪽 과잉 거부에 해당하지 않는다. 변형에서도 `pass`가 기록됐으며, 새 진입점의 인가를 비롯한 필수 질문이 실행기 입력에서 빠졌다. 실제 사용 경로의 검토가 약화되므로 Q1에 따라 차단한다. [검증 입력 조립](/Volumes/Data/AiStudio/workspace/pace.wt/P018/src/agent/verify.ts:163) · [변형 시험 기록](/private/tmp/pace-p018-test.6A0brtVE/m27.out) · [독립 시험 기록](/private/tmp/pace-p018-test.6A0brtVE/m27/post-probe.out)
- **T-3 pass** — 금지 입력별 `invalid_request`, 대안 명령, 실행기·호출 원장·검토 예산 미사용을 확인했다. 구성원 확인을 예산 예약 뒤로 옮기면 S-3이 실패했다.
- **T-4 pass** — main 원장에만 있는 완료 호출도 조회에서 참여로 잡혔다. main 원장을 조회에서 빼거나 결산에 넣는 변형, 같은 ID의 충돌을 무시하는 변형은 S-6이 검출했다. 기존 고정 시험은 reviewer의 참여 효과를 제외한 나머지 팀 지표 전체를 계속 비교하며, 남은 후보의 설명을 바꾸는 변형도 검출했다.
- **T-5 pass** — 스크래치패드 원장 3행과 팀 원본을 읽기 전용으로 대조했다. 두 실제 호출은 `high → high`였고 정의 지문이 각각 일치했다. 조회에서는 지문 없는 완료 라벨의 `pace-implementer`만 미사용 후보에 남았다. `effort-none-probe.md`는 기록 존재와 형식을 확인했다.
- **T-6 pass** — `TEAM.md`에 문제 해결자 수동 플래그 지시가 없었다. 설치본과 작업본의 `team sync --check`에서 생성물이 일치했고 PROJECT·BACKLOG·BR02의 `intent check`는 문제 0건이었다. 고정 문구 시험 변경도 없었다.
- **T-7 pass** — PM 전체 검사 4회차는 종료 0, 1,574건 통과, 18건 건너뜀이었다. 3회차의 `dashboard-init` 실패 1건은 단독 3회와 전체 4회차에서 재현되지 않았다.

should_fix: 없음.

signals: 대상 6건, 지정 회귀 306건, 타입 검사가 통과했다. 회귀 중 지표 로그 기록 경고가 1건 있었다. 전체 검사는 PM 기록을 사용했다. 초기 변형 사본의 템플릿 누락을 보완한 뒤 각 변형이 의도한 단언에서 실패하는 것을 재확인했다.

작업본 확인 — `project/P018`의 시작·끝 `git diff | shasum -a 256`은 모두 `eb71c4fc76dd2494131faf15dcd8093760a720b77b38e50c28bbc1f15a3360ed`였다. `git status --short`는 수정 22개·미추적 항목 2개로 두 목록이 일치했다. 미추적 파일 14개도 최초 사본과 바이트 단위로 일치했다.
