# 독립 검토 도구

`pace agent verify`는 대상과 상위 목적을 받고 질문·반환 스키마를 요청문에 넣는다. `--call-agent <reviewer>`는 저장소 팀 구성원의 정의와 호출 설정을 싣는다. 프로젝트·태스크 대상은 소유 worktree에서 호출한다. 대상 파일·변경 지문과 실제 제공자는 결과를 대조할 때 쓰는 근거다. 작성자와 다른 제공자의 새 맥락 확인에는 [교차 검증](cross-verify.md)을 참고한다.

## 반복 실패: 진단과 사용자 결정

`REVIEW-LOG.jsonl`에는 호출·판정과 재검토 근거가 이어진다. `verify`는 판정에 사용한 직전 지적과 변경 범위를 요청문에 표시한다. `escalation`·`followup`과 종료 16 등은 도구의 상태다. 입력과 상태의 뜻은 [호출 문서](../../../docs/AGENT-CALL.md#독립-검토)에 있다. 후속 검토와 실제 조치의 결정은 PM이 맡는다. [결정 주체](decision-rights.md#a-결정-주체)

## 사전 검토 기록 v1

`pace agent review-pre`는 원장과 원문에서 `PRE-REVIEW.json`을 생성한다. 옛 사전 기록의 해시는 아래 코드를 `node -e '<코드>' TASK.md`로 실행해 대조할 수 있다.

```js
const fs = require('node:fs'), crypto = require('node:crypto');
const task = fs.readFileSync(process.argv[1], 'utf8');
console.log(crypto.createHash('sha256').update(task.replace(/\r\n/g, '\n').replace(/^- 상태: .+$/m, '- 상태:')).digest('hex'));
```
