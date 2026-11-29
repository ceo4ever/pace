# T02 역할별 메모리 마감

- 태스크: [T02](TASK.md) · 판정: 통과

## 기준 대조

| 기준 | 결과 | 근거 |
|---|---|---|
| T-1 | 통과 | [실제 시작·직접·네이티브 호출](evidence/runtime-role-memory.md) 및 [보완본의 자동 갱신](evidence/final-verification.md) |
| T-2 | 통과 | [상한·경로·소유 파일·I/O 복원](evidence/final-verification.md) |
| T-3 | 통과 | [공통 문장 변경·동기화·원본 지문 대조](evidence/final-verification.md) |
| T-4 | 통과 | [초기 기억 13건·타입 검사·영향 시험 177건](evidence/final-verification.md). 통합 전체 검사는 프로젝트 마감에 연결 |

## 단위 테스트

별도 Codex 테스터가 고정 후보에서 타입 검사와 T02 영향 시험을 실행했다. 177건이 통과했다. 옛 후보에서 생성물 크기 실패를 재현했고, 보완 후보에서 기존 파일 보존과 실제 I/O 지점 다섯 곳의 복원을 관측했다.

## E2E

도구 자체와 수정된 PACE 소스의 임시 프로젝트 시작·직접 호출에서 역할 기억을 확인했다. Claude·Codex 자체 호출이 갱신한 시험 표식으로 응답했다. [보완본 실행](evidence/final-verification.md)

## 리뷰

[사전 독립 검토](evidence/pre-review.json), [초기 교차 지적](evidence/initial-post-review.md), [보완본 판정](evidence/final-verification.md). Claude가 고정 diff를 교차 검토했다. 보안·데이터 손실 지적은 없었고 자동 갱신과 비정상 종료 잠금 안내를 팀 문서에 맞췄다.

## 남긴 것

역할 메모리 명령은 기존 관리 생성물의 대상을 확인한 뒤 기억과 두 호스트 파일을 함께 반영한다. 강제 종료가 남긴 잠금은 보존하고 원본과 역할 파일을 대조해 복구한다. P020 전체 검사와 재설치 뒤 허브 실측은 프로젝트 마감에 연결한다.
