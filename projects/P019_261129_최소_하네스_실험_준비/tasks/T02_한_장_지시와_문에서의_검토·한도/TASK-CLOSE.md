# T02 한 장 지시와 문에서의 검토·한도 — 마감

- 태스크: [TASK.md](TASK.md) · 판정: 통과

## 목표 달성 판정

달성. 목표는 워크트리 PM이 목표에서 출발해 팀 에이전트에게 일을 주게 하는 것이다. `pace project start`는 역할 유무, Orca 안팎과 관계없이 한 장(목표·완료 정의·넘지 않을 선·방법·검토·한도·로그·허브에 올릴 것)을 준다. 역할 7개의 맡는 일은 목표와 "항상" 완료 상태로 바뀌었다. 바뀐 `start`가 낸 한 장만 받은 새 에이전트가 임시 저장소 프로젝트를 계약 검토 1회, tester, finish까지 끝냈다(`evidence/one-page-run.md`).

한계: BR02의 관측 두 가지는 후속 실험 프로젝트에서 허브가 보고한다. 하나는 예상과 실제 시간·비용의 비교, 다른 하나는 병합 전 검토·지적 이유·한도 결정이 기록에 남는지다. 이 태스크는 그 문장을 한 장과 허브 참조 문서에 두는 데까지다.

## 기준 대조

| # | 결과 | 증거 |
|---|---|---|
| T-1 | 통과 | `evidence/tester.md` T-1(역할 유무 수동 시작·Orca stub `--spec`), `test/project-role.test.ts` 네 경로 시험 |
| T-2 | 통과 | `evidence/tester.md` T-2(명단 7개 동일, sync --check 0). tester가 지적한 세 역할의 방법·선행 조건 문장은 결과 상태로 고쳤다(로그) |
| T-3 | 통과 | `evidence/one-page-run.md` — start 출력의 한 장 원문과 같은 실행의 커밋·사건·finish |
| T-4 | 통과 | `evidence/tester.md` T-4, coordinator.md 머리 문단 |
| T-5 | 통과 | 아래 단위 테스트 |

## 단위 테스트

- `node --test test/project-role.test.ts` — 68 통과 0 실패 (수정 반영 뒤)
- `PACE_SKIP_BROWSER_E2E=1 npm run check` — 1612건 중 1593 통과, 실패 1(`test/dashboard-init.test.ts` "상위 정션 아래 모호한 cwd…") — 단독 재실행 1 통과 0 실패, 기존 간헐 실패(프로젝트 메모리)로 보고 진행(허브 지시)

## E2E

- S-3 통과: `evidence/one-page-run.md`

## 리뷰

| 역할 | 회차 | 요청 시각 | 회수 시각 | 판정 |
|---|---|---|---|---|
| reviewer(사전, codex) | 1 | 2026-11-29T09:31:53Z | 2026-11-29T09:33:59Z | fail blocking 5 — F1(안전 문장) 포함 모두 반영 |
| tester(codex) | 1 | 2026-11-29T11:02:37Z | 2026-11-29T11:08:02Z | fail — T-2 세 역할에 방법 문장, 반영 |
| reviewer(사후, codex) | 1 | 2026-11-29T11:02:37Z | 2026-11-29T11:07:19Z | fail blocking 4 should_fix 2 — 보안·데이터 손실 없음, 모두 문구로 반영(로그) |

반영 뒤 재검토는 하지 않았다(허브 지시: 검토 1회, 보안·데이터 손실 외는 PM 판단). 교본: 해당 없음.

## 남긴 것

- 한 장 실행에서 드러난 것(`evidence/one-page-run.md`):
  - 커밋 훅은 PATH의 설치본 `pace`를 부른다. 설치 뒤 맞춰진다.
  - TASK 템플릿의 `- 사전 검토: v1` 표지는 verify 기록을 기대하므로 "기록 없음" 알림이 남는다. 템플릿을 고칠지는 다음 백로그 몫이다.
  - 하위 에이전트 토큰은 `stats`에서 "기록 없음"이라 한도를 잴 수 없었다. T03이 일부를 다룬다.
- 기획자·화면 설계자 역할은 요구 ID(BP·SD)를 지키느라 맡는 일이 길다. 줄이려면 요구 ID를 역할 원본에 둘지부터 정해야 한다(허브 판단).
- T03이 알 것: 이 프로젝트 호출 로그에는 native 구현자 행이 여러 개 있다. 태스크가 동시에 둘 진행이면 task가 null이고, 비동기 호출은 status unknown에 시간·토큰이 비어 있다. 한 장 실행의 하위 에이전트가 부른 pace-reviewer·pace-tester native 행 둘(11:04·11:06)은 cwd 때문에 P019로 잘못 들어갔다.
