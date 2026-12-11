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

## 2. 단계별 참조 지도 (7개)

| 찾는 것 | 명령·위치 |
|---|---|
| 프로젝트·태스크·백로그·형식 | `pace project new/start/task/check/done/log` · [명령과 문서 형식](references/workflow.md) |
| 기준 문서·`html-plan` | [기준 문서 고르기](references/workflow.md#기준-문서-고르기), [html-plan](references/workflow.md#html-plan-연결-선택) |
| 워크트리·허브·Orca | `../<저장소>.wt/P###`, 브랜치 `project/P###` · [허브 PM과 Orca](references/coordinator.md) |
| 결정 권한·owner 승인 | [결정 권한](references/decision-rights.md) |
| 테스트·E2E·보안 | [테스트와 E2E 기준](references/testing.md), [보안 기준](references/security.md) |
| 독립 검증·호출·반복 실패 | [독립 검증·호출·반복 실패](references/verification.md), [pace-team](../pace-team/SKILL.md) |
| 마감·병합·복구·학습 | `pace project finish/merge/stats` · [마감·병합·복구](references/finish.md) |
