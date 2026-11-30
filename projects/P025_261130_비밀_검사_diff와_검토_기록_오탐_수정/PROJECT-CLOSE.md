# P025 비밀 검사 diff와 검토 기록 오탐 수정 — 마감

- 프로젝트 [PROJECT.md](PROJECT.md) · 2026-11-30

## 기준 대조

| # | 결과 | 증거 |
|---|---|---|
| P-1 | 통과 | `test/project-harness.test.ts`의 diff·patch 회귀 시험과 `test/secret-scan.test.ts`의 실제 보안 스크립트 호출에서 코드 헝크의 대입이 통과했다. |
| P-2 | 통과 · H 형식 미검증 | `review.snapshot`의 diff와 `result.text`에 인용된 diff가 같은 판정을 받았다. `review-records` 형식을 검증했다. `H-*.json` 이름의 시험 입력은 실제 H 고정본 형식과 달랐고, 고정본 생성 경로는 P020에서 제거됐다. |
| P-3 | 통과 | 문자열 리터럴, 압축 값, 토큰 패턴, 비코드 헝크, 헝크 밖의 줄, 다른 JSON 필드, 잘못된 JSON과 중복 키의 앞쪽 값이 차단됐다. |
| P-4 | 통과 | 커밋 훅, 검토 호출, 검토 신호의 입력을 아래에서 대조했다. |
| P-5 | Windows 기준 대조 완료 · 전체 검사 결과는 마감 영수증 | Windows에서 Node 24.12.0, `PACE_SKIP_BROWSER_E2E=1`, 프로세스별 PowerShell `Bypass`, 임시 `PACE_HOME`으로 main `6c60dcd`와 후보 `6be29e4`를 비교했다. 최초 전체 검사 실패는 191건과 215건이었다. 후보에서만 관측된 Git 자식 프로세스 기동 오류(`0xC0000142`)를 단독 재실행으로 분리한 뒤, 기존 Windows 캡처의 공통 실패 190건과 P025 고유 실패 0건을 확인했다. 로컬 근거는 `pace-p023-cmp`의 `m.log`, `p.log`, `standalone-*.log`다. 정규 마감은 main이 포함된 후보를 WSL Ubuntu의 격리 저장소에서 실행하며, 보안 검사와 전체 검사 결과는 `pace project finish P025`의 출력과 `TEAM-FINISH.json`에 기록한다. |
| P-6 | 통과 | fin-link P052의 `postreview-r3.diff`와 `evidence/review-records/R1.json`을 읽기 전용으로 검사했다. 두 파일 모두 기존 엄격 판정에서는 검출됐고 새 파일 판정과 `findSecrets`에서 통과했다. |

### 진입점 대조

- [commit-msg](../../src/project/harness.ts#L780)는 태스크 태그로 `project check`를 부른다. 해당 경로는 태스크 형식과 경로·증거 참조를 검사한다. 훅 설치와 호출 시험이 통과했다.
- [agent verify](../../src/agent/verify-cli.ts#L281)는 검토 대상의 원문을 읽어 사후 검토 형식을 검사하고, 원문을 검토자와 `review.snapshot`에 전달한다. [verify 입력 안전 검사 문구](../../src/cli.ts#L1108)는 `team verify`에서 오류 문자열을 가리는 경로다. 검토 호출 시험이 통과했다.
- [review-signals](../../src/agent/review-signals.ts#L32)는 지적의 파일 경로를 엄격하게 검사한다. 헝크의 변경 줄은 반복 지적 확인에 사용한다. 검토 신호 시험 4건이 통과했다.

## 보안

finish 증거 검사와 저장소 보안 스크립트는 같은 파일별 판정을 쓴다. P009 보관본 세 건은 캡틴이 승인한 경로와 LF 기준 SHA-256이 모두 일치할 때만 저장소 보안 스크립트에서 제외한다. 같은 내용의 다른 경로와 내용이 달라진 기존 경로에서 차단을 확인했다. P009 보관본과 fin-link 재현 파일은 원문 그대로 보존했다.

검토 기록의 JSON 문자열을 디코딩해 검사하면서 fin-link P032 T04의 R2·R3에 있는 따옴표 리터럴이 새로 차단됐다.

## 사후 교차 검토

Claude `pace-reviewer`가 Codex 후보 `6be29e4`를 검토했다. 판정은 통과였고 blocking 0건, should-fix 3건을 기록했다. N1은 P-2에 실제 H 형식의 검증 범위를 명시했고, N2는 JSON 문자열 디코딩의 차단 범위를 보안 절과 정본에 추가했다. N3의 일부 diff 형태에 남은 오탐은 사건 로그에 기록했다.

## 남은 일

- 매개변수 타입 표기 일부와 인덱스 접근을 코드 표현식으로 인정하지 않는 기존 한계를 허브 PM에게 별도 이슈로 인계한다.
- 실제 H 고정본 형식의 검증 공백(N1)을 허브 PM에게 후속 이슈로 인계한다.
- BL261130_03은 시스템 Node 26과 기본 PowerShell 실행 정책에서의 두 실패를 추적한다.

## 정본 반영

| 정본 | 반영 |
|---|---|
| [검사 문서](../../docs/TESTING.md#보안-검사) | 검토 파일의 헝크 판정과 보관본 예외의 경계를 기록했다. |
| 브레인 | 해당 없음. 사용자 기준과 검사 동작은 검사 문서에 남기고, 관련 브레인 주장의 내용 변경은 없다. |

## 지표

사건 로그에 Windows 검사 실패, main 기준 대조, 사후 교차 검토와 WSL 마감 결정을 기록했다.

[지표 집계](METRICS.md)
