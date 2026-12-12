# 메모리 목차

> 자동 생성 — 직접 고치지 말 것. 변경은 `pace memory` 명령.

## 열린 이슈

- [자식 표시 환경 상속과 회귀 검사](../../backlogs/memory/자식-표시-환경-상속과-회귀-검사.md) — 회귀 검사 시 자식 표시 상속 여부를 확인하고 실패 원문·격리 환경 결과를 함께 보고한다
- [Canvas 추출 도구 Chrome 프로필 잔여](../../backlogs/memory/canvas-추출-도구-chrome-프로필-잔여.md) — 0.1.2 렌더 뒤 소유 Chrome 임시 프로필이 남는 경합을 상류에 전달하고 새 봉인 버전에서 확인한다
- [검사 실행 자손 회수와 결과 무결성](../../backlogs/memory/검사-실행-자손-회수와-결과-무결성.md) — 정상 종료 자손·Windows 회수와 테스트 결과 위조 경계를 개선·실기 검증한다
- [POSIX 감시자 PID 재사용 검토](../../backlogs/memory/posix-감시자-pid-재사용-검토.md) — POSIX 감시자의 부모·감시자 PID 재사용 경합을 검토한다
- [main 직접 finish 브레인 반영 검사 모순](../../backlogs/memory/main-직접-finish-브레인-반영-검사-모순.md) — main 직접 프로젝트 finish가 커밋 안 한 변경만 보고 브레인 반영을 판정해, 브레인을 고친 main 직접 프로젝트는 통과 불가 — 프로젝트 번호 커밋도 보게 고친다
- [ACP 쓰기 편집 경로 미대조](../../backlogs/memory/acp-쓰기-편집-경로-미대조.md) — ACP 쓰기 모드에서 편집 도구 자동 허용이 경로를 대조하지 않아 작업사본 밖 편집도 승인 없이 허용될 수 있다 — 워크트리 안 경로만 자동 허용하게 고친다
- [Orca 캡처 래스터 배율의 운영 경로 대조](../../backlogs/memory/orca-캡처-래스터-배율의-운영-경로-대조.md) — 실제 플레이북 재캡처에서도 viewport 정보와 JPEG 배율이 일치하는지 확인한다
- [직접 CLI 관측의 Orca 수명 보고 상속](../../backlogs/memory/직접-cli-관측의-orca-수명-보고-상속.md) — 중첩 Codex 실측은 Orca 세션 환경을 격리하고 부모 작업 종료로 오인되지 않는지 확인한다
- [daemon stop 직후 start 무시](../../backlogs/memory/daemon-stop-직후-start-무시.md) — macOS에서 pace daemon stop 직후 start가 서비스를 띄우지 않음 — stop이 종료 확인 전에 반환하는지, launchctl start가 종료 중 작업에 걸리는지 확인한다
- [T04 사후 사전검토 지적 3건](../../backlogs/memory/t04-사후-사전검토-지적-3건.md) — daemon 승인·복구 검증 보강 3건 — 만료 시각 지난 pending 승인 콜백 단위 시험, 부분 쓰기 뒤 강제 중단 복구 실측, 강제 종료 직전 daemon 소유권 대조
- [잠금 소유자 조회 미확정](../../backlogs/memory/잠금-소유자-조회-미확정.md) — 첫 실측의 owner unknown 원인을 확정하지 말고 재발 시 ownerCheck와 조회 실패 조건을 수집한다
- [백로그 대시보드 자료 8MB 상한 초과](../../backlogs/memory/백로그-대시보드-자료-8mb-상한-초과.md) — backlogs/dashboard/data.js가 텍스트 상한 8MB에 닿아 파일 1,296개가 빠진다 — 제외 정책·분할을 검토한다
- [백로그 대시보드 잠금이 추적 파일 삭제 가능](../../backlogs/memory/백로그-대시보드-잠금이-추적-파일-삭제-가능.md) — backlogs/dashboard의 죽은 PID 형식 .pace-refresh-lock 복구가 같은 이름의 Git 추적·사용자 파일까지 지우는지 확인하고 소유 근거를 넣는다
- [Orca 하위 Run 우편함으로 간 허브 회신 미처리](../../backlogs/memory/orca-하위-run-우편함으로-간-허브-회신-미처리.md) — 워크트리 PM이 하위 Run 우편함 알림을 따라가 허브 dispatch 회신이 [unhandled]로 남는다 — idea orca-ack-안내-불일치와-우편함-비보존의 실측
- [project new 번호 할당과 쓰기 경합](../../backlogs/memory/project-new-번호-할당과-쓰기-경합.md) — 동시 project new가 같은 번호를 받거나 같은 경로 문서를 덮어쓸 수 있다 — 번호 폴더 배타 생성으로 예약한다
- [전체 검사 간헐 실패 시험 묶음](../../backlogs/memory/전체-검사-간헐-실패-시험-묶음.md) — 전체 검사에서 간헐 실패를 만나면 검사 동시 실행 안정화 백로그의 evidence 목록과 대조하고 단독 재실행으로 가린다 — 새 항목은 그 목록에 더한다
- [호스트 기능 표와 팀 구성원 호출 우선순위](../../backlogs/memory/호스트-기능-표와-팀-구성원-호출-우선순위.md) — tools.md 호스트 기능 우선 표·goal-review 2단계 호스트 검토와 팀 구성원 PACE 호출 안내의 우선순위를 정리한다
- [검사 선언 없는 저장소의 무검사 병합](../../backlogs/memory/검사-선언-없는-저장소의-무검사-병합.md) — docs/README.md에 검사 선언이 없으면 finish가 알림만 남기고 후보 검사 표시를 기록해 merge가 받는다 — 선언 없음이면 첫 마감을 막을지 정한다
- [리드 토큰에서 ACP·실패 호출 미차감](../../backlogs/memory/리드-토큰에서-acp-실패-호출-미차감.md) — 리드 몫에서 빼는 Claude 호출이 성공한 -p 세션 기록뿐이라 ACP·실패 호출 토큰이 리드에 남는다 — 지표 정확도만 영향
- [마감 실패 복원과 검사 지문의 남은 한계](../../backlogs/memory/마감-실패-복원과-검사-지문의-남은-한계.md) — finish 실패 복원이 마감 산출물의 훅 동시 편집을 덮고, 검사 중 줄 끝만 바뀐 변경은 지문에 안 잡히며, main 직접 마감은 목차 재생성 뒤 실패하면 재시도가 막힌다 — 고칠지 정하고 고치면 기존 판정 재활용
- [메모리 slug 장치명 예약](../../backlogs/memory/메모리-slug-장치명-예약.md) — Windows 장치 이름 slug(con·nul·aux·com1 등)가 메모리 파일로 만들어지고 git add가 실패한다 — 예약어로 막는다
- [메모리 slug 재사용 시 옛 출력이 다른 항목을 닫음](../../backlogs/memory/메모리-slug-재사용-시-옛-출력이-다른-항목을-닫음.md) — 백로그 항목이 닫힌 뒤 같은 이름의 프로젝트 항목이 생기면 이전 목록의 slug로 done이 새 항목을 닫는다 — 저장 위치 접두어를 항상 출력·요구할지 검토
- [무시된 메모리 저장소에서 이슈·아이디어 사용 불가](../../backlogs/memory/무시된-메모리-저장소에서-이슈-아이디어-사용-불가.md) — .pace/memory를 git-ignore하는 저장소는 이전이 거부되고 이슈·아이디어 add·show·done이 막힌다 — 거부 문구에 backlogs/memory 무시 규칙 추가 안내를 넣는다
- [병합 문 비밀 검사가 중간 커밋을 안 봄](../../backlogs/memory/병합-문-비밀-검사가-중간-커밋을-안-봄.md) — secret-scan은 현재 트리만 읽어, 중간 커밋에 넣었다 지운 비밀이 병합으로 main 이력에 들어간다 — main..대상에서 새로 도달하는 블롭에 같은 판정을 적용할지 검토
- [사건 로그 끝 개행 없으면 행이 이어 붙음](../../backlogs/memory/사건-로그-끝-개행-없으면-행이-이어-붙음.md) — log.jsonl 마지막 줄에 개행이 없으면 사건 기록기가 새 행을 같은 줄에 이어 써 두 행이 깨진다 — 쓰기 전 끝 개행을 확인한다
- [역할 메모리 파일 하나 손상 시 역할 전체 정지](../../backlogs/memory/역할-메모리-파일-하나-손상-시-역할-전체-정지.md) — 역할 메모리 한 건의 형식 오류·비밀 의심이 그 역할 시작·호출·team sync를 모두 막고 remove도 막힌다 — 삭제는 엄격 판독 없이 허용하고 오류에 경로를 넣는다
- [태스크 토큰이 누적값으로 겹쳐 태스크 밖이 음수](../../backlogs/memory/태스크-토큰이-누적값으로-겹쳐-태스크-밖이-음수.md) — P020 METRICS.md에서 T04~T06 토큰이 같은 누적값이고 태스크 밖이 음수다 — 병렬 태스크의 토큰 귀속을 stats에서 고친다
- [Windows 워크트리 Codex 쓰기 모드 거부](../../backlogs/memory/windows-워크트리-codex-쓰기-모드-거부.md) — pace agent run --agent codex --mode p --write가 Windows git 워크트리에서 split writable roots 오류로 모든 명령을 거부한다 — 쓰기 루트를 하나로 만들거나 대체 경로를 마련하라
- [Windows 팀 템플릿 CRLF 검사 실패](../../backlogs/memory/windows-팀-템플릿-crlf-검사-실패.md) — 팀 원본 템플릿을 CRLF로 체크아웃한 Windows에서도 기존 역할 시험이 통과하도록 줄 끝 가정을 정리한다.
- [대시보드 자산 후속 3건](../../backlogs/memory/대시보드-자산-후속-3건.md) — P027 검토 non-blocking 3건 — EXDEV, readSnapshot 복구 축소, Orca에서 data.js file 링크 차단 — 필요해지면 고친다
- [마감 검사 중 브랜치 전환과 명령별 전후 비교](../../backlogs/memory/마감-검사-중-브랜치-전환과-명령별-전후-비교.md) — finish가 검사 전후에 HEAD 커밋만 대조해 같은 커밋의 다른 브랜치로 바뀌면 그 브랜치에 마감 커밋이 생기고, 보안 검사와 의존성 감사는 전후 지문을 한 번만 대조한다 — 브랜치 ref를 고정하고 명령마다 대조할지 정한다

## 지킬 것 · 하지 말 것

- [Orca 안 전체 검사는 브라우저 E2E 끔](orca-안-전체-검사는-브라우저-e2e-끔.md) — Orca 터미널에서 npm run check는 PACE_SKIP_BROWSER_E2E=1로 돌린다 — playbook E2E 4개가 Orca 브라우저 탭을 열어 사용자 화면을 어지럽힌다. 브라우저 동작을 바꾼 일만 켠다
- [같은 영역 재지적 때 문제 해결자 호출](검토-소진-공동-시도마다-문제-해결자-호출.md) — 백로그·태스크 검토에서 같은 영역이 2회 이상 재지적되면 허브가 직접 진단하기 전에 pace-troubleshooter를 먼저 부른다
- [by user 기록 변경은 먼저 허브에](by-user-기록-변경은-먼저-허브에.md) — by user waiver·decision의 해시·내용 변경은 바꾸기 전에 허브에 묻는다
- [검토·검증·테스트는 필수 기능 위주](검토-검증-테스트는-필수-기능-위주.md) — 규칙·검사·양식을 더하기 전 docs/PRINCIPLES.md에 비춘다 — 목표·'항상 ~이다' 완료 정의·넘지 않을 선만 주고, 도구는 main 문에서만 막는다
- [리모델링은 기존 것 검토부터](리모델링은-기존-것-검토부터.md) — PACE를 고치거나 새 장치를 제안하기 전에 기존 스킬·도구·명령·양식을 먼저 확인한다 — 재활용하거나 제거하고, 새로 만드는 것은 있는 것으로 안 될 때만
- [작업자 멈춤은 유휴 신호로 감지](작업자-멈춤은-유휴-신호로-감지.md) — Orca 작업자 대기 때 보고 대기와 함께 terminal wait --for tui-idle을 건다 — 보고 없이 유휴면 터미널 끝을 읽고 orchestration send로 재개시킨다
- [허브는 일을 팀 에이전트에 맡긴다](허브는-일을-팀-에이전트에-맡긴다.md) — 허브 PM은 기획·검토·구현을 직접 하지 않고 팀 에이전트(백로그 기획자·리뷰어 등)에 맡긴다 — 워크트리 작업자는 owner가 정하지 않으면 Codex로 띄운다
- [Windows PC 마감은 WSL 격리 finish](windows-pc-마감은-wsl-격리-finish.md) — Windows PC에서 프로젝트 마감은 묻지 말고 WSL 격리 저장소의 정규 finish로 한다 — Windows 전체 검사를 재실행·대조하며 기다리지 않는다. Windows 전용 변경은 닿는 시험과 실기를 Windows에서 따로 돌려 마감 문서에 연결한다

## 사용자

- (없음)

## 진행 상황

- [진행 상황](status.md) — 어디까지 했나 · 다음 할 일 · 막힌 것

## 할 일

- [pace agent Codex 호스트 조건 안내 확인](pace-agent-codex-호스트-조건-안내-확인.md) — Codex 호스트의 네트워크 허용·중첩 Codex의 샌드박스 해제 필요 안내가 실제 사용 때 드러나는지 확인한다
- [로그온 자동 기동 병합 후 실측](로그온-자동-기동-병합-후-실측.md) — P005 병합 후 운영 PC(macOS)에서 재로그온 뒤 launchd(io.pace.daemon RunAtLoad)로 daemon이 수동 start 없이 새로 뜨는지 실제 확인한다 — Windows PC daemon은 owner이 제거
- [A2UI를 Orca에서 띄울 수 있는지 확인 시험](a2ui를-orca에서-띄울-수-있는지-확인-시험.md) — owner가 시작하자고 할 때 Orca 옆 패널이나 내장 브라우저 탭에 A2UI 화면 하나를 띄우고 버튼 답이 에이전트 세션으로 돌아오는지 확인한다
- [P018 병합 뒤 허브 PM 후속 3건](p018-병합-뒤-허브-pm-후속-3건.md) — P017에서 미룬 재생 시험을 최종본에서 돌려 흐름·교착 검출과 사후 검토의 과차단 여부를 owner에게 보고한다
- [Windows PC에서 확인 목록 돌리기](windows-pc에서-확인-목록-돌리기.md) — Windows PC를 쓸 때 Windows PC 실측 묶음 백로그의 확인 목록을 한 번에 돌리고 결과 칸을 채운다 — Windows에서만 보이는 새 문제도 그 목록에 더한다
- [실험 준비 프로젝트 뒤 메모리와 배우는 고리 개선 묶음](실험-준비-프로젝트-뒤-메모리와-배우는-고리-개선-묶음.md) — 기존 기능 정비 백로그를 프로젝트로 착수한다 — 정의 일곱 문장·브리프 일곱 개·owner 답은 백로그에 모두 있다
- [최소 하네스 실험 프로젝트는 대시보드 백로그](최소-하네스-실험-프로젝트는-대시보드-백로그.md) — BL261127_02(재정의 완료 2026-11-30, 1차 B 브리프 3개)를 새 세션에서 프로젝트로 착수하고 워크트리는 Codex로 — 끝나면 P018과 비교
- [P020 병합 뒤 실사용 관측](p020-병합-뒤-실사용-관측.md) — 다음 실제 프로젝트에서 Codex 자동 훅 호출 기록·병렬 작업 귀속, 역할 메모리 전달, 역할 회고·메모리 승격을 확인하고 P020 PROJECT-CLOSE 남은 일에 결과를 남긴다
- [pace-intent 스킬 끊긴 참조 정리](pace-intent-스킬-끊긴-참조-정리.md) — skills/pace-intent/SKILL.md가 없어진 BP-07·required-roles 백로그 기획자 요건 앵커·결정 권한 A·B1을 가리킨다 — 현재 decision-rights·required-roles에 맞춰 고친다
- [브레인 stale-source 11쪽 주장 대조](브레인-stale-source-11쪽-주장-대조.md) — pace brain lint가 stale-source로 표시한 11쪽(P029의 harness·event-log·team-input·cli·SECURITY 변경과 2026-12-04 이전 변경)의 주장을 근거와 대조해 고치고 updated를 맞춘다 — 대조 없이 날짜만 올리지 않는다
- [마감 테스트 범위와 테스트 기록 프로젝트](마감-테스트-범위와-테스트-기록-프로젝트.md) — ACP 읽기 전용 자동 확인 프로젝트 마감 뒤, 마감 검사를 보안 검사·타입 검사·관련 테스트로 줄이고 테스트 실행을 log.jsonl에 남기는 일을 한 프로젝트로 시작한다

## 메모 (사실·결정)

- [비밀 검사 오탐 축소 결정](비밀-검사-오탐-축소-결정.md) — (사용자 결정) secret-scan 파일 단위 제외 5개 제거, hasSecret은 코드 표현식 오탐만 축소 — 리터럴 탐지는 유지

## 개선 아이디어

- [브레인 변경 감지 후속 정밀화](../../backlogs/memory/브레인-변경-감지-후속-정밀화.md) — stale-source 검사의 날짜·main 직접 프로젝트·특수 경로 한계와 기존 경고 후보를 후속 점검
- [slugify 코드 포인트 단위 자르기](../../backlogs/memory/slugify-코드-포인트-단위-자르기.md) — slugify의 80자 자르기를 코드 포인트 단위로 — 서로게이트 중간에서 잘리면 멱등이 깨져 항목을 못 연다
- [기존 메모리 가드 점검 명령](../../backlogs/memory/기존-메모리-가드-점검-명령.md) — 저장된 메모리 중 쓰기 원칙 위반 항목을 목록으로 보여 주는 점검 명령 검토(pace memory lint)
- [브레인 페이지 파일 경로 검증](../../backlogs/memory/브레인-페이지-파일-경로-검증.md) — brain addPage의 file 입력을 slugify 결과로 제한한다
- [비밀 판정 규칙 보강](../../backlogs/memory/비밀-판정-규칙-보강.md) — hasSecret이 대문자 값·한글 키워드·구분자 없는 비밀번호를 놓친다 — 규칙 보강 검토
- [설치 스킬 경로 경계 강화](../../backlogs/memory/설치-스킬-경로-경계-강화.md) — 스킬 복사 시 심볼릭 링크와 대상 경로 경계를 검증하고, Windows 스킬 교체 EPERM에 재시도·이름 바꾼 뒤 지우기를 넣는다
- [에이전트 호출 공용 SDK](../../backlogs/memory/에이전트-호출-공용-sdk.md) — pace agent 핵심을 SDK로 제공하고 각 앱 저장소가 복사해 쓰게 한다 — owner 재요청 시 착수
- [commands 태스크 경로 내용 합치기](../../backlogs/memory/commands-태스크-경로-내용-합치기.md) — S3가 매번 읽는 commands.md의 check·done·log를 태스크 경로 문서로 합칠지 검토
- [브레인 대규모 lint와 긴 이력 실측](../../backlogs/memory/브레인-대규모-lint와-긴-이력-실측.md) — 수천 페이지 lint와 긴 Git 이력 쓰기의 상한을 실측하고 필요하면 최적화한다
- [브레인 동시 쓰기 목차 경합](../../backlogs/memory/브레인-동시-쓰기-목차-경합.md) — 동시 쓰기에서 브레인 목차 누락을 막는 잠금·재생성 방식을 검토한다
- [스트림 출력 비밀 제거](../../backlogs/memory/스트림-출력-비밀-제거.md) — daemon 이벤트 스트림·메신저로 나가는 에이전트 출력의 비밀 제거를 체감 속도를 지키며 설계한다
- [진행 중 프로젝트 작업자 재기동](../../backlogs/memory/진행-중-프로젝트-작업자-재기동.md) — 커밋이 쌓인 worktree에 새 작업자를 띄우는 명령을 만든다 — start --launch는 main 조상 검사로 거부
- [pace-intent L3 렌즈 후보(예시가 쓰지 않음)](../../backlogs/memory/pace-intent-l3-렌즈-후보-예시가-쓰지-않음.md) — L3 예시가 부르지 않은 렌즈 후보 — 다음 L3 예시가 부르면 만든다
- [pace-intent process: 질문에 보는 렌즈를 밝히지 않음](../../backlogs/memory/pace-intent-process-질문에-보는-렌즈를-밝히지-않음.md) — 질문 이유 줄에 지금 보는 렌즈 이름이 없어 왜 묻는지 헷갈린다는 지적 — 시험 세션 2회(실사용 0회)
- [pace-intent proof: L3 결제 시퀀스 요구](../../backlogs/memory/pace-intent-proof-l3-결제-시퀀스-요구.md) — L3는 IA 최상위·핵심 흐름만인데 결제 유스케이스는 시퀀스를 요구 — 깊이별 시퀀스 규칙 정리 후보
- [pace-intent usecase secondary 누락 렌더 실패](../../backlogs/memory/pace-intent-usecase-secondary-누락-렌더-실패.md) — usecase 템플릿이 선택 필드 secondary 없으면 'u.secondary is not iterable'로 빈 화면 — verify 13검사 통과
- [pace-intent wireframe 데스크톱 영역 배치](../../backlogs/memory/pace-intent-wireframe-데스크톱-영역-배치.md) — wireframe이 세로 쌓기만, 사이드바·본문·우측 패널 배치 불가, 기본 모바일 — opalwrite layout.html 수작업
- [pace-scout 본문 추출 잡음과 카드 범위](../../backlogs/memory/pace-scout-본문-추출-잡음과-카드-범위.md) — fetch 본문에 사이트 메뉴·관련 기사가 섞여 인용 대조가 본문 밖 글자도 통과시키고, 카드가 근거 출처의 모든 주장을 펼친다
- [확장 후보](../../backlogs/memory/확장-후보.md) — 다중 프로필·프로필 브레인 등 남은 확장 후보 — 착수 시 새 백로그로
- [가림 요소 사람 확인 복구 후보](../../backlogs/memory/가림-요소-사람-확인-복구-후보.md) — 가림 대상 읽기 요소의 선택자가 바뀌면 구조 선택자·box만으로 사람 확인 필수 복구 후보를 만든다
- [사람 확인 대기 완료 표시 명령](../../backlogs/memory/사람-확인-대기-완료-표시-명령.md) — pendingHumanChecks 대기 항목을 사람이 이미지 확인 뒤 확인 완료로 표시하는 명령을 둔다
- [main 직접 프로젝트 착수 기록](../../backlogs/memory/main-직접-프로젝트-착수-기록.md) — main 직접 프로젝트도 start처럼 상태 진행·착수 결정 log.jsonl을 남기는 명령(start --main 등)을 둔다
- [대시보드 local.js 복구 경합](../../backlogs/memory/대시보드-local-js-복구-경합.md) — ensureLocalLink 복구가 내용 확인 직후 교체된 파일을 덮을 수 있는 좁은 창 — local.js 쓰기를 refresh 잠금 안으로 옮기는 안 검토
- [읽기 전용 실행기 버전 재검증](../../backlogs/memory/읽기-전용-실행기-버전-재검증.md) — CLI 버전이 바뀌면 읽기 전용 강제의 기존 실측 증거를 재검증하도록 개선한다
- [문서 표 SECURITY 적용 범위 정렬](../../backlogs/memory/문서-표-security-적용-범위-정렬.md) — 정의서 문서 표의 docs/SECURITY.md 적용 범위를 민감 경로 표와 맞춘다(skills/pace-playbook-maker/tools/·src/project/situation.ts 누락)
- [서브 문서 내부 구조 정리](../../backlogs/memory/서브-문서-내부-구조-정리.md) — 원문 그대로 옮긴 DAEMON.md(한 문단)·DASHBOARD.md(절 없음)·TESTING 검사 선택(한 문장)을 절로 나눠 찾기 쉽게 — 정의서 크기 여유 6%도 함께 본다
- [정의서 측정 도구 제공](../../backlogs/memory/정의서-측정-도구-제공.md) — pace-project-init의 정의서 측정(크기·절·비고·미등록 폴더·문서·서브 문서)을 CLI나 스킬 도구로 제공 — 지금은 analysis.md에 재는 법만 있다
- [daemon 설정 PC 이전](../../backlogs/memory/daemon-설정-pc-이전.md) — daemon 설정 내보내기·가져오기로 새 PC 설치를 토큰 입력 하나로 줄인다
- [공유 잠금 가용성 보강](../../backlogs/memory/공유-잠금-가용성-보강.md) — 안전 확인을 보존하는 guard 복구·busy 대기 큐를 별도 설계한다
- [사람 식별자 user·owner 통일](../../backlogs/memory/사람-식별자-user-owner-통일.md) — 결정 주체 user(review-note·LogActor·waiver)와 수신자 owner(P009 --to)를 owner로 통일하고 user는 옛 값으로 읽기 검토
- [소통 원장 운영 보강](../../backlogs/memory/소통-원장-운영-보강.md) — 실사용 근거로 영수증 형식·부분 stats·증분 조회와 guard 가용성 보강을 설계한다
- [Codex 작업자 worktree 신뢰 사전 점검](../../backlogs/memory/codex-작업자-worktree-신뢰-사전-점검.md) — 작업자를 Codex로 바꿀 때 worker-start가 agent-trust-workspace로 막힌다 — 착수 전 계정별 신뢰 점검·안내를 넣는다
- [Orca ack 안내 불일치와 우편함 비보존](../../backlogs/memory/orca-ack-안내-불일치와-우편함-비보존.md) — Orca check --ack에 delivery id가 필요한데 메시지에 없고, 코디네이터 터미널 우편함은 닫으면 사라진다 — Orca 상류 전달 또는 PACE 쪽 보존 절차를 검토한다
- [단계형 백로그 중간 관문 병합](../../backlogs/memory/단계형-백로그-중간-관문-병합.md) — 백로그 1개=프로젝트 1개라 중간 관문 결과를 먼저 병합할 길이 없다 — 단계형 업무 안내나 부분 병합을 검토한다
- [백로그 brief 명령 worktree 실행 제한](../../backlogs/memory/백로그-brief-명령-worktree-실행-제한.md) — pace backlog brief는 main 체크아웃에서만 돌아 프로젝트 worktree에서 BR을 추가하려면 임시 main 사본 우회가 필요하다 — worktree 실행 허용 또는 안내를 검토한다
- [병합 대기 중 memory 쓰기가 merge 차단](../../backlogs/memory/병합-대기-중-memory-쓰기가-merge-차단.md) — 병합 대기 중 pace memory가 main에 파일을 써서 merge가 커밋 안 한 변경으로 막힌다 — merge 전 메모리 변경 처리 절차·게이트를 검토한다
- [의도적 대기 작업자 경보 억제](../../backlogs/memory/의도적-대기-작업자-경보-억제.md) — owner 응답을 일부러 기다리는 작업자를 '보고 없이 멈춤'으로 escalation하지 않게 workerSpec에 대기 신호를 둔다
- [체인에서 세션 이어 가기](../../backlogs/memory/체인에서-세션-이어-가기.md) — pace agent run --chain에 이어가기를 더한다 — 세션 ID가 에이전트별이라 단계마다 ID를 받고, 폴백으로 에이전트가 바뀌면 새 세션+요약 인계로 간다
