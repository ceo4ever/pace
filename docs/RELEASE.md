# 릴리즈

정식 릴리즈를 내는 순서다. 원격 설치는 GitHub의 최신 정식 릴리즈를 받으므로([SETUP](SETUP.md)), 게시하는 순간 그 버전이 설치 대상이 된다. 그래서 점검을 태그 앞에 둔다 — 태그 뒤에 고친 것은 그 릴리즈에 들어가지 않는다.

릴리즈는 main에서 한다. 버전은 직전 태그에서 끝자리를 하나 올린다(다르게 올릴 때는 owner가 정한다).

## 태그 전 점검

| 점검 | 명령 | 통과 조건 |
|---|---|---|
| 작업 트리 | `git status --short` | 비어 있다 |
| 원격과의 차이 | `git fetch origin` 뒤 `git status -sb` | 뒤처지지 않았다. 앞선 커밋은 함께 푸시되므로 목록을 owner에게 알린다 |
| 프로젝트 상태 | `pace project list` | `병합 대기`가 없다. `진행` 중인 프로젝트는 릴리즈에 넣지 않고 그대로 둔다 |
| 팀 생성물 | `pace team sync --check` | 차이 0건 |
| 브레인 | `pace brain lint` | 오류 0·경고 0 |
| 정의서 크기 | `wc -c docs/README.md` | 측정값을 보고에 적는다. 상한을 넘으면 알리되 릴리즈를 막지는 않는다 |

전체 검사(`npm run check`)는 여기서 다시 돌리지 않는다. 프로젝트로 들어온 변경은 `finish`가 main 위에서 검사한 뒤 병합됐고, main에 직접 넣은 작은 일은 그 커밋 때 검사했기 때문이다. 직전 태그 뒤에 검사 없이 들어간 코드 커밋이 있을 때만 그 검사를 먼저 채운다.

## 릴리즈 커밋

버전 표기는 여섯 파일에 있다.

| 파일 | 고칠 곳 |
|---|---|
| `package.json` | `version` |
| `package-lock.json` | `version` 두 곳(최상위와 `packages[""]`) |
| `README.md` | "현재 버전" 줄, 설치 결과 예시 줄 |
| `docs/ARCHITECTURE.md` | 첫 줄 |
| `docs/README.md` | 개요의 단계 행, `## 변경 기록` 맨 위에 새 줄 |
| `test/pace-paths.test.ts` | 기대 버전 네 곳 |

변경 기록 한 줄은 `- <버전> (<날짜>) — <사용자가 알아볼 변화>` 형식이다. 직전 태그 뒤의 `feat`·`fix` 커밋과 병합된 프로젝트의 목적에서 뽑는다.

고친 뒤 두 가지를 확인한다.

1. `npm run typecheck`와 `node --test test/pace-paths.test.ts`가 통과한다.
2. `README.md`·`docs/README.md`를 근거로 둔 브레인 페이지에 같은 날 대조 절을 남긴다. 릴리즈 커밋이 이 두 파일의 날짜를 바꾸므로, 남기지 않으면 릴리즈 직후 `stale-source` 경고가 생긴다. 대조 방법은 `pace-brain` 스킬의 "Lint and reconcile"을 따른다.

버전 파일과 브레인 변경을 한 커밋 `chore(release): PACE <버전>`으로 묶는다.

## 게시

밖으로 나가는 단계다. 릴리즈 요청이 곧 이 단계의 승인이며, 점검에서 owner에게 알릴 것이 나왔으면 푸시 전에 알린다.

1. `git tag v<버전>`
2. `git push origin main` 뒤 `git push origin v<버전>`
3. `gh release create v<버전> --title "PACE <버전>" --verify-tag --latest --notes-file <파일>`
4. `bash scripts/install.sh`로 이 PC의 설치본을 맞추고 `pace --version`으로 확인한다.

릴리즈 노트는 변화 묶음마다 `## 제목`과 불릿으로 쓰고, 끝에 `[전체 변경 내역](https://github.com/ceo4ever/pace/compare/v<직전>...v<버전>)`을 둔다.

## 보고

버전, 릴리즈 주소, 함께 푸시된 커밋, 정의서 크기 측정값, 건너뛴 점검과 그 이유를 적는다.
