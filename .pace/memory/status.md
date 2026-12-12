---
name: 진행 상황
description: 어디까지 했나 · 다음 할 일 · 막힌 것
type: status
created: 2026-10-22
updated: 2026-12-12
---

[macOS 운영 PC 2026-12-12] P031(ACP 읽기 전용을 버전 목록 대신 버전마다 동작 자동 확인 — owner 선택) main 직접 마감 완료, 로컬 커밋만. 남은 일: 재설치(bash scripts/install.sh)와 푸시는 owner 결정. claude-agent-acp 0.114.0 통과, codex-acp 2.12.1은 폴더 밖 읽기 누출로 거부 유지. Codex 검토 4회 모두 fail 뒤 수정 — 마지막 4건 수정은 재검토 없음(PROJECT-CLOSE). 다음: 할 일 마감-테스트-범위와-테스트-기록-프로젝트(owner 결정, 한 프로젝트로). 전체 검사가 daemon-topics 테스트에서 한 번 7시간 멈춤(원인 미확인, 단독·마감 실행은 통과). P030(codex -p 이어 가기)과 단일 호출 종료 코드는 푸시·재설치 완료. 후속: 체인 이어가기 idea, Windows 실측(BL261129_04 — codex 이어가기·ACP 자동 확인). [Windows PC] P029 병합·재설치 완료, 남은 일: fin-link P119 첫 마감에서 check 줄 확인, ../pace.wt/P029 폴더 정리. Windows 전체 검사는 main에서도 실패 — BL261130_05(D1~D3 owner 결정 대기). 다음 후보: BL261130_01(테스트를 원칙에 맞추는 정비). 남은 후속: metrics failureReason 오분류, Orca 하위 세션 호출 원장 누락 진단, 2차 E2E 뷰어 백로그 발의, 잠금 사본 통합.
