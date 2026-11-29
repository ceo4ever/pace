# 전체 검사에서 간헐 실패하는 시험 — 프로젝트 메모리에서 옮김 (2026-11-29)

프로젝트 메모리의 이슈·아이디어 11건을 원문 그대로 옮겼다. 이 백로그(검사 동시 실행 안정화)의 재료다. 새로 관측한 간헐 실패는 여기에 더한다.

## playbook-guard 임시 폴더 시험 병렬 경합

- 요약: playbook-guard 저장 경계 시험이 공용 tmpdir의 pace-playbook-* 증가로 판정해 병렬 실행 때 다른 시험 파일의 임시 폴더를 잡고 실패 — 시험 전용 임시 루트로 격리

test/playbook/playbook-guard.test.mjs:42-50. 2026-11-18 전체 검사에서 실패(임시 폴더가 남았다), 단독 실행은 P003 전·후 모두 통과. BL261118_01 병렬화(BR03) 때도 걸릴 경합.

## changed check timeout 시험 부하 민감

- 요약: test/changed-test.test.ts 'changed check timeout and parent OS termination …'이 전체 검사 부하에서 실패 — 단독은 통과, 시간 여유나 부하 독립 판정으로 고친다

P006 T01·T02 전체 검사에서 매번 이 시험 하나가 'check started' 단언으로 실패(6.4~7.0초). 단독 node --test test/changed-test.test.ts는 26/26 통과. 근거: projects/P006_…/tasks/T02_…/evidence/check-full.txt·check-changed-alone.txt

## Gateway 인증 시간 초과 시험 부하 민감

- 요약: test/daemon-process.test.ts Gateway 인증 시간 초과·미인증 연결 상한 시험이 전체 검사 부하에서 간헐 실패 — 단독은 통과, 시간 여유나 부하 독립 판정으로 고친다

2026-11-23 macOS P007 전체 검사 1019개 중 이것만 실패(391ms), 단독 3회 통과. P007은 daemon 코드 무변경. changed-check-timeout 이슈와 같은 유형

## Orca 메뉴 경로 복구 전체 검사 불안정

- 요약: 전체 검사에서 메뉴 경로 승인 뒤 screen-mismatch가 반복되면 단독 실행과 비교하고 실패 원문을 보존한다

P008 T01 evidence/check-attempt1.txt와 check-complete-failed.txt: test/playbook/healer-e2e.test.mjs:184 menu가 needs-approval로 남음. test/playbook/healer-e2e.test.mjs 및 healer.mjs·heal-web.mjs는 main과 diff 없음. 한 차례 전체 통과도 있어 항상 실패로 단정하지 않으며 별도 단독 실행 결과와 비교한다.

## daemon 준비 시험의 인스턴스 포트 충돌

- 요약: T06 전체 S-16 임시 인스턴스 포트 점유 exit2 원문 보존; 단독과 후속 전체를 구분

test/daemon-process.test.ts:42의 기존 S-16이 전체 검사 중 준비 전 종료했다. stderr는 인스턴스 포트 이미 점유만 기록했고 다른 소유 프로세스·충돌 인과는 미확인이다. 제품/시험을 우회 수정하지 않는다. 근거: T06 evidence/whole-post-r8-39-fail-daemon-port.txt.

## dashboard-init-형제-스냅숏-간헐-실패

- 요약: dashboard-init의 형제 저장소 불변 스냅숏이 전체 검사에서 간헐 실패하면 원문·단독·무변경 재실행을 대조해 원인을 찾는다

test/dashboard-init.test.ts:129 '상위 정션 아래 형제 저장소 불변' treeSnapshot 엄격 비교가 전체 검사 부하에서 간헐 실패, 이름 한정 단독은 통과. 관측 3회(2026-11-24): P005 worktree(비교 문자열 31자 차이, .git/hooks 뒤 — .git/index 등 git 갱신 파일 추정), P009 T02/T03 마감 증거, P009 T09 evidence/check-first.txt·dashboard-*.jsonl(파일 단독도 1회 실패). 생산 코드 무변경·원인 미확정. 재현 시 바뀐 파일·Git 메타데이터를 잘리지 않는 차이로 수집. BL261124_01 BR01 대상

## 부모 종료 자식 회수 시험의 간헐 실패

- 요약: 전체 검사에서 agent-p 강제 종료 회수 시험이 간헐 실패하면 단독 재현과 최초 원문을 함께 보존하고 원인을 확인한다

P009 T06 whole-r3의 test/agent-p.test.ts:177이 6초 대기 뒤 자식 회수 단언에 실패했다. 동일 코드의 이름 한정 진단은 약0.5초에 통과했고 src/agent/process.ts와 해당 시험은 이 태스크에서 수정하지 않았다. 병렬 부하 등 원인은 미확인으로 두며 단독 통과를 원인 해소로 확대하지 않는다.

## 손자 생존 잠금 시험의 간헐 미확인

- 요약: 전체 검사에서 손자 생존 잠금의 재획득 code가 미확인2로 나오면 최초 원문과 단독 관측을 함께 대조한다

P009 T06 whole-r4에서 test/team-lock.test.ts:313의 acquire 기대1에 실제2가 한 번 나왔다. 활성 잠금·손자 생존 단언은 앞서 통과했으며 재획득은 보류되어 안전 해제로 바뀐 것은 아니다. 이름 한정 같은 코드 진단은 약0.9초 통과했다. 잠금/프로세스 관측 구현과 해당 시험은 T06에서 변경하지 않았고 병렬 부하·프로세스 조회 등 원인은 미확인이다.

## Canvas 미리보기 소유 Chrome 관찰 간헐 실패

- 요약: intent-preview 실제 렌더 시험이 Windows에서 간헐 'owned Chrome not observed' — 감시자 관찰 방식을 보강한다

test/intent-preview.test.ts:463, main 단독 재현 4회 중 2회 실패(2026-11-20). 실패 때도 렌더 성공(childClose=0, png 생성, 프로필 정리) — 회수 결함 아닌 관찰 누락. Chrome 157(11-11 갱신)은 P004 연속 통과(11-19) 이전부터라 원인 아님. [추정] 감시 루프가 프로세스마다 Get-CimInstance를 재귀 호출해 한 바퀴가 길어 GO 뒤 약 2초 사는 Chrome을 놓침. 안: Win32_Process 한 번 조회로 트리 구성, 또는 Chrome 기동 뒤 대기 지점. P006 T01 전체 검사에서 기존 실패로 분리(owner 결정). 관련 canvas-추출-도구-chrome-프로필-잔여

## ACP 테스트 간헐 실패

- 요약: test/agent-acp.test.ts:52 agent_failed 간헐 실패를 재현해 원인을 찾는다

Windows 전체 검사 7회 중 1회 agent_failed로 실패하고 나머지는 통과했다. finish 게이트에서 재발하면 30분 재실행이 든다.

## 테스트 임시 정리 신호와 취소 보완

- 요약: 테스트 임시 정리의 신호 종료와 정상 취소 오탐 개선을 검토한다

종료 훅 미실행 신호는 미보증이며 자식 error는 보수적으로 보존·실패한다. 기존 안전 경계와 실제 필요를 확인한 뒤 개선한다.
