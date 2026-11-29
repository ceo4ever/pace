# T01 음성 대조(돌연변이) — 2026-11-28

대상: `node --test --test-name-pattern "P018 T01" test/project-role.test.ts` (1회차 13건, tester 1회차 뒤 15건). 작업본 원본을 백업한 뒤 한 가지씩 바꾸고 실행, 원본 복원은 `cmp`로 확인했다.

| # | 잘못된 구현 | 결과 | 실패한 시험 |
|---|---|---|---|
| 기준 | 구현 그대로 | pass 13 · fail 0 | — |
| M1 | `newProject`의 채움 호출 제거 | fail 3 | S-1, S-3, S-4(cursor 거부) |
| M2 | legacy `resources.md`를 후보에 포함 | fail 1 | S-1 |
| M3 | 본문을 작업본에서 읽음(이름은 HEAD) | fail 1 | S-2 커밋된 maker를 작업본에서 lead로 바꿈 |
| M4 | 구성원별 오류를 무시하고 남은 lead를 셈 | fail 1 | S-2 손상 maker + 정상 lead |
| M5 | 이름·본문 모두 작업본에서 읽음 | fail 2 | S-2 두 미커밋 사례 |
| M6 | 이름만 작업본, 본문은 HEAD | 1회차 pass 13(미검출) → 시험 보강 뒤 fail 1 | tester 1회차가 반례를 냈다: 커밋된 lead를 작업본에서만 지우면 원 구현은 HEAD로 채우고 M6은 빈칸. S-1에 "작업본에서만 지운 커밋 lead"·"작업본에서만 폴더로 바꾼 커밋 maker" 양성 사례를 더해 M6을 검출한다(start가 체크아웃하는 HEAD가 기준) |
| M7 | 후보 열거가 `.md` 이름의 비-blob(tree·submodule) 항목을 건너뜀(tester 2회차 반례, 수정 전 구현) | 수정 전 RED: fail 1 → 수정 뒤 pass 16 | S-2 "committed maker path is a folder beside a valid lead" — 커밋된 구성원 이름이 폴더면 팀 손상으로 보고 빈칸 |
| M8 | 팀 폴더 자체의 Git 항목 유형 확인 제거(tester 3회차 반례: 커밋된 `.pace/team/agents`가 파일·링크) | fail 1 | S-2 "committed agents folder is a file beside a valid legacy lead" |
| M9 | 팀 경로 별칭 확인 제거(tester 4회차 반례: 대소문자 무시 FS에서 `.pace/team/Agents` 파일이 정본 `agents` 경로를 가림) | fail 1 | S-2 "committed case alias of the agents folder beside a valid legacy lead". 같은 S-2의 "member names that differ only by case"는 `validTeamName`(대문자 이름 거부)이 먼저 막아 M9에서도 빈칸 — 이중 방어 기록 |
| M10 | 조회 이름 별칭 확인 제거(문제 해결자 해결안 ① — M9의 접기 검사를 조회 경로 기준 NFKC+대소문자로 교체) | fail 3 | S-2 `pm.MD` 확장자 별칭, `Agents` 대소문자 별칭, `agentſ` 호환 별칭 |
| M11 | lead 체크아웃 CRLF 증가분 무시 | fail 1 | S-2 "lead that outgrows the size limit when checked out with CRLF" (양성 대조: 작은 lead + `eol=crlf`는 채우고 start 통과) |
| M12 | 체크아웃 `filter` 속성 무시 | fail 1 | S-2 "lead behind a checkout filter attribute" |

tester 6회차 뒤(수작업 변환 예측 제거 — Git이 커밋된 속성으로 체크아웃 바이트를 직접 만든다: `git --attr-source=<ref> cat-file --filters`; 접기는 NFC+대소문자로 좁힘), 대상 28건:

| # | 잘못된 구현 | 결과 | 실패한 시험 |
|---|---|---|---|
| M11b | 체크아웃 바이트 크기 상한 제거 | fail 3 | S-2 CRLF 초과, `core.autocrlf=yes` 초과, 작업본에서만 지운 CRLF 속성 |
| M12b | filter·ident·working-tree-encoding 확인 제거 | fail 1 | S-2 filter 속성 |
| M13 | `--attr-source` 제거(작업본 속성으로 렌더링) | fail 1 | S-2 "committed CRLF attributes removed only in the working tree for a large lead" |
| 양성 | — | pass | S-1 `core.autocrlf=true`+`eol=lf` 큰 LF lead, 전각 유사 폴더 옆 legacy lead, 작은 CRLF lead — 채우고 start 통과(과잉 빈칸 없음) |

tester 7회차 뒤(대상 31건): ident·working-tree-encoding 사전 거부 제거(`cat-file --filters`가 렌더링 — 과잉 빈칸 해소), 상대 `core.attributesFile`을 start가 만들 worktree 기준으로 해석.

| # | 잘못된 구현 | 결과 | 실패한 시험 |
|---|---|---|---|
| M14 | 상대 `core.attributesFile`을 main 기준으로 둠 | fail 2 | S-1 "main-only relative attributes file … does not blank a lead that fits"(과잉 빈칸), S-2 "main-only relative attributes file hides the CRLF growth"(잘못 채움) |
| 양성 | — | pass | S-1 `ident` 속성 lead(`$Id` 없음) 채우고 start 통과 |

## 허브 판단 뒤 최소 구현(현재 후보)

허브(main 판단): T-2/S-2 계약은 new가 읽는 **커밋 원본**의 없음·복수·손상·판독 실패 → 빈칸이다. 미래 worktree에서만 적용되는 Git 설정(줄끝 변환·필터·상대 `core.attributesFile`)의 예측은 계약 밖이며 기존 start 재검증이 맡는다. 외부 실행 도입 금지.
그래서 체크아웃 렌더링 확인(`--attr-source` + `cat-file --filters`, 상대 속성 파일 해석)을 **제거**했다 — 이전 후보의 두 위험(① `--attr-source` 미지원 Git에서 정상 lead까지 무음 빈칸 ② check-attr와 cat-file이 서로 다른 속성 파일을 보면 외부 filter 실행 가능)을 없앤다. M11b·M12b·M13·M14와 해당 S-2 음성 5건은 대상 코드가 사라져 폐기했다.
남은 확인: blob/tree 형식(M7·M8), 커밋 이름 별칭(M10 — Git 트리만 보는 순수 판독, 외부 실행·버전 의존 없음), 엄격 판독기. 경계 시험 "checkout-only growth is outside new; start's existing re-check refuses before any worker"가 계약 밖 사례에서 start가 worker 실행 전에 거부함을 고정한다. 대상 27건.

## tester 8회차 뒤 — new 역할 탐색의 지연 가져오기 차단(현재 후보)

허브(main 판단, owner 요청 문제 해결자 자문 `evidence/lazy-fetch-expert.md` 채택): new 역할 탐색의 모든 Git 객체 조회에 `--no-lazy-fetch`. 옵션 미지원이 확인된 경우(`git --no-lazy-fetch --version` 종료 129 + 옵션 이름)에만 객체 판독 전에 유효 설정을 `git config --get-regexp`로 조회해 부분 클론 표지(`extensions.partialclone`, `remote.*.promisor`, `remote.*.partialclonefilter`)가 있거나 설정 판독이 불명이면 빈칸, 확인된 일반 저장소는 기존 로컬 판독. 누락 객체 뒤 옵션 없이 재시도하지 않는다. start·공용 Git 경로 불변(`refText`의 옵션 인자는 기본 빈 배열).

시험 fixture(대상 35건 중 신규 8건, POSIX): 로컬 `file://` 원격의 실제 부분 클론, `remote.origin.uploadpack`을 기록 스크립트로 바꿔 **fetch 시작 자체**를 센다(접속 실패가 아닌 upload-pack 실행 기록).
- 실측(Git 2.55.0): 부분 클론 로컬 정상 → `pm` 기입·fetch 0 / lead blob 누락(sparse-checkout) → 종료 0·빈칸·fetch 0·여전히 누락 / agents tree 누락(풀어 둔 객체에서 tree 삭제) → 같음. 대조: 같은 저장소에서 옵션 없는 `git cat-file -e`·`git ls-tree`는 fetch 1건.
- 모사(실측 아님): PATH의 `git` 셈이 `GIT_NO_LAZY_FETCH`를 지워 "환경 차단을 무시하는 Git"(옵션은 지원) 또는 "옵션 미지원 구형 Git"(종료 129)을 흉내 낸다. 구형 바이너리 실측은 없다.

| # | 잘못된 구현 | 결과 | 실패한 시험 |
|---|---|---|---|
| M15 | 지원 경로에서 `--no-lazy-fetch` 제거 | fail 2 | S-2 env-ignored Git의 blob 누락·tree 누락(fetch 발생) |
| M16 | 구형 경로의 부분 클론 표지·설정 오류 무시 | fail 2 | S-2 구형 모사 부분 클론, 구형 모사 설정 판독 오류(역할 객체 조회 발생) |
| M17 | 지원 Git에서도 부분 클론이면 일괄 빈칸 | fail 1 | S-1 지원 Git 부분 클론 로컬 정상(과잉 빈칸) |
| M18 | 설정 판독 오류를 일반 저장소로 취급 | fail 1 | S-2 구형 모사 설정 판독 오류 |
| M19 | 구형 Git 일괄 빈칸 | fail 1 | S-1 구형 모사 일반 저장소(과잉 빈칸) |
| M20 | 객체 판독 실패 뒤 옵션 없이 재시도 | fail 1 | S-2 env-ignored Git blob 누락(fetch 발생) |

## 구현 후 reviewer R1 반영(대상 38건)

R1 blocking: F1 구형 분기 설정 조회만 `GIT_CONFIG`를 따름(객체 판독은 무시) → 설정 조회 환경에서 `GIT_CONFIG` 제거. F2 로컬 replace ref가 커밋 원본을 대신함 → new 경로 접두 옵션에 `--no-replace-objects`(start·공용 불변). F3 목록·본문이 HEAD를 각각 해석 → 시작 때 `HEAD^{commit}`을 한 번 확정해 모든 조회에 그 커밋 ID 사용. should_fix F4 → 실제 Git이 `--no-lazy-fetch`를 모르면 부분 클론 fixture 시험 건너뜀.

| # | 잘못된 구현 | 결과 | 실패한 시험 |
|---|---|---|---|
| M21 | 구형 설정 조회에 `GIT_CONFIG` 유지 | fail 1 | S-2 구형 모사 + `GIT_CONFIG` 빈 파일 + blob 누락 부분 클론(역할 객체 조회·fetch 발생) |
| M22 | 지원 경로에서 replace 객체 허용 | fail 1 | S-2 커밋된 maker를 lead로 바꾸는 로컬 replace 객체 |
| M23 | 조회마다 `HEAD` 재해석 | fail 1 | S-2 목록 조회 직후 HEAD 이동(셈이 `.pace/team/agents/` 목록 뒤 main을 B로 옮김) |

## 허브·owner 결정 적용(현재 후보, 대상 36건)

결정(`evidence/owner-decision-old-git.md`): ① `--no-replace-objects` 되돌림(main 판단) — new·start·checkout이 같은 Git 보기(replace 적용)를 쓴다, R1 F2는 계약 밖. ② owner A-1 — `--no-lazy-fetch` 미지원 Git은 객체를 읽지 않고 빈칸·new 종료 0. 구형 분기 설정 판독(`git config --get-regexp`, `GIT_CONFIG` 처리)과 전용 시험(설정 판독 오류, `GIT_CONFIG`, 구형 일반 저장소 기입)은 삭제했다. M16~M19·M21·M22는 대상 코드가 사라져 폐기.

| # | 잘못된 구현 | 결과 | 실패한 시험 |
|---|---|---|---|
| M15 | 지원 경로에서 `--no-lazy-fetch` 제거 | fail 2 | S-2 env-ignored Git blob·tree 누락(fetch 발생) |
| M20 | 객체 판독 실패 뒤 옵션 없이 재시도 | fail 1 | S-2 env-ignored Git blob 누락 |
| M23 | 조회마다 `HEAD` 재해석 | fail 1 | S-2 목록 직후 HEAD 이동 |
| M24 | 미지원 Git에서 옵션 없이 판독 | fail 2 | S-2 미지원 Git 모사 — 부분 클론·일반 저장소(역할 객체 조회 발생) |
| M25 | new만 replace 객체 무시 | fail 1 | 경계 "a local replacement object is Git's view for new, start and checkout alike" |

## tester 11회차 뒤 — 허브 결정(main 판단) 적용(대상 37건)

`refTeamFiles` 목록 버퍼 1MiB → 8MiB(같은 파일 `gitOut`과 같게). 채움 기대 시험 11건(S-1 전부·S-3·S-4 cursor·경계 2건)에 `fillsOnly`(PATH의 Git이 `--no-lazy-fetch`를 모르면 건너뜀 — owner A-1에 따른 시험 조건). 회귀 시험 1건 추가(비구성원 파일 4,000개, 목록 약 1.2MB).
- 구형 호스트 모사(PATH 셈이 옵션 거부): 대상 37건 중 통과 16·실패 0·건너뜀 21.

| # | 잘못된 구현 | 결과 | 실패한 시험 |
|---|---|---|---|
| M26 | 목록 버퍼를 1MiB로 되돌림 | fail 1 | S-1 "thousands of non-member files beside the team …" |

## 구현 후 reviewer R2 뒤 — 허브 결정(owner 사전 위임 P018) 적용(대상 38건)

`newProject`의 역할 탐색(`soleLeadRole`)을 `requireBase` 직후·`nextProjectNumber` 전으로 옮겨 결과만 보관(동작 불변) — 이 diff가 기존 번호 할당~쓰기 경합 구간을 늘리지 않는다. 기존 경합(R2 F5 덮어쓰기·F6 같은 ID)은 main에도 있는 기존 결함으로 프로젝트 issue `project-new-번호-할당과-쓰기-경합`에 발의. 회귀 시험: 탐색이 팀 목록을 읽는 순간 셈이 `project/P001` 브랜치를 만들어(경쟁 new 모사) 이 호출이 P002를 받는지 본다(POSIX).

| # | 잘못된 구현 | 결과 | 실패한 시험 |
|---|---|---|---|
| M27 | 역할 탐색을 번호 할당 뒤(쓰기 직전)로 되돌림 | fail 1 | S-1 "role discovery finishes before the project number is taken …" — 출력 `projects/P001_…`(경쟁 번호와 중복) |
