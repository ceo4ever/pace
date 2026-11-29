# 호스트·호출 옵션

| 필요한 기능 | 찾는 곳 |
|---|---|
| 독립 맥락 | 현재 호스트의 서브에이전트·새 세션, [테스터 CLI](tester.md), [검토 CLI](reviewer.md) |
| 브라우저 | 현재 호스트의 브라우저·MCP, [E2E](e2e.md) |
| 질문·장애 | [Orca에서 허브와 소통](coordinator.md) |

호스트의 기능과 사용 가능한 모델·effort는 현재 세션의 도구 목록과 설정에서 확인할 수 있다. `pace worker`와 `project start`의 설정은 검토 호출로 전파되지 않는다.

- `pace agent run --mode p`는 Claude·Codex의 `--model`·`--effort`를 받는다. `--call-agent <구성원>`의 등급보다 명시 옵션이 필드별로 우선한다. Claude p는 `--resume`을 지원한다. Codex p는 사용자 설정을 읽지 않으며 resume는 오류다.
- `pace agent verify`는 `--model`을 받는다. effort는 `--call-agent`로 선택한 팀 등급 또는 도구 기본값에서 온다. 호스트 자체 기능의 reviewer 판정은 `REVIEW-LOG.jsonl`에 자동 기록되지 않는다. 검토 원문과 실제 제공자는 [검토 결과](reviewer.md)에서 확인할 수 있다.
