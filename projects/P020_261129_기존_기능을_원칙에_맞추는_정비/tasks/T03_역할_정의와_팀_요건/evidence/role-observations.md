# 축약 역할 실제 사용과 팀 갱신

워크트리 원본을 읽은 PACE 호출 원장에서 `status=completed`와 역할 정의 SHA-256을 대조했다. 대화 본문은 근거에 싣지 않는다.

| 역할 | 제공자 | 태스크 | 수행 | 역할 정의 지문 앞 12자리 |
|---|---|---|---|---|
| pace-backlog-planner | codex | T03 | main의 지표 CLI와 로그를 대조해 완료 태스크 수를 표시하는 작은 BR 초안 반환 | `23cc91b72b92` |
| pace-implementer | codex | T07 | Codex 자식 호출 또는 T07 보완 경로 구현과 자체 검사 | `227ee06ad917` |
| pace-project-lead | codex | T03 | 임시 저장소 팀 생성·갱신 및 P020 T02 교훈의 역할 메모리 승격 | `9ce243c5955f` |
| pace-reviewer | claude | T06 | 메모리 이전 검토와 T01 제한 재검토 | `e3fd990b791e` |
| pace-screen-designer | codex | T03 | 가상 하루 일정의 편집 가능 Canvas 및 plan.json 반환 | `e62178baf448` |
| pace-tester | codex | T06 | T06 공개 CLI·메모리 이전·재반영 검증에서 충돌 재현 | `a41949d178f8` |
| pace-troubleshooter | codex | T03 | 마감 안내와 기존 검사 단언이 함께 바뀌어야 하는 실패 원인을 재현 | `921e4df42b07` |

실제 P020 작업본의 `./bin/pace.ts team sync --check`는 일곱 역할, 두 호스트 모두 차이 0건이었다. 임시 저장소에서 역할을 만들고 수정하면 차이 검사가 0→1→0으로 바뀌었고, 사용자 소유 파일 충돌·저장소 밖 링크·기존 Canvas 보호는 각각 종료 2였다.

팀장 호출이 P020 T02 사건에서 “독립 후보에 공통 역할 템플릿을 포함하고 호출 전 지문을 대조한다”를 뽑았다. 임시 저장소에서 기존 `memory add --role`과 `definitionChanges`로 올려 두 호스트와 PACE 입력에 반영된 사실을 확인했다. 실제 저장소의 역할 메모리 반영은 main 설치 뒤 허브의 회고에 인계한다.

화면 설계 호출은 편집용 프레임 3개와 이동 2개, 겹침과 잘림 0건을 재현했다. 별도 역할 세션의 공식 도구는 루프백 권한으로 종료 1이었으며 로컬 대조 렌더를 확인했다.

임시 실행 출력 위치

- 역할 갱신 및 회고 `/tmp/pace-p020.5MobP3fg/t03-lead-fixture/REPORT.md`
- Canvas 생성 및 검사 `/tmp/pace-p020.5MobP3fg/t03-screen-fixture/observation.md`
- 원장 `calls/log.jsonl` 및 사건 `log.jsonl` (프로젝트 폴더)
