---
type: concept
title: 상황별 부트 — 위치를 판별해 사실을 넘긴다
summary: "부트는 세션 위치를 PACE 프로젝트·정의 없음·새 프로젝트·밖으로 판별하고 git·메모리를 넘기며, 첫 멘트는 에이전트가 판단한다. 홈 폴더(~/.pace 있음)는 프로젝트로 보지 않는다"
tags: [boot, situation]
sources: [code:src/project/situation.ts, code:src/boot.ts]
related: [session-boot-via-hooks, llm-cannot-speak-first]
created: 2026-10-22
updated: 2026-11-30
status: active
---

| 상황 | 판별 | 첫 멘트 방향 |
|---|---|---|
| PACE 프로젝트 | `AGENTS.md`·유효한 `.pace/AGENT.md`·`.pace/memory`·브레인 | 보안·데이터 손실 이슈·진행 상황·할 일로 1~3개 제안 |
| 정의 없음 | git 저장소, PACE 정의 없음 | 요약 후 pace-project-init 제안 |
| 새 프로젝트 | 거의 빈 폴더 | 무엇을 만들지 묻기 |
| 밖 | 그 외, 홈 폴더 포함 | 개인 할 일·규칙으로 제안 |

PACE 프로젝트에서는 진행 중·병합 대기인 프로젝트(`projects/P###`)를 한 줄씩 넘긴다 — worktree 작업본을 먼저 읽어 진행 태스크까지 보인다.

함정: 위로 올라가며 표지를 찾을 때 홈 폴더에서 멈춘다 — `~/.pace`(설치 폴더)를 프로젝트 `.pace`로 착각하지 않게.

## 0.1.6 근거 대조 (2026-11-29)

src/boot.ts의 변경은 정의 없는 프로젝트의 첫 응답 안내에서 정의서 이름을 PROJECT.md에서 docs/README.md 정의서로 바꾼 한 줄이다. 위치 판별 네 가지와 '정의 없음 — 요약 후 pace-project-init 제안' 행은 그대로다. 현재 본문과 diff를 대조했으며 과거 실측을 다시 수행한 것으로 해석하지 않는다.

## 0.1.7 근거 대조 (2026-11-30)

src/boot.ts의 변경은 P020 T06·T01이다. PACE 프로젝트의 첫 응답 안내가 열린 이슈 전체 대신 보안·데이터 손실 이슈와 진행 상황·할 일을 보도록 바뀌어 표의 첫 멘트 방향을 고쳤다. 메모리가 없어도 PACE 프로젝트면 프로젝트 메모리 스냅숏을 읽고, 표시할 항목이 없으면 '(부트에 표시할 항목 없음)'으로 적는다. worktree 세션 안내는 PROJECT.md의 목표·완료 정의와 pace-project-dev 스킬을, 병합 대기 안내는 허브가 main에서 미리 보고 finish.md에 따라 병합하는 것을 가리킨다. 위치 판별 네 가지와 홈 폴더 함정은 그대로다. 현재 본문과 diff를 대조했으며 과거 실측을 다시 수행한 것으로 해석하지 않는다.
