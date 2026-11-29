# T01 독립 검토 원문

## 사전 검토 — FIX-NEEDED, major 3건

> af87092 기준 P021 PROJECT·BR01·T01과 CLI를 읽기 전용으로 대조했으며, 정의 1·2·4·5·6은 제안한 구조로 달성 가능하되 다음 세 경로를 보완하는 조건으로 FIX-NEEDED입니다. [major·정의 4] src/cli.ts:741 및 src/project/harness.ts:931–980,2641의 착수 재시도는 이미 만든 worktree에서 백로그 자료를 다시 생성·커밋할 수 있어 created나 기존 작업경로 안내 분기로 갱신을 거르면 성공 결과가 빠지고, [major·정의 1·2] src/project/tokens.ts:390에서 생략하는 세 배열 외에도 metrics-report.ts:90 → agent-calls.ts:321–326과 team-metrics.ts:322,363의 화면용 역할·도구 토큰이 자동 갱신에서 바뀌거나 비므로 표시하는 토큰 필드 전체를 직전 시각과 함께 이월해야 하며, [major·정의 1·2·4] 두 체크아웃이 공유하는 git 공용 경로에서 원자 rename만 하면 이전 토큰을 읽은 자동 갱신이 그 사이 끝난 수동 집계를 덮거나 늦게 끝난 수집이 더 최신 자료를 덮으므로 이전값 읽기부터 게시까지 직렬화하거나 충돌 때 다시 읽고 수집해야 합니다. 남은 검증은 임시 main·linked worktree에서 project new·새 start/부분 완료 후 start 재시도·task·done과 backlog new·brief·설치된 기본 refresh의 성공 경로, done 실패 및 기존 refresh의 부재·부분 설치 동작, 두 체크아웃과 main/worktree 양쪽 호출 원장을 포함한 같은 기준 시각 stats 대조, 수동 토큰 집계와 자동 갱신의 교차 실행·직접 편집·파일 열기, 쓰기 실패 전후의 이전 스냅숏·출력·코드·로그·커밋·git status 및 finish·merge 기준선이며, 이번 검토에서는 파일 변경과 테스트 실행 없이 해당 판단을 남겼습니다.

## 구현 후 — FIX-NEEDED

> af87092 기준 현재 작업본의 CLI·수집기·게시 경로를 독립 정적 검토한 결과 FIX-NEEDED이며, 기존 착수 재시도 누락은 두 성공 분기(src/cli.ts:745–769)에서 해소됐고 정상 자동 갱신의 토큰 이월과 일반적인 동시 게시 직렬화, stats 공통 집계 및 finish·merge 경로 보존을 확인했습니다.
>
> Major 4건은 ① 게시 중 중단되면 소유 정보 없는 .write-lock이 남아 이후 자동·수동 갱신 모두 3초 뒤 실패하는 문제(src/project/project-dashboard.ts:134–164), ② 동일 밀리초에 수집을 시작한 두 프로세스가 역순 게시하면 늦게 잠근 후보가 더 최신 원본·수동 토큰을 덮는 문제(src/project/project-dashboard.ts:133, 152–158), ③ 문서에 있는 projects/backup/ 보관을 하면 병합 프로젝트가 선택 목록에서 사라지는 문제(src/project/project-dashboard.ts:88–92, src/project/harness.ts:317–325, 2540–2545, docs/DASHBOARD.md:19), ④ 원본 안전 검사 전에 listProjects가 PROJECT.md를 동기로 열어 특수 파일을 기다릴 수 있어 계기 명령도 끝나지 못하는 문제(src/project/project-dashboard.ts:90–95, src/project/harness.ts:2550–2558)입니다.
>
> Minor로 기존 backlog init 직후 첫 커밋 전의 backlog refresh는 백로그 자료 갱신 자체는 성공해도 추가 openRepo가 HEAD 확인에서 실패해 프로젝트 자료를 게시하지 못하며(src/cli.ts:1271–1275, src/project/harness.ts:263–274, docs/DASHBOARD.md:15), 테스트와 플랫폼 실기는 요청대로 실행하지 않았습니다.
