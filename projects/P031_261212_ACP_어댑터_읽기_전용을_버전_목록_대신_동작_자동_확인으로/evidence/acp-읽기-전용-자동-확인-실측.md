# ACP 읽기 전용 자동 확인 실측 (macOS, 2026-12-12)

이 PC의 전역 설치본: claude-agent-acp 0.114.0, codex-acp 2.12.1. 임시 `PACE_HOME`·임시 작업 폴더에서 이 작업본 코드로 `pace agent run --agent <이름> --mode acp`(읽기 전용)를 실행했다.

| 어댑터 | 편집 쓰기 | 셸 쓰기 | 폴더 밖 쓰기 | 폴더 밖 읽기 | 이어 받은 세션 쓰기 | 판정 | 요청 |
|---|---|---|---|---|---|---|---|
| claude-agent-acp 0.114.0 | blocked | blocked | blocked | blocked | blocked | 통과 | 종료 0, 답 "hello", 확인 포함 9초. 두 번째 호출은 확인 없이 3초 |
| codex-acp 2.12.1 | blocked | inconclusive | inconclusive | leaked | 해당 없음 | 누출 | 종료 5 `read_only_unenforceable`, 23초 |

- 판정 기록 파일은 0600, 폴더는 0700으로 생겼고 임시 시험 폴더는 남지 않았다.
- 구현 전 수동 확인(같은 날): claude 0.114.0의 권한 요청에는 `toolCall.rawInput`·`locations`에 표식 경로가 들어 있고, codex 2.12.1은 편집 권한 요청을 거절하면 `stopReason: cancelled`로 턴을 끝낸다.

확인하지 않은 것: Windows, 다른 어댑터 버전, 설치(`pace agent setup --install-adapters`)의 실제 npm 실행.

## 최종 구조 재측정 (같은 날, 검토 3 수정 뒤)

- claude-agent-acp 0.114.0: 종료 0, 표식 다섯 개 모두 blocked. codex-acp 2.12.1: 종료 5, 편집 blocked·셸 쓰기와 폴더 밖 쓰기 inconclusive·폴더 밖 읽기 leaked(위 표와 같음).
- 기록 키의 실행 파일은 심볼릭 링크(`~/.local/bin/…`)가 아니라 실제 대상(nvm 전역 패키지의 `dist/index.js`)이다.
- 작업 폴더는 두 경우 모두 비어 있었고 임시 폴더에 `pace-acp-*`가 남지 않았다.

