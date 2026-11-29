# T02 S-3 — 한 장만 받은 에이전트의 실제 수행

- 일시: 2026-11-29 (UTC 11시대), macOS arm64, Node 24
- 환경: 임시 `PACE_HOME`과 임시 저장소 `greet`(검사 `node --test`, 기계 검사 `node --check src/greet.js`, 보안 검사 `true`). `pace`는 이 worktree 소스(`./bin/pace.ts`)를 가리키는 래퍼.
- 준비(PM): 백로그 BL261129_01(목표·정의 1·넘지 않을 선·BR01) → `pace project new "한국어 인사" --from BL261129_01` → 목적·P-1·T01 행 → `pace project start P001 --no-launch`.
- 한 장의 출처: 위 start 출력의 "직접 열기" 명령 마지막 인자(아래 원문, 9줄). 이 원문 그대로를 새 맥락의 Claude 하위 에이전트(general-purpose) 프롬프트로 주었다. 덧붙인 것은 한 장 밖이라고 표시한 환경 안내 두 줄뿐이다(pace 래퍼 경로, Orca 밖이라 ask·worker_done 대신 마지막 응답, 팀 원본이 없어 하위 에이전트로 대신).

## 결과(같은 실행)

- `pace project finish P001` 종료 0, PROJECT 상태 `병합 대기`. 병합·푸시·설치 없음.
- 커밋(`project/P001`): `39a09ba feat(P001/T01): greet에 한국어 인사 추가` · `26dcf90 docs(P001): 마감 기록` · `4ee1148 chore(P001): 마감`.
- 사건 로그(`projects/P001_…/log.jsonl`): decision(agent) 9 · review(agent) 2 · note(agent) 3 · gate(cli) 5 · task_done 1 · finish 1. 계약 검토 1회(새 맥락, pass, should_fix 2 반영), tester 독립 실행(pass, 돌연변이 11개 중 8개 검출 → 시험 보강), 구현 후 reviewer 생략(이유 기록).
- 에이전트의 말(note) 3건: 구현·테스터·계약 검토자 각각 한 일·막힌 곳·다음에 바꿀 것.
- 실행 뒤 자체 판단 대조: "변경 없음".

## 실행에서 드러난 것(실험 재료)

1. 커밋 훅은 PATH의 `pace`(여기서는 설치본)를 부른다 — 설치본은 사전 검토 기록 부재로 커밋을 막았고, 래퍼를 앞에 두자 알림만 냈다. 설치(병합 뒤 main)로 맞춰지는 차이다.
2. TASK 템플릿의 `- 사전 검토: v1` 표지는 `pace agent verify` 기록을 기대하지만 한 장은 "계약 검토 1회"만 말한다 — 기록이 없다는 알림이 check·done·finish에 남았다(막지 않음).
3. 하위 에이전트 실행은 `pace project stats`의 토큰이 "기록 없음"이었다(세션 기록을 cwd로 찾는데 하위 에이전트는 부모 세션 안에서 돈다) — 한도를 잴 수 없었다.
4. PM 준비에서 T01 행을 손으로 더해 표에 두 번 생겼고 에이전트가 하나로 합쳤다(준비 실수).

## 한 장 원문

```text
P001 한국어 인사 프로젝트를 이어서 수행한다 — 이 세션은 워크트리 PM이다. 이 한 장이 pace-project-dev 스킬의 절차보다 먼저고, 스킬은 명령 이름과 파일 위치를 찾을 때 쓴다.
[목표] projects/P001_261129_한국어_인사/PROJECT.md의 목적과, 그 머리 `- 출처:`가 가리키는 백로그의 목표·정의를 이룬다. 작업 위치(worktree): /private/tmp/claude-501/-Volumes-Data-AiStudio-workspace-pace-wt-P019/38bfe709-bc7d-4eb4-81ab-0fe265838b22/scratchpad/onepage/app.wt/P001 (브랜치 project/P001).
[완료 정의] 출처 백로그의 정의("항상 ~이다")가 실제 사용 경로에서 관측된다. 태스크 계약(TASK.md)은 브리프와 정의를 다시 쓰지 않고 링크한다. pace project finish P001가 통과한 뒤 worker_done을 보낸다.
[넘지 않을 선] 검사 코드·테스트를 지우지 않고 비밀 검사·보안 검사를 약하게 하지 않는다. 새 양식·검사·명령·프로젝트별 스위치를 만들지 않고 로그와 팀 역할을 줄이지 않는다. 되돌리기 어렵거나 밖으로 나가는 행동(푸시·배포·삭제·외부 전송)은 하지 않는다. 병합·설치도 하지 않는다 — 병합은 main에서 사람이 승인한 뒤다. 저장소 규칙은 AGENTS.md를 따른다.
[방법] 순서와 방법은 PM이 정한다. 일은 팀 에이전트(구현자·테스터·검토자·문제 해결 담당 등)에게 목표·완료 정의·넘지 않을 선만 주어 맡긴다. 파일이 겹치지 않는 독립 작업은 병렬로 돌려도 되고, 태스크 커밋에는 그 태스크의 파일만 담는다.
[검토] 태스크마다 구현 전에 계약 검토를 한 번 받는다. 보안·데이터 손실 지적은 항상 처리한다. 다른 지적은 PM이 고칠지 정하고 이유를 pace project log P001 [T##]로 남긴다 — 지적 0건은 목표가 아니다. 병합 전에는 허브가 다른 제공자의 AI로 전체 변경을 한 번 독립 검토하고 지적별로 한 일을 기록한다.
[한도] 태스크마다 작업자 출력 토큰 한도(허브가 정한 한도 — pace project stats P001의 태스크별 값으로 잰다)가 있다. 닿으면 멈추고 추천을 붙여 허브에 보고한다: 한계를 적고 끝낸다, 범위를 줄인다, 문제 해결 담당을 부른다 중 하나.
[로그] 결정과 이유는 pace project log P001 [T##] --type decision으로 남긴다. 질문 직전에 pace project log P001 [T##] --type question --by agent --to coordinator --msg "질문 요약"을, 답을 받은 직후 같은 범위에 --type answer --by agent --msg "답 요약"을 기록한다. 기술 장애를 escalation으로 올릴 때도 직전에 --type escalation --by agent --to coordinator --msg "장애 요약"을, 답을 받으면 answer를 기록한다. [T##]는 태스크면 실제 번호로 바꾸고 프로젝트 범위면 생략한다. 원문·비밀은 남기지 않는다. 일 하나가 끝날 때마다 맡은 에이전트가 형식 없이 몇 줄(한 일·막힌 곳·다음에 바꿀 것)을 --type note --by agent로 남긴다.
[허브에 올릴 것] 목적을 바꾸거나 버리는 일, 보안·데이터 손실 위험, 새 비용·권한, 사람만 할 수 있는 일. 그 밖은 PM이 정하고 기록한다. 결정 주체는 skills/pace-project-dev/references/decision-rights.md(저장소에 없으면 설치된 pace-project-dev 스킬의 같은 참조 문서)의 A로 판정하고, owner 결정은 A 항목에 해당할 때만 코디네이터를 통해 요청한다. 장애로 막히면 B에 따라 코디네이터에게 증거와 재현 조건을 보내 함께 해결하고, 회신의 결정과 근거를 적용해 재검증한 뒤 태스크를 이어간다. 묻는 법은 주입된 지시의 ask 명령이고, 코디네이터가 대신 답한 결정은 PROJECT.md 결정 메모에 "(main 판단)"으로 남긴다.
```
