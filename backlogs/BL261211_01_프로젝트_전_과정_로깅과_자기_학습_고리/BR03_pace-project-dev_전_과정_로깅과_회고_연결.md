# BR03 pace-project-dev 전 과정 로깅과 회고 연결

- 상태: 대기
- 백로그: [BL261211_01_프로젝트_전_과정_로깅과_자기_학습_고리](BACKLOG.md)

<!-- 개발 업무의 예시. 형식·추적 정본: pace-project-dev의 references/workflow.md. -->

## 목적

`pace-project-dev` 스킬과 팀 역할 정의에 **"실패·전환·판단·회고 기록 → 병합 뒤 `stats` 기반 자기 학습 반영"** 흐름을 연결해, 매 프로젝트가 끝날 때마다 팀·스킬·테스트가 실제로 개선되게 한다.

## 범위

- **`skills/pace-project-dev/references/` 갱신** (`workflow.md`, `verification.md`, `finish.md`, `coordinator.md`):
  - 개발·검증 중 **실패 후 수정·재실행**한 의미 있는 테스트/E2E 사건은 `pace project log P### [T##] --type check`로 남기도록 안내(단순 통과 반복은 강제하지 않음).
  - 반복 실패 4가지 탈출구 선택 시 `--type decision`으로 선택한 번호와 이유를 남기도록 명시.
  - 마감 뒤 학습 체크에서 `pace project stats P###`의 검사·실패·회고 요약을 읽고, ① 역할 메모리 승격 ② 역할 정의/스킬 수정 ③ 테스트·브레인 보완으로 연결하는 절차를 정리.
- **팀 에이전트 정의 정렬** (`.pace/team/agents/` + `pace team sync`):
  - `pace-project-lead`·`pace-tester`·`pace-reviewer`·`pace-implementer` 정의가 중복 지시 없이 위 로깅·회고 연결과 일치하도록 점검 후 `pace team sync` 실행.
- **관련 테스트 갱신**: `test/project-dev-skill.test.ts` 및 팀 동기화 테스트 통과 확인.

## 완료 기준

- `skills/pace-project-dev/references/`의 4개 핵심 문서(`workflow`, `verification`, `finish`, `coordinator`)에 단계별 기록 시점과 `stats` 기반 사후 학습 절차가 모순 없이 연결된다.
- `.pace/team/agents/` 수정 시 `pace team sync --check`가 일치한다.
- `npm run check`와 `node scripts/secret-scan.ts`가 통과한다.
