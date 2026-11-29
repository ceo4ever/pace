# 교차 검증

작성자와 다른 제공자의 새 맥락은 호스트의 세션 기능 또는 `pace agent verify --author-agent <claude|codex> --target <파일> --purpose-file <상위 목적 글> --out <기록>`으로 열 수 있다. 병합 대상 검토는 [마감 명령](finish.md#merge-요약)에 있다. 요청한 제공자와 실제 제공자, 열람 범위는 검토 결과에서 확인할 수 있다. 같은 제공자의 별도 세션은 `cross: false`로 기록된다. 호출 옵션과 결과 필드는 [검토 도구](reviewer.md), 변경·실행 근거의 위치는 [검증 근거](verification.md)에 있다.

태스크·백로그 검토에서 다른 제공자가 미실행일 때만 `--allow-same-provider` 또는 같은 제공자의 새 세션으로 대체할 수 있다. 미실행 사유와 `cross: false`를 기록한다. 실행된 교차 검토의 fail은 같은 제공자 폴백으로 대체할 수 없다.
