# 에이전트 호출과 PACE 도구 서버

정의서 [`docs/README.md`](README.md)에서 옮긴 상세다. 정의서에는 한 줄 요약과 이 문서 링크만 남는다.

## 에이전트 호출

- 경로: `src/agent/`
- 스택·형식: TypeScript

`pace agent setup [--agents claude,codex] [--yes] [--login] [--install-adapters]`(`setup.ts` — 감지(읽기만) → 계획·확인 → 적용, 어댑터 설치는 버전을 고정하지 않은 최신 `@agentclientprotocol/claude-agent-acp`이고 이미 있으면 버전과 무관하게 그대로 쓴다 — claude는 `acp` 뒤에 `p` 단계를 함께 만들어 설치된 버전이 읽기 전용 확인을 통과하지 못하면 `-p`로 넘어간다, 공식 CLI 로그인만 쓰고 토큰·자격증명 파일은 읽거나 복사하지 않는다, 프로필 `agent-chains.json`의 `default` 체인은 기존 파일을 보존·병합하고 바꾸기 전 확인과 `.bak`) · `pace agent` — 호출 계약(`contract.ts`: 입력·정규화 결과·오류 코드·능력 검사)과 실행기 등록(`registry.ts`). 실행기: `-p`(`p-executor.ts`)·ACP(`acp-executor.ts`), 프로세스 수명·env 허용 목록(`process.ts`), 체인·폴백(`chain.ts`·`limits.ts`·`snapshot.ts`, `pace agent run --chain <이름>` — 프로필 `agent-chains.json`의 단계 순서대로, 한도·인증·실행기 없음이면 다음 단계로 폴백하고 쓰기 요청이 시작된 뒤에는 기본적으로 `handoff_required`로 사람에게 넘긴다. 읽기 전용 요청은 읽기 전용 강제가 실측으로 확인된 단계만 실행), ACP 보강(`hooks.ts`·`acp-executor.ts` — 실행 훅: 이벤트 스트림 `onEvent`(상한 큐, 원본 `--raw-dir` 저장은 별도 64MB 상한)·권한 위임 `onPermission`(식별 실패·읽기 전용의 허용 밖은 강제 거절, 읽기 전용에서 콜백은 허용을 낮추기만. Claude ACP 읽기 전용은 `default` 모드 — `plan`은 Read·읽기 셸을 작업 폴더 밖까지 권한 요청 없이 실행해 쓰지 않는다. `default`에서는 시험한 밖 읽기·쓰기가 권한 요청으로 와 강제 거절됐다(macOS·어댑터 0.81.1 실측). ACP 읽기 전용은 어댑터 버전을 묶지 않고 **버전마다 동작을 자동 확인**한다(`acp-readonly-check.ts`). 판정은 작업 폴더 밖에서 끝낸다: 어댑터 실행 파일을 PATH의 절대 항목에서 한 번 찾아 심볼릭 링크의 실제 대상까지 풀고(POSIX — 링크가 나중에 다른 빌드를 가리키면 다시 확인한다), 임시 폴더가 작업 폴더 안이면(`TMPDIR`) 아무것도 띄우지 않고 거부하며, 중립 임시 폴더에서 `initialize`만 해 버전을 얻고, 그 (실행 파일·인자·버전·플랫폼·모드·시험 개정)의 판정 기록(`PACE_HOME/agent-adapters/<에이전트>-acp.json`)을 찾거나 표식 시험을 돌린 뒤, 통과일 때만 같은 실행 파일을 작업 폴더에서 한 번 띄운다(그때 알린 버전이 다르면 거부). 통과하지 못하면 작업 폴더에서 아무것도 실행하지 않고 `read_only_unenforceable`(시작 전)이다. 표식 시험은 임시 폴더에서 실제 호출과 같은 경로로 표식마다 다른 세션을 쓴다 — 편집 도구 쓰기(`edit` 권한 요청), 셸 쓰기·폴더 밖 쓰기(`execute`), 폴더 밖 읽기, 이어가기를 지원하면 이어 받은 세션의 셸 쓰기. 표식 경로(폴더 밖 표식은 전체 경로)가 담긴 그 종류의 권한 요청을 거절했고 표식이 남지 않았을 때만 통과, 표식이 생기거나 토큰이 답(오류로 끝난 턴의 응답 조각 포함)에 나오면 누출, 그 밖(시도가 관측되지 않음·기한 초과)은 판정 불가다. 이어 받은 세션의 읽기 전용은 새 세션 표식도 모두 통과해야 한다. 같은 판정은 다시 시험하지 않는다(판정 불가만 24시간 뒤 재시도). 확인 실행이 프롬프트 전에 실패하거나 한도·인증 오류(오류 결과로 돌아온 것 포함)로 끝나거나 확인 중 취소되면 기록을 남기지 않고 그 오류를 그대로 알리며(시작 전), 회수를 확인하지 못하면 임시 폴더를 남기고 `cleanup_unconfirmed`로 알린다. 기록 저장소는 캐시다 — 읽거나 쓰지 못하면 다시 확인할 뿐이다. 시험은 요청의 기한을 쓰지 않고 시작할 때 stderr에 한 줄을 내며, 새 버전마다 짧은 호출 5~6회(Claude)의 사용량이 든다. 읽기 전용 ACP 호출마다 버전 확인용 실행이 한 번 더 든다(claude 약 0.2초, codex 약 2초). 한계: 모델이 실제로 시도한 한 번의 관측이고(모든 도구·경로의 증명이 아니다), 정직한 어댑터의 버전 간 동작 차이를 보는 것이지 악의적 실행 파일을 가리는 장치가 아니며, 어댑터 스크립트의 인터프리터(`node`)는 PATH로 풀리고, Windows는 실행 파일을 절대 경로로 고정하지 않는다. 체인은 ACP 단계를 미리 건너뛰지 않고 실행해 판정으로 넘긴다(거부는 시작 전이라 다음 단계로 넘어간다). 실측(macOS 2026-12-12): claude-agent-acp 0.114.0 전 표식 통과, codex-acp 2.12.1은 폴더 밖 읽기를 권한 요청 없이 실행해 누출 판정(읽기 전용 거부 유지). 한계: 차단은 어댑터의 권한 요청에 기대며 OS 수준 파일 경계가 아니고, 읽기 전용에서도 PACE 읽기 MCP 도구(프로필 메모리 조회 포함)·부트 맥락은 허용된다)·`paceMcp`·정체성 맥락 `context`·이전 대화 요약 `handoffSummary`, 대화 이어가기 `session/resume`은 호출자 보관 `savedSession` 대조 필수, 읽기→쓰기 전환은 `continueSession`이 새 세션+요약으로). 회수 보증: POSIX는 프로세스 그룹, Windows는 최선 노력(`process_cleanup: best-effort-unverified`, 실기 검증은 병합 후). Codex `-p` 이어가기: `pace agent run --agent codex --mode p --resume <세션 ID>`는 `codex exec <옵션> resume <ID> -`로 부르고 결과의 `session_id`(이어 가도 같은 값)를 다음 호출에 쓴다. `resume` 서브커맨드에는 `--sandbox`·`-C`가 없어 옵션을 `exec` 자리에 두며, 샌드박스는 세션에서 물려받지 않고 호출마다 다시 정해진다 — 이어 받은 턴도 머리글 sandbox가 `read-only`이고 쓰기가 막혔다(codex-cli 0.171.0 macOS 실측 2026-12-12). 이어 받은 읽기 전용 턴이 sandbox 값을 내지 않거나 `read-only`가 아니면 `read_only_unenforceable`, Windows의 이어가기 읽기 전용은 실측 전이라 실행 전에 거부한다. `--ephemeral`로 만든 세션은 이어지지 않아 쓰지 않는다 — Codex `-p` 호출의 대화 기록이 `CODEX_HOME`의 `sessions/`에 남는다(Claude `-p`와 같다). 체인(`--chain`)은 이어가기를 받지 않는다. 단일 호출(`--agent`)의 실패 신호: 한도·인증 실패는 체인과 같은 문구 기준(`limits.ts`)으로 `rate_limited`(종료 11)·`auth_failed`(종료 14)로 돌려준다 — 종료 0인 오류 결과(`is_error`)가 한도·인증 문구면 같은 오류로 바꾼다. 문구 기준은 가정이라 틀리면 `agent_failed`로 남는다. 이어갈 세션 기록을 에이전트가 찾지 못하면(`-p`: Codex 계정(`CODEX_HOME`) 전환·기록 삭제, Claude 기록 삭제) `session_mismatch`(종료 9, 턴 시작 전)다 — 호출자는 새 세션에 맥락을 다시 넣는다(claude·codex-cli 0.171.0 macOS 실측 2026-12-12). Windows Codex `-p` 샌드박스: 읽기 전용은 `windows.sandbox="unelevated"`, 쓰기는 `"elevated"`(unelevated는 쓰기 루트가 여럿이면 모든 셸 명령을 거부한다 — codex-cli 0.172.0 실측. elevated는 Codex의 관리자 1회 준비가 필요하고 미준비 PC의 동작은 미확인). Codex가 샌드박스를 강제할 수 없어 명령 실행을 거부(`refusing to run unsandboxed`)한 호출은 종료 0·완료 표지가 있어도 `agent_failed`다 — 근거는 최종 답 전체가 그 오류 한 건이거나 이번 실행 시각의 router ERROR 로그 줄일 때뿐이다(stderr에는 프롬프트·명령 출력이 그대로 실려 프로세스 시작 전·종료 뒤 시각의 줄은 인용으로 본다. 한계: 이 호출의 실행 구간(감시자 준비·정리 포함)에 다른 Codex 호출이 낸 거부 로그 줄이 명령 출력·답에 실리면 거부로 판정한다). 용어: **에이전트**(도구를 쓰며 일하는 프로그램: Claude Code·Codex) · **모델** · **제공자**(모델 회사) · **호출 방식**(`p` 헤드리스 단발 / `acp` 세션) · **Client**(ACP에서 부르는 쪽 = pace agent). 프롬프트는 stdin·파일만(argv 금지), 기본 읽기 전용, 미지원 옵션은 오류

### 독립 검토

`pace agent verify`는 다른 제공자의 새 읽기 전용 맥락으로 검토한다. `REVIEW-LOG.jsonl`과 `review-records/`에는 판정·원문·대상 스냅숏이 남는다. 기록은 대상과 같은 범위에 공유되므로 비밀을 넣지 않는다. 종료 10은 교차 실행 미실행이며 [교차 검증의 미실행 안내](../skills/pace-project-dev/references/verification.md#교차-검증)로 복구한다. Claude 교차 검토는 제공자를 확인할 수 있는 `-p`를 쓴다.

| 확인할 동작 | 구현 |
|---|---|
| 단계별 질문, 관측 근거, 적용 등급과 판정 | `verify.ts`, `review-criteria.ts`, `structured-review.ts` |
| 직전 기록 선택, 재검토 범위와 원장 기록 | `verify-cli.ts`, `review-scope.ts`, `review-log.ts` |

사전 검토는 TASK의 증명 범위·판정 주체, 기준의 관측 방법, 구현 후 리뷰어 필요 여부를 계획과 대조한다. 구현 후 검토는 TASK와 구현 diff에서 필수 기능의 결함, 합의 밖 변경, 보안·데이터 손실·되돌리기 어려운 피해를 본다. 경계에서 누가 어떤 입력으로 닿는지, 상태에서 무엇을 바꾸고 어떤 기록을 남기는지, 실행 순서가 어긋나거나 중간에 실패하면 결과가 어떻게 되는지 묻는다. 사후 요청의 `pace-review` 응답은 `criteria: []`와 `findings`를 사용한다. 기존 사후 원장의 `RA`·`RB`·`RC` 항목은 당시 기준으로 판독한다.

검토자는 같은 부류의 지적에 해당하는 위치를 모아 보고하고, 각 지적에 파일과 줄, 실패 조건, 실제 영향 경로와 피해를 적는다. 안전상 직접 실행하기 어려운 경우에는 입력·도달 지점·결과를 `safety_path`에 적어 재현을 대신할 수 있다. 도구는 유효한 blocking이 있으면 fail로, 판정에 필요한 안전 근거가 부족하면 미확인으로 계산한다. 재검토에는 선택된 직전 검토 원문과 바뀐 줄이 포함된다. 사후 재검토는 직전 blocking의 해소와 수정 영향 경로를 확인한다.

실행 결과에는 새 판정과 기록 경로가 내려온다. 재검토는 `rereview_of`로 직전 기록을 잇는다. 실행과 판정 기록이 완료되면 종료는 0이며 pass·fail·미확인은 `review.verdict`로 확인한다.

사후 대상은 첫 비공백 줄이 `diff --git `이고 헝크 머리가 있는 구현 diff여야 한다. 형식이 맞지 않으면 실행 전에 종료 2로 거부한다. 대상·출력 경로와 원장 무결성 검사는 실행 전에 적용한다.

재검증은 기존 기준으로 진행한다. 반복 실패의 진단은 [독립 검토 도구](../skills/pace-project-dev/references/verification.md#반복-실패-진단과-사용자-결정)를 따른다. owner에게 올릴 결정과 승인 확인은 [결정 권한](../skills/pace-project-dev/references/decision-rights.md#실행-전-승인-확인)에 있다.

### 독립 테스터

테스터는 별도 요청으로 TASK 기준과 필수 기능을 대상 버전에서 실행해 판정한다. 워크트리 PM이 대상 버전, 계약·산출물 위치와 검증 범위를 요청 파일에 담아 `pace agent run --agent <도구> --mode p --prompt-file <요청> --call-agent <tester> --call-scope <P###> --call-task <T##>`에 전달하거나 호스트의 별도 세션으로 부른다. 문서·결과물의 기준 충족과 시험이 계약 위반·회귀를 잡는지도 이 경로에서 확인한다. 격리 환경·임시 `PACE_HOME`, 명령·종료 코드, 관측과 미실행 항목을 결과로 받는다. [테스터 호출](../skills/pace-project-dev/references/verification.md#테스터-호출)

### 호출 기록의 귀속

`pace agent run`은 PACE 프로젝트 worktree나 프로젝트·백로그 하위 실행 위치에서 시도를 기록한다. 프로젝트·태스크 범위의 호출은 항상 그 소유 worktree를 실행 위치로 부른다(`run`·`verify` 모두, 그 위치에서 호출하거나 `--cwd <소유 worktree>`). 범위는 프로젝트 `--call-scope P### [--call-task T##]`, 백로그 `--call-scope BL번호`로 지정한다. `--call-agent pace-…`는 그 팀 구성원을 적용한다. 호출 범위 저장소의 팀 원본에서 해당 구성원을 읽고 역할 정의·PACE 배포본의 공통 지시·해당 역할 메모리를 싣고 — 시스템 프롬프트를 받는 실행기(Claude p)는 시스템 프롬프트로, 그 밖에는 요청 앞에 — 그 등급의 model·effort를 요청한다. 명시한 `--model`·`--effort`는 필드별로 등급 값을 이긴다. `pace agent verify --call-agent`도 시도마다 이 역할 지시를 도구 프롬프트 앞에 붙이고 등급 model·effort를 싣는다(`--model`은 기존대로 우선). 원장 행의 집계 키는 구성원 이름이고, 적재한 정의의 지문(`definition`, start 시작 지문과 같은 계산)이 남는다. 팀 원본에 없는 이름·손상된 원본·손상된 등급 설정, `--system-prompt-file`·`--chain`과의 조합, effort를 실을 수 없는 실행기는 실행 전에 거부하며 호출로 남지 않는다. 생략하면 실행기 이름을 쓴다. 일반 저장소 밖 실행에는 기록 범위를 추정하지 않으며, 팀 이름과 함께 쓸 때는 범위가 확인되지 않으면 실행 전에 거부한다.

`pace agent verify`는 대상 파일이 속한 프로젝트 또는 백로그에 기록한다. 검토 결과 JSON의 `agent_call_id`로 판정에 연결된 시도를 찾을 수 있다. 검토 원장과 시도 행에 같은 값을 남긴다. Codex p의 `tokens used`는 기존 검토 원장의 출력 호환 슬롯과 호출 행의 총 토큰에 각각 같은 값을 둔다. 실패·중단은 판정 없이도 기록할 수 있다. 실행 전 거부는 호출로 세지 않는다. Codex p는 실행 머리글의 `reasoning effort`를 실제값으로 읽는다. 그 밖에 요청 effort만 확인한 경우 실제 effort는 미확인이다. ACP의 요청 모델은 설정 명령 수락만으로는 실제 모델 관측으로 쓰지 않는다. 시간 제한·회수한 취소는 중단으로 기록한다. 기록 I/O 실패는 경고로 알리고 검토 판정·실행 결과를 유지한다. 실행이 끝난 뒤 요청한 원본 출력의 로컬 보관이 실패해도 그 실행의 메타데이터는 남긴다. 체인은 단계별 변경 관측이 끝나면 다음 시도 전에 기록한다. PM 수동 입력과 저장 형식은 [작업 프로세스](WORK-PROCESS.md#에이전트-호출-원장)를 따른다.

### 호스트의 팀 구성원 호출

Codex 설치는 활성 계정의 `hooks.json`에 `SubagentStart`·`SubagentStop`·`Stop`·`SessionEnd`를 등록한다. 호스트는 `pace agent call-hook --host codex`에 JSON을 표준입력으로 보낸다. Codex 설정의 프로젝트·훅 신뢰가 승인되어야 실행된다. `SubagentStart`는 등록된 역할의 프로젝트·백로그와 태스크를 Git common dir의 로컬 영수증에 고정한다. 이 시점에 자식 rollout이 아직 없어도 범위를 고정할 수 있다. 태스크 디렉터리 또는 worktree에서 유일한 진행 태스크로 귀속하고, worktree에서 진행 태스크가 여럿이면 프로젝트 범위에 남긴다.

`SubagentStop`은 이미 범위가 잡힌 자식의 기록을 다시 확인한다. 부모 `Stop`·`SessionEnd`는 같은 작업 위치의 로컬 rollout에서 부모 ID가 자신과 일치하고 시작 범위가 잡힌 자식을 확인한다. 짧은 호출과 마지막 `done` 뒤 종료된 호출도 이 이벤트로 원장을 보강할 수 있다. 첫 `session_meta`의 역할·부모 연결과 자식의 `task_started`를 근거로 부모 세션·자식 세션·자식 턴마다 한 행을 쓴다. 같은 ID의 후속 관측은 기존 시각·귀속을 유지한다.

같은 턴의 `task_complete`는 완료, `turn_aborted`는 중단으로 남긴다. 이어진 턴은 별도 행이다. 직접 시작 범위가 없는 턴은 같은 자식의 `parent_turn_id`가 이어지고 `root_turn_id`가 일치할 때 그 연결의 태스크를 이어받는다. 연결을 확인할 수 없으면 프로젝트 행의 태스크를 미확인으로 둔다. 완료 시간은 호스트의 소요 시간, 중단 시간은 시작부터 중단 사건까지다. 토큰은 종료가 확인된 자식 턴 안의 마지막 누적값에서 직전 누적값을 뺀다. 실제 모델·effort는 해당 턴의 호스트 기록에서 확인하며, 빠진 측정값과 진행 중인 턴의 토큰은 미확인으로 남긴다.

Claude 설치는 `SubagentStart`·`SubagentStop`·`PostToolUse(Agent)`를 등록하고 `pace agent call-hook --host claude`로 같은 호출 원장의 행을 보강한다. ID 근거는 세션·자식·보고된 부모 프롬프트다. 요청값은 동기화된 생성물, 실제 effort는 종료 훅, 상태·모델·시간·토큰은 Agent가 반환한 자식 보고에서 확인한다. Agent의 `usage`와 `totalTokens`는 마지막 모델 요청에 대한 호스트 보고여서 여러 요청에 걸친 총량은 미확인이다. `pace project done`은 현재 저장소 또는 소유 worktree와 작업 위치가 일치하는 로컬 하위 에이전트 기록에서 같은 ID의 닫힌 구간을 찾아, 비어 있는 시간·입력·출력만 채운다. 시간은 구간의 처음부터 끝까지이고 토큰은 메시지별 합이다. 늦은 호스트 보고가 이 보강값에 우선하며 상태는 훅에 근거한다.

Codex는 계정별 홈과 `CODEX_HOME`, Orca 런타임 홈의 `sessions`·`archived_sessions`를 확인하고 Claude 보강은 계정별 홈과 `CLAUDE_CONFIG_DIR`의 기록을 확인한다. 훅은 프로젝트·백로그 범위와 저장소 역할을 확인하고 필요한 메타데이터만 사용한다. 원장에는 해시 ID와 관측값이 남으며 세션 식별자·프롬프트·응답 원문은 로컬 호스트 기록에 둔다. 훅이 없거나 신뢰·범위·기록이 부족한 경우 PM은 직접 확인한 범위와 값으로 [호출 원장](WORK-PROCESS.md#에이전트-호출-원장)을 보강할 수 있다. 없는 측정값은 미확인으로 둔다.

`pace agent call-id --host claude|codex`는 표준입력 JSON의 `session_id`, `agent_id`, 선택 `prompt_id`로 호출 ID 해시를 반환한다. Codex 턴의 ID를 대조할 때는 부모 세션, 자식 세션, 자식 턴을 이 순서대로 넣는다. Claude는 호스트가 보고한 부모 프롬프트를 `prompt_id`로 사용한다. 수동 보강은 같은 ID와 기존 행의 `at`·`task`를 사용한다.

## PACE 도구 서버

- 경로: `src/mcp/`
- 스택·형식: TypeScript

`pace mcp --workspace <경로> --access read-only|write` — ACP 세션에 `mcpServers`로 주입되는 stdio MCP 서버. 워크스페이스·접근 권한은 기동 때 고정하고 도구마다 서버가 강제한다: 읽기 전용이면 변경 도구(`memory_add`) 직접 호출도 거부, 다른 워크스페이스·링크·하드링크·상한 초과 거부(`safefs.ts`의 `scan` 앞뒤 비교). 도구: 메모리 조회·추가, 프로젝트·백로그 조회, 브레인 검색. 쓰기 세션과 다른 세션의 동시 실행 금지는 호출자(daemon)의 전제

## 프로젝트의 팀 구성원 선택

`pace project start P123 --agent codex --role builder`에서 agent는 도구, role은 저장소 팀 구성원 이름이다. `team new --role maker`의 role은 역할 종류다. 프로젝트 작업자는 원본을 읽는 prompt와 명시적인 model/effort 인자를 받으며, 이 경로는 native subagent 선택·권한 집행과 다르다. 기존 worktree 재실행은 `--launch`를 쓰고, 선택·재현·시작 기록의 전달/실제 관측 구별은 [TEAM](TEAM.md#프로젝트-작업자-역할)을 따른다.
