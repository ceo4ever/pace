# T01 허브 결정 — 구현 후 reviewer R2 예산 소진 (2026-11-29)

출처: Orca 허브 회신. 결정 주체: owner 사전 위임(P018, `../../../evidence/owner-delegation-p018.md`)에 따른 허브 결정 — owner가 그때 직접 답한 것이 아니다. 원문(허브 회신 본문 그대로):

> owner 사전 위임(P018)에 따른 허브 결정: 선택지 1. 허브가 worktree와 main의 newProject를 직접 대조해 확인했다 — main도 nextProjectNumber → (brainCandidates 브레인 검색) → writeFileAtomic 순서라 번호 할당~쓰기 사이 경합과 같은 ID 중복은 P018 이전부터 있고, 이 diff는 그 구간에 soleLeadRole(Git 조회)을 더했을 뿐이다.
> [적용] soleLeadRole 호출을 requireBase 직후·nextProjectNumber 전으로 옮겨 결과만 보관한다(동작 불변). 이 diff가 경합 구간을 늘리지 않는다는 것을 순서로 보이는 회귀 시험이나 변형 검출 하나를 붙인다. 그 밖의 코드는 건드리지 않는다.
> [기존 결함] 번호 예약 없음·같은 경로 덮어쓰기(F5), 이름이 다른 동시 new의 같은 ID(F6)는 P018 범위 밖 기존 결함으로 프로젝트 issue에 발의한다(재현 조건·harness.ts 위치·R2 원문 연결, 데이터 손실 영향 명시). 검증을 줄이는 결정이 아니다 — 이 diff의 기여분은 고치고, 기존 결함은 기록해 따로 다룬다. F7과 32,000개 목록 건은 owner Q1 기준 should_fix로 TASK-CLOSE에 적는다.
> [독립 확인] 대상 시험·전체 검사 뒤, R2의 F5·F6에 대한 구현 후 reviewer 확인을 받는다. 도구가 허용하는 순서대로 시도한다: (1) review-note --joint로 이 허브 결정을 근거로 기록하고 공동 검토 (2) 공동 시도가 막히면 F5·F6 수정 확인(한정 확인) (3) 둘 다 막히면 --request-waiver로 열고 재개 1회를 owner 사전 위임(P018, 태스크당 추가 검토 2회까지 — 이번이 구현 후 단계 1회째) 원문 파일과 이 회신을 근거로 연결한다. 어느 경로였는지와 도구 출력 원문을 보고에 적는다. 검토 요청에는 owner Q1 원문, A-1 근거, 그리고 "기존 경합은 main에도 있는 기존 결함으로 issue 발의했다"는 사실과 근거 위치를 붙인다. tester 재실행은 게이트가 최종 diff에 대한 tester 판정을 요구할 때만 1회 한다.
> [반환 조건] reviewer 확인이 fail이면 수정하지 말고 원문을 보낸다. pass면 TASK-CLOSE를 실제 결과와 한계로 다시 쓰고 check·done·커밋 뒤 보고한다.

적용(워크트리 PM): 역할 탐색 호출 이동, 순서 회귀 시험(M27 검출), 기존 경합 issue `.pace/memory/project-new-번호-할당과-쓰기-경합.md` 발의.
