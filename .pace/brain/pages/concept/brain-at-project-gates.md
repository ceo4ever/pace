---
type: concept
title: 브레인은 프로젝트 관문에서 챙긴다
summary: "브레인은 부트에 넣지 않고, 하네스가 두 관문에서 챙긴다 — new가 관련 페이지 후보를 계약 재료에, finish가 PROJECT-CLOSE 브레인 행(반영·해당 없음+이유)을 확인"
tags: []
sources: [대화:2026-10-24, code:src/project/harness.ts]
related: [brain-pull-not-push, 작업-하네스-흐름]
created: 2026-10-24
updated: 2026-12-11
status: active
---


## 결정
- 메모리는 부트가 매 세션 주입하지만 브레인은 지침으로만 '필요할 때 찾게' 되어 있어 놓치기 쉬웠다(2026-10-23 세션: 옛 백업은 직접 여러 번 뒤지고 브레인 검색은 두 번).
- 매 세션 비용(부트 주입)은 늘리지 않고, 브레인이 가장 필요한 두 순간을 하네스가 챙긴다.
  - `pace project new`: 프로젝트 이름(과 --from BL 출처의 BACKLOG.md·BR 브리프 제목)으로 검색해 최대 5개를 PROJECT.md 재료에 '확인 전 후보'로 넣는다. 결과 없음·검색 실패도 한 줄로 남긴다.
  - `pace project finish`: PROJECT-CLOSE 정본 반영 표의 브레인 행을 본다. 반영이면 .pace/brain/pages/ 변경(커밋 전 포함), 해당 없음이면 이유. main 직접 프로젝트도 확인한다.

## 함정
- 검색이 단어 단위라 후보에 잡음이 섞인다(예: '설치 복사'의 1순위가 프로필 페이지). 그래서 후보는 분석 단계에서 에이전트가 거른다.
- 템플릿 기본 행(브레인)이 첫 칸을 채워, 반영 칸까지 본 뒤에 '정본 반영 표가 비었다'를 판정해야 한다(리뷰 지적).
- 옛 템플릿으로 PROJECT-CLOSE를 쓴 진행 중 프로젝트는 브레인이 있는 저장소에서 finish가 브레인 행을 요구한다 — 메시지에 고칠 방법이 있다.

## 근거 변경 후보를 finish에서 다시 보는 이유

finish는 브랜치 변경 파일과 위키 sources의 교집합(디렉터리 근거의 하위 파일 포함)으로 갱신 후보를 알리도록 보강했다. lint의 날짜 비교만으로는 같은 날의 수정·아직 커밋하지 않은 변경을 놓치므로, 프로젝트가 끝나는 시점의 변경 집합도 사용한다.

브레인 행을 "해당 없음"으로 두면 각 후보의 전체 상대 페이지 경로와 여전히 유효한 이유를 비고에 적는다. 막연한 "새 결정 없음"으로 검토가 생략되는 것을 막으면서, 주장이 그대로인데 형식상 다시 쓰게 하지는 않는다. "반영"은 기존처럼 위키 페이지 변경을 확인한다.

한계: main 직접 프로젝트는 비교할 프로젝트 브랜치가 없어 커밋 전 변경만 본다. 체리픽·rebase의 author 날짜 순서, 충돌 해결 merge의 파일 목록, 특수한 이름 변경 표기와 복잡한 심볼 꼬리는 자동 점검의 근사다. 후보 알림은 의미 검토를 대신하지 않는다. [[brain-pull-not-push]]의 query → file back과 함께 쓴다.

## 변경 기반 검사 추가 뒤 근거 대조 (2026-11-19)

P004 T04의 근거 변경을 대조했다. cli.ts 변경은 test changed 도움말이며 기존 부트·브레인·프로젝트 명령 분기는 그대로다. harness.ts는 정의서 목록 export, changed 전용 검증 commit 인자 및 셸의 구조화된 실행 상태를 추가했다. 인자를 생략한 기존 all/finish의 main 기준과 ok/output 계약은 유지하며, 설치·프로젝트 생명주기·지표·사건·부트 전달은 변경하지 않았다. README의 OPAL 채택 경로도 유지했다. 따라서 위 기존 주장과 실측의 역사적 한계를 유지한다. 원래 시험 본문과 최종995건의 범위/판정 보존은 T04 TASK-CLOSE 및 t03-regression-comparison에 연결되어 있다.

변경 기반 검사는 별도 경계다. 현재 staged/unstaged/untracked 작업본만 대상으로, 기준 commit과 같은 map의 명시 checks를 먼저 실행한다. 숨김 index/sparse·삭제·미분류·불확실성은 실제 전체 검사로 전환하고, 시작 후 실제 실패1·예외 확인 불가3은 성공으로 숨기지 않는다. 커밋된 브랜치 차이는 빠른 범위에 포함하지 않으며 finish 전체 검사를 유지한다. 자세한 근거는 [[변경-기반-검사와-실행-선언-신뢰-경계]]다. Windows 관측을 실제 설치기·POSIX·다른 프로젝트 일반 성능 검증으로 확대하지 않는다.

## 팀/소통 하네스 추가 뒤 관문 대조 (2026-11-24)

P009의 role start·소통 privacy·팀 회고 필수 판정은 new의 brainCandidates/withBrainMaterials와 finish의 checkBrainRow/brainUpdateCandidates/lint를 대체하지 않는다. 현재 harness.ts의 세 경로와 test/project-harness.test.ts의 후보·정본 행·후보별 이유 회귀를 직접 대조했다. 팀 회고 누락도 추가 보류 원인이며 브레인 행 통과가 이를 대신하지 않는다. 과거 P004 검사 수치는 해당 후보의 역사적 실행 범위로 유지한다.

## P013 근거 대조 (2026-11-26)

P013 finish는 Git의 태스크 후보에서 사전 검토 허가를 확인한 뒤 프로젝트 정본·브레인 행을 대조한다. 브레인 후보와 페이지 lint는 각각 프로젝트 마감 요건이다.

P019 뒤 finish의 브레인 행·갱신 후보는 알림으로 나온다(막지 않음). 브레인 lint와 PROJECT-CLOSE 브레인 행을 PM이 채우는 책임은 그대로다. 근거: src/project/harness.ts의 finish notices.

## 0.1.7 근거 대조 (2026-11-30)

P020 T04·T05와 교차 검토 보완에서 src/project/harness.ts가 크게 바뀌었다. 첫 전체 검사는 main을 반영한 결합 작업본에서 돌고, 반영 뒤에는 기계 검사만 돈다. 생성 목차(메모리·브레인 index, 대시보드 자료)는 Git 합치기에서 다시 만든다. 병합에는 실행자 `--by`를 남긴다. 브레인 관문은 그대로다. new는 brainCandidates/withBrainMaterials로 후보를 재료에 넣는다. finish는 brainUpdateCandidates로 갱신 후보를 notes에 남기고, checkBrainRow 결과와 브레인 lint 오류를 notices(알림)로 낸다. 위 결정·함정·P019 뒤 알림 주장은 유지된다. 현재 본문과 diff를 대조했으며 과거 실측을 다시 수행한 것으로 해석하지 않는다.
