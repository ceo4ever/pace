---
type: concept
title: 브레인은 필요한 것만 찾아 쓴다
summary: 브레인은 세션마다 주입하지 않고 필요할 때 검색해 쓰며 변경 근거를 lint로 대조한다
tags: [brain, search, lint]
sources: [code:src/project/brain.ts, code:skills/pace-brain/SKILL.md, 대화:2026-10-22, code:src/cli.ts]
related: [session-boot-via-hooks, memory-two-scopes]
created: 2026-10-22
updated: 2026-12-11
status: active
---

## 결정

브레인은 부트 때 넣지 않는다. LLM이 필요할 때 `pace brain search`로 찾고, 도구는 **관련 절을 모아** 출처와 함께 돌려준다(기본 약 800토큰, 페이지당 2절). 목록만 보려면 `--list`.

## 버린 대안

- 부트에 페이지 제목 목록 넣기 — 무조건 들어가는 토큰이라 브레인의 취지(필요한 것만)와 어긋난다(사용자 지적).
- 목록만 돌려주고 페이지를 다시 읽게 하기 — 호출이 두 번, 페이지 전체를 읽어 토큰이 더 든다.
- 사용자 메시지마다 훅이 자동 검색해 끼워 넣기 — 관련성을 LLM이 아니라 키워드가 판단한다.

## 찾게 만드는 장치

- `pace-brain` 스킬 설명을 "언제 찾을지" 트리거로 쓴다(스킬 설명은 원래 늘 보이므로 추가 토큰 없음).
- 검색어는 LLM이 한국어·영어·동의어로 넓힌다. 의미 검색(임베딩)은 의존성이 필요해 쓰지 않는다.

## 명령 구성

검색은 공백 무시 매칭·type/tag 필터·초안 용어 제외·점수 방식에 절 단위 취합을 더했다(목록만 돌려주는 방식을 버림).
add·update·log·lint·ingest-scan을 두고 형식 검증은 lint에 합쳤다. 코드 머리 주석에 기대는 동기화·분석 명령은 두지 않았다.
쓰기(add·update)는 형식·깨진 링크·추정 표지를 검사한 뒤 기록한다. 쓴 페이지와 양방향 빠진 링크·고아 변화만 점검하고 목차를 갱신하며 전체 점검 명령을 안내한다. 전체 lint는 `pace brain lint`, `pace brain index`, 프로젝트 마감에서 수행한다.

## LLM Wiki 보강: stale claims와 file back

형식 lint만으로는 코드 변경 뒤의 낡은 주장이 남고, 검색 실패 뒤 찾은 답이 대화에서 사라지는 빈틈을 메웠다. 브레인은 raw sources를 복사하는 곳이 아니라 여러 근거의 이유와 연결을 축적하는 위키다.

- lint의 `stale-source`는 근거가 사라졌거나 페이지 확인일 뒤에 관련 파일이 커밋된 경우를 **검토 후보**로 알린다. 코드가 바뀌었다고 주장이 틀렸다고 단정하지 않으므로 경고이고 쓰기를 막지 않는다. 의미상의 모순(contradictions)은 사람이 근거와 비교한다.
- 날짜는 최신 관련 커밋의 author 날짜를 쓰고, 커미터 날짜(rebase 시 바뀜)로 과대 경고하지 않는다. 날짜가 하루 단위이므로 같은 날 수정·미커밋 변경은 별도 검토가 필요하다. git 오류는 날짜 검사 생략을 알리되 missing 경로 검사는 유지한다.
- 근거마다 git을 띄우면 페이지가 쌓일수록 add/update 비용이 늘었다. 전체 lint는 한 번의 NUL 구분 이력 조회로 날짜 맵을 만들고, 쓰기는 변경한 페이지의 근거만 조회한다. 하위 프로젝트의 브레인은 상대 경로 출력으로 맞춘다. 백로그 약칭·파일 뒤 단순 심볼은 파일명과 구분해 거짓 missing을 줄인다.
- 검색 출력은 더 찾은 답의 file back을 안내하지만 검색 자체는 읽기 전용이다. 다시 물을 만한 답이나 여러 원본의 synthesis만 기존 페이지부터 갱신한다. query log는 질문·발견·페이지 참조의 짧은 기록이며, 페이지를 대신하지 않는다. 현재 상태·개인정보·코드에서 바로 보이는 사실을 되적립하지 않는다.
- 질의 요약의 줄바꿈은 한 줄로 접고 공개 log op를 제한한다. 자유 텍스트가 별도 기록처럼 보이는 것을 막기 위함이다.

## 변경 기반 검사 추가 뒤 근거 대조 (2026-11-19)

P004 T04의 근거 변경을 대조했다. cli.ts 변경은 test changed 도움말이며 기존 부트·브레인·프로젝트 명령 분기는 그대로다. harness.ts는 정의서 목록 export, changed 전용 검증 commit 인자 및 셸의 구조화된 실행 상태를 추가했다. 인자를 생략한 기존 all/finish의 main 기준과 ok/output 계약은 유지하며, 설치·프로젝트 생명주기·지표·사건·부트 전달은 변경하지 않았다. README의 OPAL 채택 경로도 유지했다. 따라서 위 기존 주장과 실측의 역사적 한계를 유지한다. 원래 시험 본문과 최종995건의 범위/판정 보존은 T04 TASK-CLOSE 및 t03-regression-comparison에 연결되어 있다.

변경 기반 검사는 별도 경계다. 현재 staged/unstaged/untracked 작업본만 대상으로, 기준 commit과 같은 map의 명시 checks를 먼저 실행한다. 숨김 index/sparse·삭제·미분류·불확실성은 실제 전체 검사로 전환하고, 시작 후 실제 실패1·예외 확인 불가3은 성공으로 숨기지 않는다. 커밋된 브랜치 차이는 빠른 범위에 포함하지 않으며 finish 전체 검사를 유지한다. 자세한 근거는 [[변경-기반-검사와-실행-선언-신뢰-경계]]다. Windows 관측을 실제 설치기·POSIX·다른 프로젝트 일반 성능 검증으로 확대하지 않는다.

## 팀 명령 추가 뒤 검색 경계 대조 (2026-11-24)

cli.ts의 팀 분기를 정비한 뒤에도 brain search는 searchBrain/formatSearch만 호출하고 log는 명시 brain log에서만 기록한다. 현재 cli.ts brain 분기와 brain.ts의 검색·색인·lint 경로를 직접 대조했다. 팀 역할 부트는 필요한 역할 정의를 전달하는 별도 장치이며 위키 전체를 부트에 넣는 정책으로 바뀌지 않았다.

## 0.1.7 근거 대조 (2026-11-30)

src/cli.ts의 변경은 P020의 쓰이지 않는 명령 일곱 개 제거(`team handoff`·`team lock`·`team unlock`·`team status`·`agent review-hand`·`agent review-record`·`project compare-team`), 역할 메모리 `pace memory --role`, 메모리 재분류, 병합 실행자 `--by`, P021의 `pace backlog refresh --project-dashboard`와 프로젝트 대시보드 갱신이다. brain 분기(search·add·update·lint·index·log·ingest-scan)는 바뀌지 않았고 검색은 여전히 읽기 전용이며 부트는 브레인을 넣지 않는다. 역할 메모리는 역할 호출에 그 역할의 기억만 전달하는 별도 장치로, 위키를 부트에 넣는 정책이 아니다. 현재 본문과 diff를 대조했으며 과거 실측을 다시 수행한 것으로 해석하지 않는다.
