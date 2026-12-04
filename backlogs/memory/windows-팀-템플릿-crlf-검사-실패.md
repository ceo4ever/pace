---
name: Windows 팀 템플릿 CRLF 검사 실패
description: 팀 원본 템플릿을 CRLF로 체크아웃한 Windows에서도 기존 역할 시험이 통과하도록 줄 끝 가정을 정리한다.
type: issue
created: 2026-12-04
updated: 2026-12-04
---

2026-12-04 main d92d259에서 test/team.test.ts 스키마·실행 지시 시험 실패 재현. templates/team/member.md에 HEAD의 LF 바이트를 일시 사용하면 두 시험 포함 11개 통과. LF·CRLF 작업본 모두에서 팀 시험을 검증한다.
