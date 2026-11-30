# merge 뒤 복구

## merge FF 성공 뒤 완료 기록 실패

실제 merge의 FF가 성공한 뒤 완료 기록이 실패하면 main의 사건 로그를 확인해 보존하고 해당 파일만 커밋한다. 같은 시도의 실패 사건이 임시 성공 기록을 취소하며 다른 사건은 유지된다. worktree가 없으면 `pace project start P### --no-launch`로 복구한다. worktree에서 `pace project finish P###`를 다시 실행한 뒤 main에서 merge를 미리 본다. 프로젝트는 병합 대기 상태를 유지하며, 복구 start는 start와 착수 결정 사건을 다시 기록한다.
