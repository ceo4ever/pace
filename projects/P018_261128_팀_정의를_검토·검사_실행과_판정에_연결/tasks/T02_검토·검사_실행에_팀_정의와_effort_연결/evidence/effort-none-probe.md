# effort `none` 관측 (BR02 완료 기준 첫 항목 — 판정 없이 보고)

- 일시: 2026-11-29 10:57:50·10:57:55 (KST), 실행: 설치본 `pace agent run --agent codex --mode p` (codex exec, `--ignore-user-config`, read-only)
- 위치: 저장소 밖 스크래치패드 빈 폴더(호출 원장 기록 없음), `--raw-dir`로 원본 출력 보관(로컬, 커밋하지 않음)
- 고정 프롬프트(두 실행 동일, 도구 사용 금지 지시):

```text
Answer without using any tools. A list starts as [3, 1, 4, 1, 5, 9, 2, 6]. Remove every element that equals the element two positions before it in the ORIGINAL list, then reverse the result, then report the sum of elements at even indices (0-based). Reply with the final number only.
```

| 실행 | 요청 effort | 머리글 `model` | 머리글 `reasoning effort` | `tokens used`(총) | 소요(ms, pace 측정) | 최종 응답 |
|---|---|---|---|---|---|---|
| 1 | 미지정(인자 없음) | `gpt-6.2-sol` | `none` | 22,121 | 5,062 | `22` |
| 2 | `--effort high` → `-c model_reasoning_effort="high"` | `gpt-6.2-sol` | `high` | 13,852 | 6,102 | `22` |

원문 발췌(머리글, 세션 ID 줄 제외 — 작업 폴더 경로는 `<scratchpad>`로 줄임):

```text
# 실행 1
workdir: <scratchpad>/probe/work
model: gpt-6.2-sol
provider: openai
approval: never
sandbox: read-only
reasoning effort: none
reasoning summaries: none
--------
22
tokens used
22,121
# 실행 2
workdir: <scratchpad>/probe/work
model: gpt-6.2-sol
provider: openai
approval: never
sandbox: read-only
reasoning effort: high
reasoning summaries: none
--------
22
tokens used
13,852
```

- 관측만 적는다. 1회씩이라 토큰·시간 차이의 원인(추론량·캐시·변동)은 가리지 않았다. 정답은 두 실행 모두 22(손 계산 대조: 제거 후 [3,1,4,5,9,2,6] → 역순 [6,2,9,5,4,1,3] → 짝수 위치 6+9+4+3).
- 요청이 없으면 머리글은 `none`이다. 이 값이 "추론 없음"인지 "모델 기본값의 표시"인지는 이 관측으로 판정하지 않는다(E3 미확인 유지). BR02 설계는 이 결과로 바뀌지 않는다 — 명시 effort가 의도를 고정한다.
