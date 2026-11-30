# P023 비밀 검사 diff와 검토 기록 오탐 수정 — 마감

- 프로젝트 [PROJECT.md](PROJECT.md) · 2026-11-30

## 기준 대조

| # | 결과 | 증거 |
|---|---|---|
| P-1 | 통과 | `test/project-harness.test.ts`의 diff·patch 회귀 시험과 `test/secret-scan.test.ts`의 실제 보안 스크립트 호출에서 코드 헝크의 대입이 통과했다. |
| P-2 | 통과 | `review.snapshot`의 diff와 `result.text`에 인용된 diff가 같은 판정을 받았다. `review-records`와 H 고정본을 각각 검사했다. |
| P-3 | 통과 | 문자열 리터럴, 압축 값, 토큰 패턴, 비코드 헝크, 헝크 밖의 줄, 다른 JSON 필드, 잘못된 JSON과 중복 키의 앞쪽 값이 차단됐다. |
| P-4 | 통과 | 커밋 훅, 검토 호출, 검토 신호의 입력을 아래에서 대조했다. |
| P-5 | 마감 검사 | main을 포함한 후보의 마감 사건과 검사 영수증에서 결과를 확인한다. 변경 전 시스템 Node 26.13.0의 Windows 감시자 2건은 BL261130_03과 동일하게 실패했다. 임시 Node 24.0.2와 검증 프로세스에 한정한 PowerShell 실행 정책으로 감시자 시험 6건이 통과했다. 마감에는 기존 실패 2건의 통과를 다시 확인한 임시 Node 24.12.0을 사용한다. |
| P-6 | 통과 | fin-link P052의 `postreview-r3.diff`와 `evidence/review-records/R1.json`을 읽기 전용으로 검사했다. 두 파일 모두 기존 엄격 판정에서는 검출됐고 새 파일 판정과 `findSecrets`에서 통과했다. |

### 진입점 대조

- [commit-msg](../../src/project/harness.ts#L780)는 태스크 태그로 `project check`를 부른다. 해당 경로는 태스크 형식과 경로·증거 참조를 검사한다. 훅 설치와 호출 시험이 통과했다.
- [agent verify](../../src/agent/verify-cli.ts#L281)는 검토 대상의 원문을 읽어 사후 검토 형식을 검사하고, 원문을 검토자와 `review.snapshot`에 전달한다. [verify 입력 안전 검사 문구](../../src/cli.ts#L1108)는 `team verify`에서 오류 문자열을 가리는 경로다. 검토 호출 시험이 통과했다.
- [review-signals](../../src/agent/review-signals.ts#L32)는 지적의 파일 경로를 엄격하게 검사한다. 헝크의 변경 줄은 반복 지적 확인에 사용한다. 검토 신호 시험 4건이 통과했다.

## 보안

finish 증거 검사와 저장소 보안 스크립트는 같은 파일별 판정을 쓴다. P009 보관본 세 건은 캡틴이 승인한 경로와 LF 기준 SHA-256이 모두 일치할 때만 저장소 보안 스크립트에서 제외한다. 같은 내용의 다른 경로와 내용이 달라진 기존 경로에서 차단을 확인했다. P009 보관본과 fin-link 재현 파일은 원문 그대로 보존했다.

## 남은 일

- 매개변수 타입 표기 일부와 인덱스 접근을 코드 표현식으로 인정하지 않는 기존 한계를 허브 PM에게 별도 이슈로 인계한다.
- BL261130_03은 시스템 Node 26과 기본 PowerShell 실행 정책에서의 두 실패를 추적한다.
- 허브 PM이 병합 후보의 독립 검토와 병합을 진행한다.

## 지표

[지표 집계](METRICS.md)
