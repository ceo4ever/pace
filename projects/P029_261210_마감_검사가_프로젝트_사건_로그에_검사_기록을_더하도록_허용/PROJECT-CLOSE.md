# P029 마감 검사가 프로젝트 사건 로그에 검사 기록을 더하도록 허용 — 마감

- 프로젝트: [PROJECT.md](PROJECT.md) · 마감: 2026-12-10

## 기준 대조

| # | 결과 | 증거 |
|---|---|---|
| P-1 | 통과 | `test/finish-check-records.test.ts` — `검사`·`보안 검사`·`기계 검사`(main이 앞선 재마감)·`의존성 감사`(잠금 파일 변경) 단계에서 `--check-file`과 직접 덧붙인 check 행이 마감 커밋 log.jsonl에 담기고 병합 미리보기가 후보를 받는다. CRLF 덧붙임·autocrlf 체크아웃·main 직접 마감(로그 추적·미추적) 포함. 테스터 실기(임시 저장소·임시 PACE_HOME): 위 네 단계 각각, 그리고 실제 `merge --yes --commit <SHA> --by coordinator` 뒤 main에 check 행 |
| P-2 | 통과 | 같은 시험 파일 — 기존 줄 수정·잘라내기, 다른 프로젝트 로그, 로그 stage, assume-unchanged, 다른 추적·미추적 파일, 프로젝트 폴더의 새 파일, 검사 중 커밋(HEAD), 상속된 `GIT_LITERAL_PATHSPECS`가 모두 실패. 기존 거부 시험(`project-harness.test.ts` 100개, `team-metrics.test.ts` R25·R83 등)은 바꾸지 않고 통과 |
| P-3 | 통과 | `candidate_checked` gate 행, 다른 `p`, BOM, 64KiB 초과 줄, 끊긴 끝 줄, 비밀 후보 줄 → finish 실패. 검사가 실패한 경로에서도 더한 줄을 판정해 줄 번호·이유(원문 인용 없이)를 알리고 gate 실패 행을 덧붙이지 않는다(검토 반영). check 행은 종류가 달라 `checkedFinishTarget`·`completeGateEvent`·`previousFullFinish`·`mergeWorktreeReady`의 판정에 쓰이지 않는다(검토자 추적, 테스터가 판정 칸을 흉내 낸 check 행으로 확인) |
| P-4 | 통과 | 첫 실행은 줄을 더하고 실패, 로그 커밋 뒤 두 번째 실행이 통과하고 마감 커밋에 그 줄이 있다(시험). 재시도 절차와 거부된 줄의 정리는 [finish.md](../../skills/pace-project-dev/references/finish.md) |
| P-5 | 통과 | 테스터: 판정 칸을 흉내 낸 check 행(`t`, `finish`·`candidate_checked`·`blocking` 등 data, 순서 어긋난 ts)이 있어도 `pace project stats`·METRICS.md·projects/METRICS.md·대시보드·`check`·`done` 출력이 바이트 단위로 같다. 대시보드는 check 행을 거른다(`project-dashboard.ts`). 40·64자리 16진 지문·경로·명령·UUID가 든 실제 모양 줄과 이 저장소 시험 제목 1,356개 중 비밀 판정 0 |
| P-6 | 통과 | `pace project log P### [T##] --type check --check-file <JSON>`(기존 log 명령의 선택지 — 명령을 실행한 작업본의 log.jsonl에만 씀, 허브 결정)과 직접 덧붙임이 같은 판정을 거친다. 형식·상한(한 줄 64KiB, 로그 전체 32MiB)·쓰는 법은 [commands.md](../../skills/pace-project-dev/references/commands.md) |
| P-7 | 마감 검사 결과로 판정 | 프로젝트 메모리 규칙에 따라 WSL(Ubuntu) 격리 저장소의 정규 `pace project finish P029` — 결과는 마감 영수증과 gate 사건. 개발 중 Windows: 위 시험 파일 묶음 173개 중 실패 0(건너뜀 6), `npm run typecheck`·`node scripts/secret-scan.ts` 통과 |

검토: Claude `pace-tester` 1회 pass blocking 0 should_fix 3, Claude `pace-reviewer` 1회 pass blocking 0 should_fix 2(작성자와 같은 제공자 — 교차 검토 아님) 뒤 수정분 재검토 pass blocking 0 should_fix 1. 두 역할이 같은 부류(실패 경로에서 더한 줄 미판정 + 로그 커밋 안내)를 지적해 설계로 없앴고, 재검토에서 같은 부류가 두 번째로 돌아온 R1(로그 자체가 바뀐 거부도 "확인·커밋" 안내)은 모든 거부 문구를 "HEAD로 되돌리고 check 행만 남겨 커밋" 하나로 묶어 없앴다(사건 로그 결정).

병합 전 교차 검토(허브, Codex GPT-6, 대상 86e66569): fail blocking 3 · should_fix 3. 허브 판단으로 두 건을 고쳤다 — B1: 끊긴 끝 줄이 기존 줄 수정·금지된 줄의 판정보다 먼저 반환해 "끝 줄만 고쳐 커밋" 안내가 판정받지 않은 줄을 봉인할 수 있었다(실패 경로 안내 부류 세 번째) → 기존 바이트와 완결된 더한 줄을 먼저 판정하고, 안내를 "앞 N줄은 그대로, 뒤에는 통과한 check 줄만" 하나로 묶었으며 main 직접 마감은 HEAD로 되돌리지 않게 했다. S3: 비밀 이름 키 아래 배열 값(`"<비밀 낱말>":[…]`)이 줄 전체 판정을 빠져나갔다 → check 키 이름에 비밀 낱말이 들면 값 모양과 무관하게 거부. 나머지(B2 `--cwd`·Git 환경 상속, B3 같은 커밋의 다른 브랜치, S1 보안 검사·감사 경계 공유, S2 CLI의 32MiB 초과 쓰기, 자체 패턴 밖 자격증명)는 허브가 범위 밖·기존 공백·한계로 판단했다(사건 로그 `main 판단`). 새 시험 7개는 직전 후보 코드에서 모두 실패한다. 독립 재검토는 하지 않았다(교차 검토 1회, 허브 결정).

## 보안

- 허용 범위는 마감 중인 그 프로젝트의 log.jsonl 끝에 더한 check 행뿐이다. 지문 비교는 그 파일의 작업본 내용만 리터럴 pathspec으로 빼고, 인덱스 항목·플래그·모드·HEAD·다른 모든 경로는 그대로 비교한다. pathspec 환경 변수를 고정해 물려받은 값이 제외를 넓히지 못한다.
- 검사가 더한 줄은 선언된 보안 검사 뒤에 생기므로 PACE가 줄마다 직접 거른다: 문자열별 `hasSecret`, 직렬화한 줄 전체 `hasSecret`, 원문 줄 `fileHasSecret`(이 저장소 `scripts/secret-scan.ts`와 같은 판정). 마감 뒤 원문 보호 검사도 다시 돈다.
- 남은 위험(허브가 수용): 다른 스캐너를 보안 검사로 선언한 저장소에서는 check 행이 그 스캐너를 거치지 않는다 — PACE 자체 판정만 적용된다. [docs/SECURITY.md](../../docs/SECURITY.md)에 적었다.
- 마감 검사 결과: 마감 gate 사건 참조.

## 남은 일

- 허브 결정(main 판단): check 행이 저장소가 선언한 보안 스캐너를 거치지 않는 점은 수용 — 줄은 그 저장소 검사 도구가 쓰고, 줄마다 PACE 비밀 판정이 돌며, 커밋 뒤 다음 보안 검사가 읽는다. fin-link 알림은 허브.
- 한계로 기록(교차 검토 S2): `--check-file`은 로그를 32MiB 넘게 밀어낼 수 있다 — 다음 마감이 전용 메시지로 거부하고 되돌릴 수 있다.
- 허브가 프로젝트 메모리 issue로 남김(교차 검토 B3·S1, 기준 커밋부터의 공백): 검사 중 같은 커밋의 다른 브랜치로 바뀌는 경우, 보안 검사와 의존성 감사가 전후 경계를 공유하는 구조.
- fin-link 참고(범위 밖): `pace test`(`src/test-runner/signals.ts`)는 프로젝트 로그에 data 붙은 note 행을 더한다. 저장소 검사 선언이 `pace test …`이면 그 행 때문에 finish가 지금처럼 실패한다.
- 고치지 않은 것(판정 영향 없음): 직접 덧붙인 행의 `t`는 모양만 보고 태스크 표는 대조하지 않는다(CLI는 대조). `\r\r\n` 끝 줄은 받아들여 CR이 남는다. HEAD에 log.jsonl이 없는 워크트리에서 검사가 로그를 만들면 일반 "검토한 변경만 커밋" 실패다.
- 한계로 기록: 거부된 시도는 gate 실패 행을 남기지 않아 METRICS·stats의 게이트 실패 수에 들지 않는다(되돌린 로그에 남길 자리가 없다 — finish.md에 적음). 32MiB 상한 바로 아래 로그는 검사 뒤 통과하고 finish 자신의 행으로 상한을 넘으면 일반 오류로 실패한다(매우 드묾).
- 기존부터 있던 것(이번 변경과 무관, base와 같음): 로그를 assume-unchanged·skip-worktree로 숨긴 채 마감하면 실패한다. 검사가 `.git/info/exclude`를 고쳐 무시 파일을 만드는 것은 잡지 않는다(계약 범위 밖).
- Windows `team-metrics.test.ts` R78 3건은 base `b63f08dc`에서도 같은 CRLF 원인으로 실패한다(기존 Windows 선행 실패).
- 설치본 반영(`scripts/install.*`)과 fin-link 허브 알림은 병합 뒤 허브 몫.

## 회고

- 예상과 달랐던 것: 성공 경로만 열면 되는 줄 알았지만, 실패 경로가 더한 줄을 판정하지 않으면 "로그를 커밋하고 다시" 안내가 거짓 행을 이력에 봉인하는 길이 된다 — 검토 두 역할이 따로 같은 곳을 짚었다.
- 예상과 달랐던 것 2: `GIT_LITERAL_PATHSPECS=1`을 물려받으면 `:(exclude)` 마법이 이름으로 읽혀 모든 변경이 숨는다. 제외를 넣는 순간 환경 고정이 필요했다.
- 다음에 바꿀 것: 허용(예외)을 여는 변경은 성공 경로와 함께 "실패 뒤 재시도 안내가 무엇을 봉인하는가"를 계약 검토 질문으로 둔다.

## 정본 반영

| 정본 | 반영 |
|---|---|
| [skills/pace-project-dev/references/finish.md](../../skills/pace-project-dev/references/finish.md) | 반영 — 검사 기록 예외, 재시도와 거부된 줄 정리 |
| [skills/pace-project-dev/references/commands.md](../../skills/pace-project-dev/references/commands.md) | 반영 — check 행 형식·상한·쓰는 법·쓰는 위치·비밀 판정 범위 |
| [docs/WORK-PROCESS.md](../../docs/WORK-PROCESS.md) | 반영 — 사건 로그 형식 |
| [docs/SECURITY.md](../../docs/SECURITY.md) | 반영 — check 행의 비밀 판정과 남은 위험 |
| docs/TESTING.md | 해당 없음 — 이 규칙을 적은 문장이 없다 |
| 브레인 | 반영 — [작업 하네스 흐름](../../.pace/brain/pages/flow/작업-하네스-흐름.md) 마감 경로의 예외. 다른 페이지의 stale-source 경고는 근거 파일 날짜 갱신 때문이며, 이번 변경이 바꾼 주장은 없다(grep 확인) |

## 지표

[지표 집계](METRICS.md) · [사건 로그](log.jsonl)
