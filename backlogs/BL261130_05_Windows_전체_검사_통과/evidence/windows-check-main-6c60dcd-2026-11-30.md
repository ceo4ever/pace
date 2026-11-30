# Windows 전체 검사 실패 분류 — main 6c60dcd (2026-11-30)

원본 로그는 이 PC의 임시 폴더에 있어 곧 사라진다. 백로그 판단에 필요한 분류만 옮겼다.

## 실행 환경

- Windows 11 Home 10.0.26200, Node 24.12.0, npm 11.20.0
- `npm run check`, `PACE_SKIP_BROWSER_E2E=1`, `PSExecutionPolicyPreference=Bypass`(이 값이 없으면 BL261130_03의 watchdog 실패가 더해진다)
- Git for Windows 시스템 설정 `core.autocrlf=true`(설치 기본값), `core.longpaths` 미설정, 개발자 모드 꺼짐(실행 뒤 켬)
- 결과: tests 1362, pass 1110, fail 191, skipped 61

P023 워크트리(HEAD b10466a)에서 같은 조건으로 돌린 결과는 fail 190이다. 그 목록은 따로 분류하지 않았다. P023 보고는 `project-harness` :1452가 `:1615`의 링크 생성에서 EPERM으로 실패한다고 추적했다.

## 원인별 분류

분류는 실패 첫 오류 줄로 했다. "확인"은 재현이나 코드로 확인한 것, "추정"은 아직 확인하지 않은 것이다.

| 묶음 | 건수 | 파일 | 원인 | 상태 |
|---|---|---|---|---|
| 경로: `projects\C:\…\projects\P001…` ENOENT | 79 | `team-metrics` 79 | 시험이 `join()`으로 만든 경로를 `f.dir.split("/").at(-1)`로 자른다(`test/team-metrics.test.ts:74·96·170·247·406` 등). Windows에서는 절대 경로 전체가 남아 `projects/<절대 경로>`가 된다 | 확인(`node -e`로 `split("/")`이 Windows 경로를 자르지 못함을 확인) |
| 경로: `팀 경로 오류` | 34 | `team-metrics` 34 | 같은 원인으로 `\`가 든 상대 경로가 `src/team/store.ts:24` `safeTeamPath`에 넘어가 거부된다 | 추정(위와 같은 시험, 같은 잘림) |
| 경로 연쇄로 보이는 단언 실패 | 12 | `team-metrics` 12(:73 :95 :650 :791 :864 :946 :962 :1046 :1056 :1077 :1109 :1404) | 같은 파일의 deep-equal·Git 입력 실패 | 추정 |
| 심볼릭 링크 EPERM | 38 | 23개 파일(아래) | 개발자 모드가 꺼진 Windows는 `symlinkSync`를 EPERM으로 거부한다. 개발자 모드를 켜면 사라진다 | 확인 |
| 하위 실행 안의 링크 EPERM | 3 | `temp-lifecycle` :42 :59 :159 | 시험이 띄운 하위 `node --test` 안에서 링크를 만든다 | 확인(하위 출력에 EPERM) |
| 줄바꿈(CRLF 체크아웃) | 12 | `project-dev-skill` :119 :182, `project-role` :51 :299 :411, `rules` :10(1730자), `team` :332 :354 :610, `team-verify` :28 :68, `agent-structured-review` :737 | 문서·fixture가 CRLF로 체크아웃돼 `\n` 정규식, 글자 수, 바이트 비교, 골든 비교가 어긋난다 | 확인(아래 LF 재실행에서 12건 모두 통과, 환경 차이 있음) |
| 긴 경로 | 1 | `project-role` :767 | 시험이 만든 저장소에서 git이 `Filename too long`(`core.longpaths` 미설정) | 확인(오류 원문) |
| 원인 미분류 | 12 | 파일 단위 `'test failed'` 7(`adopt-opal-e2e`, `install-windows-wrapper`, `mcp-server`, `memory`, `project-harness`, `project-review-metrics`, `scout-verify`), `brain` :265(600페이지 쓰기 5초 초과), `test-runner` :60 :104, `telegram-flow` :646(링크로 추정), `team` :51 | 파일 단위 실패는 하위 시험이 아닌 파일 프로세스의 실패다. `project-harness`는 P023 보고에서 `:1615` 링크 EPERM으로 추적됐다(링크 묶음으로 추정). 나머지는 원인을 보지 않았다 | 미확인 |

합계: 79 + 34 + 12 + 38 + 3 + 12 + 1 + 12 = 191. `team-metrics` 한 파일이 125건이다.

심볼릭 링크 EPERM 38건의 파일별 수: backlog-dashboard 3, backlog 3, project-metrics-report 3, team 3, changed-test 2, intent 2, project-log 2, project-metrics 2, project-tokens 2, team-verify 2, test-runner 2, agent-definition·dashboard-init·git-fixture·install·intent-plan·pre-review·project-metrics-index·scout-ideas·scout-report·scout-source·scout·worker-settings 각 1.

## LF 체크아웃 재실행 (백로그 기획자, 2026-11-30)

`core.autocrlf=false`, `core.longpaths=true`로 main 6c60dcd를 새로 받아 줄바꿈 의심 파일을 돌렸다. 환경이 기준 실행과 다르다: Node 26.13.0, 개발자 모드 켬. 그래서 이 결과는 줄바꿈 묶음을 가르는 참고이고, 완료 판정에 쓰지 않는다.

돌린 파일: `rules`, `project-dev-skill`, `agent-structured-review`, `project-role`, `team`, `team-verify`, `temp-lifecycle`, `test-runner`, `telegram-flow`. 결과는 tests 240, pass 220, fail 4, skipped 16.

- 통과로 바뀐 것: 줄바꿈 묶음 12건 전부(`project-dev-skill` :119 :182, `project-role` :51 :299 :411, `rules` :10, `team` :332 :354 :610, `team-verify` :28 :68, `agent-structured-review` :737). 개발자 모드를 켠 뒤라 `temp-lifecycle` 3건, `telegram-flow` :646도 통과했다(`telegram-flow` :646은 링크 묶음으로 추정).
- 그대로 실패한 것: `project-role` :767(긴 경로 — 시험이 만든 저장소에는 `core.longpaths`가 없다), `team` :51(Git 무시 기억 판정, 원문 `pace: Git에서 무시되는 기억이 추적 가능한 위치로 바뀐다`), `test-runner` :60(ENOENT `.git\worktrees\P001\pace\test-sign…`), `test-runner` :104(deep-equal). 이 넷은 줄바꿈과 무관하다.

`project-role` :411은 시험이 원본을 `lf.replace(/\n/g, "\r\n")`로 CRLF로 바꾸는데, 체크아웃이 이미 CRLF라 `\r\r\n`이 되어 제어문자로 거부된다(시험 본문으로 확인). 제품은 CRLF 원본의 LF 지문을 계산하는 동작을 이 시험이 지킨다.

## 참고: 저장소 자체의 긴 경로

`core.longpaths` 없이 이 저장소를 깊은 경로(예: 사용자 임시 폴더 아래)에 받으면 `projects/P001_261116_…/evidence/heal-state/…`에서 `Filename too long`으로 체크아웃이 실패한다. `C:\projects\pace`처럼 짧은 경로에서는 문제가 없다.
