import { spawnSync } from "node:child_process";
import { lstatSync, realpathSync } from "node:fs";
import { resolve } from "node:path";

export function commonGitDirectory(root: string): string {
  const env = { ...process.env, GIT_OPTIONAL_LOCKS: "0", GIT_TERMINAL_PROMPT: "0", GIT_NO_LAZY_FETCH: "1" };
  for (const key of ["GIT_DIR", "GIT_WORK_TREE", "GIT_COMMON_DIR", "GIT_INDEX_FILE"]) delete (env as NodeJS.ProcessEnv)[key];
  const r = spawnSync("git", ["-c", "core.fsmonitor=false", "-C", root, "rev-parse", "--git-common-dir"], { encoding: "utf8", timeout: 5000, env });
  if (r.status !== 0 || !r.stdout.trim()) throw new Error("Git 공통 폴더를 확인하지 못했다");
  const path = resolve(root, r.stdout.trim()), st = lstatSync(path);
  if (!st.isDirectory() || st.isSymbolicLink()) throw new Error("Git 공통 폴더는 링크 없는 디렉터리여야 한다");
  return realpathSync.native(path);
}
