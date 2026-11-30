# 명령 동작과 기록 규칙

SKILL.md에서 옮긴 문서다. `done`·`check` 등 태스크 마감 명령이 하는 일과 `pace project log` 기록 형식.

## 태스크 마감 명령의 동작

   start가 Git 내부 commit-msg 훅을 멱등 설치한다. 프로젝트 브랜치의 태스크 태그는 check를 돌려 지적을 알림으로 보이고, 경로 안전 거부일 때만 커밋을 막는다. 사용자 훅·링크·외부 또는 상대 hooksPath는 보존하고 pace가 없으면 경고 후 통과한다. 훅 알림은 출력과 사건 로그에 남으며, 로그는 다음 커밋에 담을 수 있다.
   선언 명령(`검사`·`보안 검사`·`worktree 준비`)은 실행 전 출력하며 worktree 선언이 base와 다르면 base 선언을 사용한다(base 선언이 없으면 worktree 선언). 명령이 호출하는 스크립트는 작업본에서 실행된다.
   `done`은 check를 다시 돌려 check의 절차·형식 지적은 알림으로 보이고 TASK.md 상태·태스크 표 상태를 `완료`로, 같은 번호 BR 파일·BACKLOG.md 표를 `완료`로, 다른 완료 태스크의 빈·낡은 커밋 칸을 git 이력의 가장 최근 `(P###/T0n)` 커밋 해시로 맞춘다. 커밋은 하지 않는다. 경로 안전 거부는 상태를 바꾸기 전에 실패한다. 백로그 문서나 상태 줄·표 행이 없거나 모호하면 알림을 남기고 고칠 위치가 분명한 상태만 갱신한다. 상태·커밋 칸은 손으로 고치지 않는다 — 자기 커밋 해시는 다음 태스크의 `done`이나 `finish`가 채운다.
   `check`가 보는 것: TASK-CLOSE의 `판정: 통과`, TASK.md 기준 `T-n`이 모두 기준 대조에 `통과`로 있음, 단위 테스트·E2E·리뷰·남긴 것 절이 비지 않음(해당 없으면 "해당 없음"), 적힌 `evidence/…` 파일이 있음. `TASK 형식: v2`인 기록의 증명 범위·판정 주체와 `구현 후 reviewer`도 확인한다. 상태 칸은 보지 않는다. 빠진 것은 알림으로 출력하고 `gate` 사건에 수와 분류만 남기며 종료 코드는 0이다 — 경로 안전 거부(링크·일반 파일 아님·안전하지 않은 태스크 경로)만 실패한다.

## 결정·리뷰 기록 (`pace project log`)

계획에 없던 결정·변경은 `pace project log P### [T##] --type decision|change --msg "짧은 한 줄" --src "사용자 결정|main 판단|자체 판단" [--ref 프로젝트의_상대파일]`로 남긴다. log.jsonl과 PROJECT.md 결정·진행 메모 표에 자동 반영하므로 표를 손으로 중복 작성하지 않는다.
리뷰는 `--type review --msg "tester pass blocking 0 should_fix 0"`처럼 판정과 수를 기록한다. 질문·장애와 회신은 같은 프로젝트·태스크 범위에 각각 `--type question|escalation --by agent --to coordinator`와 `--type answer --by agent`를 쓴다. `[T##]`는 태스크 범위일 때만 준다.

작업을 마친 에이전트의 한 일·막힌 곳·다음에 바꿀 것은 `pace project log P### [T##] --type note --by agent --msg "한 줄"`에 남긴다. 읽기 전용 호출은 PM이 역할 이름을 붙여 반환을 기록할 수 있다. 원문 출력·세션·diff·비밀은 프로젝트 사건에 복제하지 않는다.
