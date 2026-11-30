# P021 T03 독립 검증

**판정은 수정 필요입니다.** 일반 입력의 발생·해소와 SC01 출력은 확인했습니다. 정의 질문의 답이 비어 있어도 갈림길에 Markdown 이스케이프 파이프가 들어가면 제안이 사라집니다.

## 대상과 격리

- 기준 HEAD는 `6bfb4a0367e6bb63e9306c45d5e5fb4dbb3d9a3d`입니다. Node v24.22.3, Git 2.55.0, macOS arm64에서 실행했습니다. 범위 여섯 파일의 blob 해시는 [version.txt](version.txt)에 있습니다.
- 임시 Git 체크아웃에 범위 여섯 파일을 복사했습니다. 테스트마다 별도의 임시 Git main, linked worktree 및 PACE_HOME을 사용했습니다. Git 전역·시스템 설정을 끄고, 화면 열기 명령은 테스트 내 임시 opener로 대체했습니다. 실제 작업본은 수정하지 않았습니다.
- P021 PROJECT.md, BR03, T03 TASK.md, 출처 백로그 정의 8, DASHBOARD.md 제안 절을 대조했습니다.

## 명령과 관측

| 명령 | 종료 코드 | 관측 |
|---|---|---|
| `node --check src/dashboard/project/app.js` | 0 | JavaScript 구문 검사 통과 |
| `node --test test/project-dashboard.test.ts` | 0 | 5개 통과, 0개 실패, 0개 건너뜀. [원문](targeted.tap) |
| `node --test test/t03-independent.test.ts` | 1 | SC01 독립 검사 통과. 정의 표 경계 입력 1개 실패. [원문](independent.tap), [재현 코드](repo/test/t03-independent.test.ts) |

- 임시 main에서 실제 `pace backlog refresh`를 실행했습니다. linked worktree의 T02 실패는 T01 통과, T02의 형식 미충족 통과, CLI 외 작성자의 형식상 통과에 닫히지 않았습니다. 같은 T02의 유효한 CLI 통과 뒤 제안이 없어졌습니다.
- 연동된 질문을 역순으로 기록해도 발생 시각 순으로 나왔습니다. 사용자 답과 코디네이터 답을 각각 시험했고 연결한 질문이 사라졌습니다. ID 없는 질문·답은 제안 영역에서 연결 확인 안 됨으로 표시됐고 병합 대기에서는 답 대기와 해당 표시가 사라졌습니다.
- 미결 표와 답이 빈 정의 질문은 linked worktree의 출처에서 읽혔습니다. 뒤에 붙인 해소 이력은 제외됐습니다. 미결 행을 제거하고 정의 답을 작성하자 다음 게시에서 둘 다 사라졌습니다.
- 실제 CLI 게시본과 SC01 `app.js`를 Node VM에서 실행했습니다. 문서 객체 대역으로 얻은 카드에서 화면을 연 시각 기준 경과, 정렬, 사건 유형·시간, 백로그 절·번호를 관측했습니다. 질문과 백로그에 넣은 `<b>` 문자열은 텍스트로 남았습니다. 렌더링된 근거 a 요소의 파일 URL 6개를 Node로 열어 실제 `log.jsonl`과 linked worktree의 `BACKLOG.md`임을 확인했습니다.
- 실제 브라우저 클릭과 CSS 레이아웃, 프로젝트 전체 `npm run check`, Windows는 미실행입니다. 사용자 설정과 사용자 기록은 사용하지 않았습니다.

## 재현된 결함

출처 `BACKLOG.md`의 정의 질문 표에 다음과 같이 답이 빈 행을 두고 임시 main에서 `pace backlog refresh`를 한 번 실행합니다.

```md
## 정의 질문

| # | 갈림길 | 답 |
|---|---|---|
| 1 | 옵션 A \| 옵션 B |  |
```

- 기대값은 정의 질문 1 제안 1개입니다. 실제 CLI 종료 코드는 0이고 갱신 경고 없이 `suggestions: []`가 게시됐습니다.
- `src/project/dashboard-suggestions.ts:78`에서 이스케이프 파이프도 표 칸 구분자로 분리합니다. 그 결과 빈 답 대신 갈림길의 뒤쪽을 답으로 읽고 `:84`에서 해당 제안을 누락합니다. 이 입력 형태는 저장소의 백로그 기록에도 쓰이는 Markdown 표 표현입니다. 영향을 받는 미결 정의 질문을 owner가 SC01에서 볼 수 없습니다.
