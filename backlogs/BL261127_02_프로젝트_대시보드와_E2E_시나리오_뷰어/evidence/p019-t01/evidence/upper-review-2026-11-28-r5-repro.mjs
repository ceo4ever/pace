// 재현 실험(읽기 전용 대상: worktree 소스). 임시 저장소는 scratchpad 안에만 만든다.
// 사용: node f2-f3-repro.mjs <worktree 루트> <임시 작업 폴더>
import { mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const [worktree, work] = process.argv.slice(2);
const { generateDashboard } = await import(pathToFileURL(join(worktree, "src/project/dashboard.ts")).href);

function repo(name) {
  const root = join(work, name);
  rmSync(root, { recursive: true, force: true });
  mkdirSync(join(root, "backlogs", "dashboard"), { recursive: true });
  const git = (...args) => spawnSync("git", ["-C", root, ...args], { encoding: "utf8" });
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.invalid");
  git("config", "user.name", "t");
  writeFileSync(join(root, "backlogs", "dashboard", "data.js"), "window.PACE_DATA = {};\n");
  writeFileSync(join(root, "backlogs", "README.html"), "<!doctype html>\n");
  return { root, git };
}

let deadPid = 999_999;
for (;;) {
  try { process.kill(deadPid, 0); deadPid -= 1; } catch (e) { if (e.code === "ESRCH") break; deadPid -= 1; }
}

// F3 (가) 미추적 사용자 파일, (나) Git 추적 파일 — 둘 다 잠금 이름과 같고 죽은 pid로 시작한다.
for (const tracked of [false, true]) {
  const { root, git } = repo(tracked ? "f3-tracked" : "f3-untracked");
  const lock = join(root, "backlogs", "dashboard", ".pace-refresh-lock");
  const body = `${deadPid}:사용자가 보존하려던 내용\n`;
  writeFileSync(lock, body);
  git("add", "-A");
  if (!tracked) git("rm", "-q", "--cached", "backlogs/dashboard/.pace-refresh-lock");
  git("commit", "-q", "-m", "fixture");
  let error = null;
  try { generateDashboard(root); } catch (e) { error = e.message; }
  const after = existsSync(lock) ? readFileSync(lock, "utf8") : null;
  console.log(JSON.stringify({
    case: tracked ? "F3 추적 파일" : "F3 미추적 사용자 파일",
    deadPid, before: body.trim(), after, preserved: after === body,
    generatorError: error,
    gitStatus: git("status", "--porcelain").stdout.trim().split("\n").filter(Boolean),
  }));
}

// F2: 잠금 후보 파일의 부모(자료 폴더)가 없을 때 dashboard.ts:27과 같은 호출.
{
  const dir = join(work, "f2-absent", "backlogs", "dashboard", "projects");
  rmSync(join(work, "f2-absent"), { recursive: true, force: true });
  let code = null;
  try { writeFileSync(join(dir, ".pace-owner-1-x.tmp"), "1:x", { flag: "wx", mode: 0o600 }); } catch (e) { code = e.code; }
  console.log(JSON.stringify({ case: "F2 부모 폴더 없음에서 잠금 후보 생성", code }));
}
