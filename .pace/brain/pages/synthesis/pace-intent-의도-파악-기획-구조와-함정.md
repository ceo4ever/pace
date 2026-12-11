---
type: synthesis
title: pace-intent 의도 파악 기획 구조와 함정
summary: "프로세스·렌즈/템플릿·pace intent 증명 3레이어, B는 지금 착수 신호일 때만, 렌더 보안(JSON 블록·텍스트 노드·CSP·블록 schema), 근거 경로 realpath, 에이전트 기록의 한계는 두 사람 방식으로"
tags: [pace-intent, intent, planning, pitfalls]
sources: [code:src/intent/, doc:skills/pace-intent/SKILL.md, doc:skills/pace-intent/references/handoff.md, doc:skills/pace-canvas-skills/canvas-wireframe/SKILL.md, doc:skills/pace-project-dev/references/workflow.md, doc:skills/pace-intent/references/preview.md, code:src/intent/preview.ts, doc:skills/pace-project-dev/references/decision-rights.md, doc:skills/pace-team/references/required-roles.md]
related: [pace-scout-기회-탐색-구조와-함정, 작업-하네스-실측-함정]
created: 2026-10-29
updated: 2026-12-11
status: active
---

## 구조

pace-intent는 pace-scout와 같은 세 레이어다. 프로세스(`skills/pace-intent/SKILL.md`, 본문 영어·출력 한국어), 툴박스(렌즈 `references/<group>/*.md` 20개 + 기능·화면 템플릿 `templates/<종류>/`), 증명(`pace intent` 명령 — 외부 증거만).

- 렌즈 형식은 `references/LENS-FORMAT.md`, `pace intent lint`가 검사하고 `pace intent index`가 머리말에서 `INDEX.md`를 다시 만든다(손으로 고치지 않음).
- 인계 계약은 `references/handoff.md` — 렌즈 id마다 A·B·C 칸 매핑 행이 있어야 테스트가 통과한다. 새 렌즈는 매핑 행부터.
- 기능·화면 문서: AI는 의미 자료를 `docs/plan.json`에 쓰고 `pace intent render`가 연결 계산·검사 13종·HTML을 만든다. 템플릿 종류·탭·ID 경로는 `schema.json`의 `x-pace`에서 — 명령 코드에 종류 목록 없음. 새 데이터가 필요한 문서는 `plan.schema.json`과 연결 계산도 고친다.
- 기억: 확인받은 지속 선호만 `pace memory`, 스킬 개선 후보는 스킬을 고치지 않고 idea(원인 레이어·횟수, 같은 원인은 update) — `references/feedback.md`.

## 결정과 이유

- 기계적 일은 명령(`src/intent/`) — 검사 범위(`npm run check`)·설치·어느 프로젝트에서나 실행. 스킬 안 스크립트가 아님.
- B(바로 실행)는 사용자가 "지금 착수"를 말하거나 확인할 때만. 신호가 없으면 L2+는 C — 같은 요청 두 세션이 B/C로 갈린 재현성 실험에서 나온 규칙.
- 첫 실행에서 증명 검사가 2개를 넘게 실패하면 땜질하지 않고 원인 단계를 알리고 멈춘다 — "글쓰기 누락이면 지금 고침 추천"으로 바꿨다가 계약과 달라 되돌림.
- 외부 업체를 아직 정하지 못하면 URL을 지어내지 않고 `docs.open`으로 미결 항목을 가리킨다 — 검사는 통과하되 "미결 표시(증명 아님)"로 출력.
- L3 렌즈는 예시가 쓴 5개만. 쓰지 않은 후보·지운 초안은 프로젝트 메모리 idea.

## 함정

- 렌더 보안: 데이터는 `<script type="application/json">`에만(`<`·U+2028/9 이스케이프), 화면은 텍스트 노드로만, 문서 사이 링크는 `hrefFor(id)`, 외부 링크는 `safeUrl`(http/https). 와이어프레임 블록 값이 `style`·`class`·반복 횟수로 들어가 CSS 주입·멈춤이 가능했다 → 블록 종류별 schema(추가 칸 금지·범위) + 템플릿 clamp + CSP.
- 근거 경로 검사: `relative()` 문자열만 보면 root 안의 디렉터리 링크로 밖을 읽는다 → realpath 포함 확인. 끝 줄바꿈 뒤 빈 조각을 줄로 세지 않는다.
- 자리 표시 치환을 순서대로 하면 제목에 넣은 `@DATA@`가 다시 바뀐다 → 한 번에 정규식 치환.
- 최소 JSON Schema 검사기는 `Object.hasOwn`으로 — `__proto__`·`constructor` 키가 `additionalProperties:false`를 우회한다. 모르는 키워드는 오류로.
- 예시 실행 기록은 에이전트가 쓴 것이라 "확인 전 생성 안 함"을 스스로 고쳐 적을 수 있다. 쓰기 전 확인 같은 규칙은 두 사람 방식(구현자가 답하고 질문 뒤 저장소 상태를 직접 확인)으로 증명한다.
- `pace project check`가 증거 경로 뒤 문장부호를 파일명으로 읽던 문제는 2026-10-31 수정했다. 현재 `checkEvidencePaths`는 끝의 쉼표·마침표·콜론·세미콜론을 제거한다.
- 같은 세션 안 iframe으로 다른 문서를 여는 브라우저 점검은 CSP(`default-src 'none'`)가 막는다 — 문서마다 직접 열어 본다.

## 인계와 독립 검토

기획의 인계는 ⑨다. 경로 C의 목적·범위가 확정되면 저장소 쓰기를 확인받고, 허브는 백로그 기획자에게 정본 BP-09로 위임한다. 저장소에 해당 역할이 없으면 허브가 승인 범위의 초안을 작성한다. 기존 백로그 최신화는 근거·상태의 일반 정정을 맡긴 뒤 합의 영향과 미확인 근거만 결정 권한에 대조한다.

⑧은 승인 범위의 초안과 큰 변경을 작성자와 별개의 reviewer가 목적 중심으로 검토하는 단계다. C 경로에서 다른 제공자 호출이 불가능하면 미실행 사유와 같은 제공자의 별도 새 세션을 B1에 따른 cross: false로 기록한다. 양쪽이 모두 불가능하면 허브는 초안 수용을 보류하고 독립 검토를 복구한다. 검토 생략·완화 또는 증거 공백 수용을 선택할 때 A-3을 요청한다. 목적·전략 지적이 합의를 바꾸려면 A-1로 owner에게 올린다. (이 문단은 skills/pace-intent/SKILL.md의 문구다. 2026-11-30 현재 decision-rights.md는 `A-1`·`A-3`을 검토 도구의 상태 표지로만 두고, owner 결정 범위를 다섯 가지 — 새 비용·계정·비밀 노출, 릴리즈·배포·외부 전송·저장소 밖 삭제, 목적 변경·중단, 알려진 보안·데이터 손실 위험을 안은 병합이나 보안 검사 생략, 사람만 할 수 있는 일 — 로 판정한다. B는 허브의 장애 대응이며 B1은 없다.) 다른 대형 문서에는 기존의 미실행 기록과 사용자 확인을 적용한다. 인계 확인은 쓰기 전에 하고, 초안 검토의 두 단계에는 첫 독립 판단을 받은 뒤 작업 문서를 전달한다.

## Canvas와 기획 정본

plan.json은 화면·상태·추적 및 명시적 요소 이동의 의미 정본, Canvas는 시각 정본이다. 신규 기획은 wireframes 중복 입력 없이 작성하고 기존 wireframe.html은 기본 렌더에서 보존한다. 명시적인 `--legacy-wireframe`은 구 입력을 다시 렌더한다. 생성 이후 실제 프레임·요소 ID를 plan에 기록하고 ID 교체 시 이름으로 추정하지 않는다. 미리보기 출처·소유권 계약은 skills/pace-intent/references/preview.md에 있다.

## 업무별 형식과 최소 추적

문서 템플릿은 개발 업무의 예시이며 별도 산출물은 계약에서 링크할 수 있다. 명령이 읽는 필수 절·기준 ID·상태 표는 유지하고, 그 밖의 본문·추가 절·산출물 형식은 업무에 맞게 고른다. 필수 구조를 삭제하는 대안은 파서·이력·상태 호환 비용 때문에 채택하지 않았다. 정본 skills/pace-project-dev/references/document-shape.md는 P020 T01 이후 명령이 읽는 구조와 자유 영역의 표만 남겼다 — 목표→전략→단계→관측의 최소 연결 안내, 구조 축소 비교표, TASK 파서 한계 문단은 원칙 정비로 지웠다. intent check/하네스 형식 통과는 구조 호환일 뿐 목표 타당성·달성 판정이 아니다(정본의 마감 행: "목표 달성은 별도 판단"). 실제 비개발 성과는 예시/가상 CLI 호환 실험과 구별한다.

## 이미지 미리보기와 브라우저 해시

pace intent preview는 명시한 제품 프레임·요소 ID를 읽어 이미지와 클릭 경계를 만들고 plan·Canvas·PNG·도구·HTML 출처를 확인한다. 소유 확인된 파생물만 갱신하고 미연결·충돌·stale을 구분한다. Windows에서 미설치 글꼴 fallback 경고는 보존·표시하며 잘림과 배치는 별도 눈 확인이 필요하다. HTML 파서는 줄바꿈을 LF로 정규화하므로 인라인 스크립트 CSP 해시도 정규화한 값으로 계산하고 도구 파일의 checkout 바이트를 고정한다. [근거: src/intent/preview.ts, skills/pace-intent/references/preview.md]

화면 보드의 영역 표지와 note는 설명 레이어이며 plan.links의 명시적 이동과 자동 동기화되지 않는다. 둘이 같은 행동을 기술하면 작성자가 서로 대조해야 하고, 검증 통과가 설명 문구까지 일치함을 뜻하지 않는다. [근거: skills/pace-canvas-skills/canvas-wireframe/SKILL.md, skills/pace-intent/references/preview.md]

기존·변경 화면의 근거 경로는 생성 때의 `--root` 또는 현재 폴더를 기준으로 한다. 출력 폴더가 제품 루트라는 보장은 없다. preview `--verify`는 기록된 plan·Canvas·출력·도구 해시를 확인하며 외부 근거 파일 자체는 다시 검사하지 않는다. [근거: src/intent/preview.ts, skills/pace-intent/references/preview.md]

## 근거 변경 대조 (2026-11-24)

현재 document-shape.md의 최소 추적/명령용 필수 구조/업무별 본문 선택과 말미 TASK 파서 한계 설명을 대조했다. 구조 파서는 전체 Markdown renderer가 아니라는 설명이 추가돼도 기획 정본/인계 확인/실제 성과 구분을 유지한다. T06 팀 표의 구조 검증도 별도이며 intent의 의미 판정을 대신하지 않는다.

## 근거 변경 대조 (2026-11-28)

현재 decision-rights A-1/A-3 및 B1을 대조했다. 합의 범위의 작성·정정과 독립 검토는 진행하고 실제 합의 변경이나 검증 생략·완화만 owner에게 올리는 인계 경계를 유지한다. [근거: skills/pace-project-dev/references/decision-rights.md]

## 0.1.6 근거 대조 (2026-11-29)

skills/pace-intent/SKILL.md는 중복된 ⑨ 가운데 Feedback and memory를 ⑩으로 바로잡고 결정 번호 태그를 지웠다. references/handoff.md 제목은 SKILL.md ⑨를 가리키게 고쳤다. 인계가 ⑨이고 교차 검토가 ⑧이라는 이 페이지의 서술은 그대로 맞다. 현재 본문과 diff를 대조했으며 과거 실측을 다시 수행한 것으로 해석하지 않는다.

## 0.1.7 근거 대조 (2026-11-30)

P020 T01·T03의 세 근거 변경을 대조했다. document-shape.md는 명령이 읽는 구조와 자유 영역 표만 남기고 최소 연결 안내·구조 비교표·파서 한계 문단을 지워 업무별 형식 절을 현재 정본에 맞게 고쳤다. decision-rights.md는 owner 결정 범위를 다섯 가지 목록으로 바꾸고 A-1·A-3을 도구 상태 표지로, B를 허브 장애 대응으로 다시 정의했다. 인계 절의 A-1·A-3·B1 문구는 pace-intent SKILL.md가 아직 쓰는 표현이므로 남기되 현재 결정 권한과의 차이를 덧붙였다. required-roles.md에서 BP-07(검토 반영안)이 사라지고 BP-09는 허브 PM에게 초안·현재 근거·결정과 선택지를 반환하는 요건으로 줄었다. 허브가 경로 C에서 BP-09로 백로그 기획자에게 위임하는 서술은 그대로 맞다. SKILL.md가 링크하는 BP-07과 `#백로그-기획자-요건` 절은 현재 required-roles.md에 없다. 2026-11-28 대조 절은 그 시점의 기록이다. 현재 본문과 diff를 대조했으며 과거 실측을 다시 수행한 것으로 해석하지 않는다.


## 0.2.0 릴리즈 근거 대조 (2026-12-11)

0.2.0 릴리즈에서 `skills/pace-project-dev/references/document-shape.md`·`goal-review.md`가 각각 `workflow.md`·`verification.md`로 통합되어 `pace-intent` 링크를 갱신했다. 3레이어 구조와 검증 계약은 유지된다.
