---
name: pace-project-dev
description: 업무를 프로젝트와 태스크로 실행·검증할 때 쓴다. 착수·작업자 시작·태스크 상태·사건 기록·마감·병합 미리보기의 명령과 파일 위치를 찾는다. 요구사항·기획을 정리하는 단계는 pace-intent, 저장소 정의와 문서 최신화는 pace-project-init이 맡는다. 확정된 기획의 실행 인계부터 이 스킬을 쓴다.
---

# 프로젝트 수행

워크트리 PM이 받는 시작 지시와 `PROJECT.md`에 목표·완료 정의·넘지 않을 선이 있다. 저장소 규칙은 `AGENTS.md`, 허브가 owner에게 올릴 범위는 [결정 권한](references/decision-rights.md)에 있다.

## 1. 발의와 규모

- 작은 일은 버그·문구·단발 수정처럼 변경을 한 문장으로 설명할 수 있는 일이다. 저장소 규칙의 직접 작업 경로를 쓴다.
- 태스크 없는 프로젝트는 한 번에 끝낼 수 있지만 기준과 검증을 남겨야 하는 일이다. `PROJECT.md`와 `PROJECT-CLOSE.md`를 쓴다. main에서 바로 작업하면 `finish`가 병합 없이 `완료`로 마친다.
- L 프로젝트는 여러 단계나 여러 세션이 필요한 일이다. 태스크로 나눈다. 백로그의 BR 번호는 같은 T 번호에 대응한다.

| 찾는 것 | 명령·위치 |
|---|---|
| 정의·착수 | `pace project new "<이름>" [--from <BL>]`, `pace project start P### [--agent <도구>] [--no-launch]` · `projects/P###_…/PROJECT.md` |
| 워크트리 | `../<저장소>.wt/P###`, 브랜치 `project/P###` · Orca에서는 시작 세션이 [허브](references/coordinator.md) |
| 태스크 | `pace project task P### "<이름>"` · `tasks/T##_…/TASK.md`, `TASK-CLOSE.md` |
| 태스크 알림·상태 | `pace project check P### T##`, `pace project done P### T##` · [명령 동작과 사건 기록](references/commands.md) |
| 마감·미리보기 | `pace project finish P###`, main에서 `pace project merge P###` · [마감 명령](references/finish.md), [복구](references/recovery.md) |
| 시간·사용량 | `pace project stats P### [--json]`, 프로젝트 `METRICS.md` · [검증 근거 재사용](references/verification.md) |
| 백로그·작업자 모델 | [BR 상태와 start 옵션](references/backlog.md) |
| 템플릿 | `templates/project/` · [문서 형식과 명령이 읽는 구조](references/document-shape.md), [프로젝트 파일](references/project-define.md), [태스크 파일](references/task-steps.md) |
| 호스트 기능·팀 | [호스트·호출 옵션](references/tools.md), [pace-team](../pace-team/SKILL.md) · [html-plan 출력 위치](references/html-plan.md) |
| 테스트·보안 | [기준 문서 위치](references/standards.md), [검사 명령](references/testing.md), [E2E 증거](references/e2e.md), [보안 기준](references/security.md) |
| 독립 검증 | [테스터 호출](references/tester.md), [검토 명령](references/reviewer.md), [교차 검증](references/cross-verify.md), [목표 대조](references/goal-review.md) |
