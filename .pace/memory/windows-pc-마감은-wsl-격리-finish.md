---
name: Windows PC 마감은 WSL 격리 finish
description: Windows PC에서 프로젝트 마감은 묻지 말고 WSL 격리 저장소의 정규 finish로 한다 — Windows 전체 검사를 재실행·대조하며 기다리지 않는다. Windows 전용 변경은 닿는 시험과 실기를 Windows에서 따로 돌려 마감 문서에 연결한다
type: rule
created: 2026-12-05
updated: 2026-12-05
---

owner 지시 2026-12-05. 이 PC의 전체 검사는 main에서도 기존 실패로 떨어져 finish가 통과하지 못하고, 작업자가 재실행·원인 추적으로 40분 넘게 썼다. 한계: WSL 검사는 Windows 전용 경로를 돌리지 않는다. Windows 전체 검사가 실패 0이 되면(Windows 전체 검사 통과 백로그) 이 규칙을 지운다.
