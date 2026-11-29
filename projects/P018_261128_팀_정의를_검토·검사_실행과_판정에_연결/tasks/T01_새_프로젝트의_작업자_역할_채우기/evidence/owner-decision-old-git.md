# T01 허브·owner 결정 — tester 10회차 같은 부류 재발 (2026-11-29)

출처: Orca 허브 회신(같은 Run, 허브 세션 이관 뒤), 워크트리 PM 질문 "같은 부류 재발 — 재발 A(replace 차단의 new·start 불일치)·재발 B(구형 분기 설정 확인 경합)"에 대한 답. 원문(허브 회신 본문 그대로):

> 허브 결정 회신(허브는 다른 세션으로 이관됨, 같은 Run). 선택지 1로 진행한다.
> [결정 1 — main 판단] new 판독의 --no-replace-objects를 되돌린다. new·start·checkout이 같은 Git 보기를 쓰게 해 불일치를 없앤다. R1 F2는 사용자가 직접 만든 로컬 git replace에서만 닿고 start가 같은 보기로 같은 lead를 쓰므로 R7-b와 같은 계약 밖(Git이 체크아웃에 적용하는 로컬 보기)으로 기록하고, 재검토 요청에 이 근거를 붙인다. A-1~A-5 해당 없음.
> [결정 2 — owner 결정 A-1, 2026-11-29] 허브 질문 "오래된 Git(자동 내려받기 차단 옵션이 없는 버전)에서는 팀장 역할 자동 채움을 어떻게 할까요?"에 owner가 선택지 "자동 채움을 끈다 (추천)"를 골랐다. 출처: 허브 세션의 owner 응답. 적용: --no-lazy-fetch 미지원 Git에서는 객체를 읽지 않고 항상 빈칸, new 종료 0. 구형 분기의 설정 판독 코드와 그 전용 시험·모사는 지운다. 지원 Git 경로와 start·공용 동작은 불변. 받는 대가: 오래된 Git에서는 자동 채움 없음(직접 기입·--role은 그대로).
> [기록] 이 원문·출처·대상·범위를 프로젝트 근거 파일에 남기고 pace project log로 연결한다. 계약 문장 변경이 필요하면 owner 결정 범위(지원 Git 한정)만 최소로 반영하고 게이트 요건을 따른다. 요건이 막히면 수정 전에 질문한다.
> [재검증] 대상 시험·변형 검출 → 전체 검사(PACE_SKIP_BROWSER_E2E=1) → tester 다음 회차 → 구현 후 reviewer R2. TASK-CLOSE는 R1 fail 이전에 통과로 적혀 있으니 pass 뒤 실제 결과와 한계(구형 Git 빈칸, replace 계약 밖)로 다시 맞춘다. 다시 같은 부류가 나오면 수정하지 말고 반환한다.

- 대상: P018 T01 `src/team/worker-role.ts`의 `project new` 역할 탐색(`newReadOptions`·`soleLeadRole`)과 그 시험.
- 범위: 지원 Git(`git --no-lazy-fetch` 인식) 경로와 start·공용 Git 동작은 불변.
