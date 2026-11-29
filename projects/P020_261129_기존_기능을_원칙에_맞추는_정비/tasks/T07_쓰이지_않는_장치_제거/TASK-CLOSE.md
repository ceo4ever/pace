# T07 쓰이지 않는 장치 제거 마감

- 태스크: [T07](TASK.md) · 판정: 통과

## 기준 대조

| 기준 | 결과 | 근거 |
|---|---|---|
| T-1 | 통과 | 제거 명령 7개 종료 2, 원문 및 보안 검사 [재검증](evidence/final-review.md) |
| T-2 | 통과 | 시작→보안·마감→승인 SHA 병합의 실제 격리 실행 [재검증](evidence/final-review.md) |
| T-3 | 통과 | [P018·P019 이전 수치와 지문 대조](evidence/final-review.md) |
| T-4 | 통과 | [운영 상태, 호환 부분, 제거량](evidence/removal-verification.md) |

## 단위 테스트

독립 실행에서 기존 보호 32건, 복원 조건 7건, 사전 검토 4건, 스킬 문서 12건을 통과했다. 비밀 검사와 실제 CLI의 기존 지문 판독도 통과했다.

## E2E

팀을 사용하는 임시 Git 저장소에서 처음부터 실제 CLI로 마감하고 주어진 SHA로만 병합했다. 승인 누락·잘못된 SHA·기존 자료 보호 guard의 거부를 확인했다.

## 리뷰

[계약 사전 검토](evidence/pre-review.json)와 [별도 제공자 제한 재검토](evidence/final-review.md). 마지막 결과는 blocking 0, 보완 권고 0이었다.

## 남긴 것

병합 뒤 보존 worktree가 남을 때 오래된 지표가 보이는 기존 관측을 T05에 넘겼다. P020 자체의 가동·마감·병합 관측은 설치 뒤 허브가 보완한다.
