---
name: pace-test-harness-reset
description: Surgically strip out an overgrown, slow, token-burning custom test or E2E harness and rebuild a thin, standard-tool baseline (under 200 lines). Use when the user says the test/check/E2E harness is too complex, slow, repetitive, or wasting tokens and wants to tear down and rebuild it ("테스트 하네스 제거/초기화", "검사 스크립트 너무 복잡해", "하네스 다시 쌓자", "pace-test-harness-reset"). Do NOT use for ordinary unit/E2E test authoring, single test debugging, or minor CI tweaks.
---

# Test Harness Reset — 외과적 제거와 표준 도구 재구축

과비대해진 자체 제작 테스트·검사·E2E 하네스를 안전하게 도려내고, 표준 도구 위에 초경량 기준선을 다시 세우는 절차다.
이 스킬은 **유지·실행 비용이 본업을 압도할 때만** 사용한다.

## 원칙

- **앱 테스트와 메타-하네스를 분리한다.** 비즈니스 로직을 검증하는 앱 테스트 코드(`tests/`, `test/`, `*.test.*`)는 기본적으로 보존하고, 그 위에 얹힌 자체 제작 오케스트레이터·캐시·AST 분석기·커스텀 E2E/리포트 프레임워크만 제거한다.
- **아카이브 폴더 대신 Git 태그를 쓴다.** 삭제한 하네스를 `backup/` 폴더로 옮기면 에이전트가 계속 읽어 토큰을 낭비한다. 수술 직전 커밋에 태그(`archive/legacy-harness-YYYYMMDD`)만 남기고 워킹 트리에서는 완전히 삭제한다.
- **한 번에 완벽한 새 하네스를 설계하지 않는다.** 먼저 비우고 → 맨몸 표준 도구의 실제 속도를 측정한 뒤 → 필요한 최소 기능만 표준 도구로 얹는다.
- **수술 자체를 무거운 기존 파이프라인에 태우지 않는다.** 기존 하네스의 리뷰·게이트·워크트리 절차를 그대로 거치면 괴물을 없애려다 괴물에 토큰을 다시 태운다. 사용자 확인을 받아 전용 수술 브랜치에서 직접 완주한다.

## 5단계 절차

### 1단계. 진단 (Audit) — 숫자로 먼저 확인
아무것도 지우기 전에 읽기 전용으로 아래 4가지를 실측해 표로 보고한다.
1. **자체 하네스 규모**: 검사 스크립트(`scripts/check*` 등) + 하네스 자체 테스트 + 커스텀 E2E 래퍼 + 구형 `.pace/test-map.json`의 줄 수
2. **실제 앱·도구 테스트 규모**: 백엔드/프론트/도구별 테스트 파일 수와 줄 수
3. **결합 지점**: `AGENTS.md`, `docs/`, 팀 에이전트 정의(`.pace/team/`), 스킬, CI/워크플로 진입점(`check.sh` 등)의 참조 수
4. **무관한 운영 도구 식별**: 외부 시스템 연동·수집 도구(브라우저 자동화 등)나 제품 본체 코드처럼 테스트 하네스가 아닌 자산을 사전에 표시해 실수로 건드리지 않게 분리한다.

### 2단계. 경계 합의 (Triage) — 도려낼 것 vs 살릴 것
사용자에게 아래 2가지를 확인받는다.
- **삭제 범위**: ① 하네스 틀만 제거하고 앱 테스트는 보존(권고) ② 앱 테스트까지 백지화 ③ 검사 스크립트와 E2E를 단계 분리
- **작업 브랜치**: 안전 태그 + 전용 수술 브랜치(`chore/reset-test-harness`)에서 진행 후 확인 뒤 `main` 병합(권고)

### 3단계. 안전망 + 전격 절제 (Tag & Cut)
1. 현재 기준 커밋에 `git tag archive/legacy-harness-YYYYMMDD`를 생성하고 수술 브랜치를 만든다.
2. 합의된 자체 하네스 파일(자체 캐시, AST 의존성 분석기, 커스텀 DB 샤딩, 다단계 등급 판정기, 커스텀 E2E 프레임워크·HTML 리포트 생성기, 구형 `.pace/test-map.json`, 하네스 전용 테스트)을 삭제한다.
3. 진입 스크립트(`scripts/check.sh` 등)가 필요하면 **Zero-Magic · 100줄 내외**로 새로 쓴다(표준 명령 하나로 충분하면 스크립트 자체를 두지 않는다):
   - `git diff --name-only`로 바뀐 최상위 폴더만 보고 표준 명령을 그대로 호출한다.
   - 옵션은 최소한만 둔다(예: 기본=바뀐 영역, `--plan`=범위 출력, `--db`=DB 통합 포함, `--all`=전체).
   - 문서·설정만 바뀌면 0초 종료한다.
4. 테스트 설정(`conftest.py`, `vitest.config.*`, `eslint.config.*` 등)에서 삭제된 하네스 전용 훅·환경변수 검증을 제거한다.

### 4단계. 맨몸 실측 + 표준 도구 재연결 (Baseline & Standard Tools)
1. **맨몸 실측**: 커스텀 래퍼 없이 표준 러너를 직접 실행해 소요 시간과 병목(`--durations=20` 등)을 잰다.
   - 단위 테스트는 표준 병렬 옵션(`pytest -n auto`, Vitest 기본 워커, `node --test` 등)을 먼저 적용해 본다.
   - DB 통합 테스트가 느리면 캐시 하네스를 짜지 말고, 느린 원인(과거 마이그레이션 왕복 섞임, 테스트별 전체 `DELETE`/`TRUNCATE` 등)을 분리·기록한다.
2. **표준 E2E 골격**: 커스텀 브라우저 래퍼를 제거했다면, 호스트·에이전트(Claude·Codex·CI·사람) 어디서나 동일하게 도는 표준 CLI(예: `@playwright/test`)로 100줄 이내의 최소 골격(`playwright.config.ts` + 로그인 도우미 + 스모크 1개)만 세운다. 브라우저 격리·스크린샷·트레이스·HTML 리포트는 표준 도구 기본 기능을 그대로 쓴다.

### 5단계. 잔재 전수 청소 + 재발 방지 못 박기 (Cleanup & Guardrails)
1. **전수 스캔**: 삭제한 파일명·옵션명·내부 용어(구형 `pace test`·`test-map.json` 포함)로 `AGENTS.md`, `docs/`, `README.md`, `skills/`, 에이전트 정의, 프로젝트 메모리, 브레인, 진행 중 백로그를 grep한다.
2. **정리 (운영 절차 보존)**:
   - 깨진 링크와 옛 절차만 제거하고, 무관한 운영·수집 절차와 `docs/README.md` 하네스 라벨(`검사`·`보안 검사`·`worktree 준비`)은 그대로 보존한다.
   - 에이전트/스킬 사본 동기화 도구(`pace team sync` 등)가 있으면 반드시 실행하고, `pace brain lint`·테스트로 확인한다.
   - 사라진 하네스 관련 낡은 메모리(`pace memory`)를 갱신·닫고, 하네스 땜질용 진행 중 백로그는 `중단`으로 표시한다.
3. **재발 방지 불문율 3가지**를 `AGENTS.md`와 테스트 기준 문서에 못 박는다:
   - **크기 상한**: 검사 스크립트 총합은 200줄을 넘기지 않는다.
   - **수제작 금지**: 자체 캐시, AST 의존성 분석기, 커스텀 E2E 프레임워크, 커스텀 HTML 리포트 생성기를 만들지 않고 표준 도구만 쓴다.
   - **1회 실행 원칙**: 작업 중에는 바뀐 파일의 테스트만 직접 돌리고, 전체 검사(`docs/README.md`의 `검사`)는 마감 때 1회만 실행한다.
4. 사용자 승인 후 `main`에 병합하고, 원격 푸시 시 안전 태그(`archive/legacy-harness-YYYYMMDD`)도 함께 올려 어느 PC에서든 과거 파일을 참고할 수 있게 한다.
