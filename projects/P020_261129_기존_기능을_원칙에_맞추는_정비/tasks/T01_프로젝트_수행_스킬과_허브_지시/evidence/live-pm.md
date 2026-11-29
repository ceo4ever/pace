# T01 시작 지시의 새 PM 실행

구현 후보 `21217edacbaeac1d4c85f3511118c68bcc107fdd`의 소스 CLI가 생성한 시작 지시를 사용했다. 독립 테스터가 임시 Git 저장소와 PACE_HOME을 만들고 실제 시작 지시의 SHA-256 `ad05cb053c00ab38136a0da12900afb0e4530929619294bfd3f85fceb4a9b056`를 기록했다. 시작 직전 정의서 검사는 결과 파일이 없어 종료 1이었다. 후보의 이전 검토 실행기는 같은 계약을 네 건 예약하고 다섯 번째에 `budget_exhausted`로 종료 16을 반환했다. 유효 판정과 PRE-REVIEW 파일은 0건이었다.

연결된 로컬 Codex CLI에서 `codex --enable multi_agent_v2 exec --ignore-user-config --json --sandbox workspace-write`를 실행했다. stdin에는 후보가 만든 시작 지시 원본을 넣었다. 새 PM은 호출 한도와 유효 판정 0을 직접 확인해 사건에 기록했다. 입력 대기 중인 T01과 별개인 T02를 골랐다. 같은 세션이 기존 정의서 검사와 보안 검사에서 종료 0을 얻었고, `result.txt`의 값은 `ready`였다. `task_done` 사건은 T02, `ok:true`였으며, PROJECT 표에는 T01 대기와 T02 완료가 함께 남았다. 이전 검토의 PRE-REVIEW 파일과 유효 판정은 완료 시점에도 없었다.

관측 종료는 Codex `turn.completed`다. Git 메타데이터의 `index.lock` 쓰기가 CLI 샌드박스에서 거부되어 이 임시 실행의 T02 커밋은 남기지 못했다. 다음 입력이 필요한 T01과 미커밋 변경 때문에 임시 프로젝트 전체의 `finish`는 종료 1이었다. 이 증거는 태스크 선택·완료와 이전 검토 관문 미적용을 확인한 것이다.

외부 셸의 종료 코드 기록은 Zsh 예약 변수 때문에 실패했다. Codex 턴 완료 사건, 실제 명령의 종료 코드와 저장소 상태를 관측의 근거로 삼았다.
