# P019 최소 하네스 실험 준비

- 상태: 진행
- 규모: L(태스크 3개)
- 출처: [BL261129_03_최소_하네스_실험_준비](../../backlogs/BL261129_03_최소_하네스_실험_준비/BACKLOG.md)
- 브랜치: `project/P019` · worktree: `../pace.wt/P019/`
- 작업자: <!-- 이 프로젝트만 다른 도구로 띄울 때 이름 하나: claude · codex · cursor · antigravity 등. 정하지 않으면 비워 둔다 → 정의서 `작업자 도구:` → 지금 세션 도구 -->
- 작업자 역할: pace-project-lead <!-- 팀 구성원 이름 하나. 생략하면 역할 없음. 도구는 위 작업자 줄/--agent로 고른다 -->
- 팀 측정: <!-- 새 역할 start에서 v1 활성화. 옛 프로젝트 비소급 -->
- 시작: 2026-11-29

<!--
개발 업무의 예시 형식. 형식·추적 정본: pace-project-dev의 references/document-shape.md.
프로젝트 상태: 정의 → 진행(출처로 착수 결정 뒤) → 병합 대기(finish) → 완료(merge) · 보류.
태스크 상태(태스크 표): 대기 · 진행 · 완료 · 보류.
규모별 생략:
- 작은 일(버그·문구, diff를 한 문장으로 말할 수 있음): 프로젝트를 만들지 않고 바로 커밋한다.
- 태스크 없는 프로젝트: "태스크" 절을 지운다. TASK.md의 "테스트" 표를 "기준" 아래에 옮겨 쓰고, e2e/·evidence/는 이 프로젝트 폴더에 둔다. 마감은 PROJECT-CLOSE.md 하나.
- 태스크 있는 프로젝트: 모든 절을 쓴다. "설계"는 이때만.
범위·기준은 다른 문서를 다시 쓰지 않고 링크한다.
-->

## 목적

다음 프로젝트 하나를 최소 하네스로 돌리고 P018과 숫자로 비교할 수 있게 준비한다. 방향은 [PACE purpose and principles](../../docs/PRINCIPLES.md)다: 팀 에이전트에게 목표·완료 정의·넘지 않을 선을 주고, 도구는 main으로 들어가는 문에서만 막고, 로그로 배운다.

이 프로젝트의 계약은 [백로그](../../backlogs/BL261129_03_최소_하네스_실험_준비/BACKLOG.md)의 정의·넘지 않을 선과 브리프 세 개다. 여기서 다시 쓰지 않는다. 방법은 워크트리 PM과 팀 에이전트가 정한다.

## 재료

- 원칙: `docs/PRINCIPLES.md` (owner 결정 2026-11-29)
- 백로그와 브리프: `backlogs/BL261129_03_최소_하네스_실험_준비/` — 정의 1~4, 넘지 않을 선, PM이 하는 일
- 비교 기준: `projects/P018_261128_팀_정의를_검토·검사_실행과_판정에_연결/METRICS.md` — 러닝 1,001분, 검토 22회, 지적 56건, 작업자 출력 약 86만 토큰
- 도구가 막는 곳: `src/project/harness.ts`(태스크 check·done·finish·커밋 훅), `src/project/pre-review.ts`, `src/agent/review-budget.ts`
- 호출 로그: `src/project/agent-calls.ts`, `src/agent/call-hook.ts` — P018 호출 로그에 팀장·구현자 0건(원인 미확인)
- 참고(따를 의무 없음): `backlogs/BL261129_03_최소_하네스_실험_준비/evidence/criteria-review-2026-11-29.md`
- 브레인: `.pace/brain/pages/flow/작업-하네스-흐름.md`, `.pace/brain/pages/concept/작업-하네스-실측-함정.md`, `.pace/brain/pages/concept/검토-반복-실패-하네스.md`
