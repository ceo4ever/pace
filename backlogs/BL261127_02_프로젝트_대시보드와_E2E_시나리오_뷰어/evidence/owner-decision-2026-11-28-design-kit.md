# owner 결정: Canvas 디자인 키트

- 일시: 2026-11-28
- 결정 주체: owner(캡틴)
- 계기: v3 Canvas가 키트 부품 없이(`frame` 138·`text` 173·`use` 0) 맨 프레임으로 그려짐. pace-intent 인계 절차(`skills/pace-intent/references/handoff.md` Design kit decision)·pace-screen-designer SD-11 추가 뒤 첫 적용.
- 질문: v4를 어느 디자인 키트로 다시 그릴지 — 선택지 basic-kit 1.4.0(추천) · opal-backoffice 0.3.0 · 키트 없이 v3 유지.
- 답: **basic-kit 1.4.0**
- 추천 이유: Card·Tabs·Badge·List item·Table·Button과 Dashboard·Empty state·Error state 패턴으로 SC01·SC02의 기본·빈·오류 상태를 부품으로 덮는다.
- 키트 밖(기본 프레임 허용): 칸반 보드, 간트, 캡처 이미지·비교 영역.
- 후속(같은 날, Q-K1): pace-screen-designer 탐침(scratchpad kit-probe 렌더)에서 basic-kit Table·Tabs·Card·Modal·Empty/Error state·Dashboard 패턴은 `Label` 한 줄만 받고 영문 견본 내용이 고정됨을 확인. 질문: 이 자리를 어떻게 할지 — A basic-kit 일부만(추천) · B opal-backoffice 검토 · C v3 유지. 답: **A**. 글을 받는 Button·Select·Badge·List item은 키트, 탭·비교 모드는 Button(선택만 Primary), 표·카드 틀·빈/오류 상자는 기본 프레임(판정 칸에 Badge). 키트 밖 허용 목록에 이 자리들을 더한다.
- 갱신(같은 날, 구현 기준 결정 뒤): 이 결정은 BACKLOG `## 확정된 결정` D25로 올렸다. 구현 기준은 D26([원문](owner-decision-2026-11-28-implementation-basis.md)). 아래 '영향' 줄은 D25 이전 기록이다.
- 영향: 화면 설계 표의 Canvas 파일이 v4로 바뀐다. BACKLOG 본문·BR·확정된 결정 무변경.
