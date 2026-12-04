---
name: Windows 워크트리 Codex 쓰기 모드 거부
description: pace agent run --agent codex --mode p --write가 Windows git 워크트리에서 split writable roots 오류로 모든 명령을 거부한다 — 쓰기 루트를 하나로 만들거나 대체 경로를 마련하라
type: issue
created: 2026-12-04
updated: 2026-12-04
---

재현 2026-12-04(fin-link P094): codex-cli 0.172.0, p-executor.ts codexP.build = exec --sandbox workspace-write, windows.sandbox unelevated, -C 워크트리. 오류: windows unelevated restricted-token sandbox cannot enforce split writable root sets directly; refusing to run unsandboxed. 워크트리 .git 파일이 본 저장소 .git/worktrees를 가리켜 쓰기 루트가 둘이 되는 것으로 추정. 현재 우회: 읽기 전용 builder가 패치를 내고 리드가 적용(P088·P094).
