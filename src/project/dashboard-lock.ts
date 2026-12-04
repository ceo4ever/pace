import { closeSync, constants, fstatSync, lstatSync, openSync, readFileSync, unlinkSync, type Stats } from "node:fs";
import { join } from "node:path";
import { writeFileAtomic } from "../core/fsutil.ts";

export function sameFile(left: { dev: number; ino: number }, right: { dev: number; ino: number } | undefined): boolean {
  return right !== undefined && left.dev === right.dev && left.ino === right.ino;
}

const lockMarker = "pace-project-dashboard ";

function deadOwner(path: string, observed: Stats): boolean {
  if (!observed.isFile() || observed.size > 64) return false;
  let fd: number | undefined;
  try {
    fd = openSync(path, constants.O_RDONLY | constants.O_NONBLOCK | (constants.O_NOFOLLOW ?? 0));
    if (!sameFile(observed, fstatSync(fd))) return false;
    const text = readFileSync(fd, "utf8");
    if (!text.startsWith(lockMarker)) return false;
    const owner = text.slice(lockMarker.length);
    if (!/^[1-9]\d{0,9}\n$/.test(owner) || Number(owner) <= 1 || Number(owner) > 2_147_483_647) return false;
    try { process.kill(Number(owner), 0); }
    catch (error) { return (error as NodeJS.ErrnoException).code === "ESRCH"; }
    return false;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return false;
  } finally { if (fd !== undefined) closeSync(fd); }
}

/** label은 시간 초과 문구에 쓰는 잠금 대상 이름이다. */
export function withDashboardLock<T>(directory: string, action: () => T, name?: string, label = "프로젝트 대시보드"): T {
  const path = join(directory, name ? `.${name}-write-lock` : ".write-lock");
  const recovery = join(directory, name ? `.${name}-recover-lock` : ".recover-lock");
  const owner = `${lockMarker}${process.pid}\n`;
  const wait = new Int32Array(new SharedArrayBuffer(4));
  const until = performance.now() + 3000;
  const release = (file: string, identity: Stats) => {
    if (sameFile(identity, lstatSync(file, { throwIfNoEntry: false }))) unlinkSync(file);
  };
  for (;;) {
    try { writeFileAtomic(path, owner, { exclusive: true }); break; }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error; }
    const observed = lstatSync(path, { throwIfNoEntry: false });
    if (observed && deadOwner(path, observed)) {
      let guard: Stats | undefined;
      try {
        writeFileAtomic(recovery, owner, { exclusive: true });
        guard = lstatSync(recovery);
      } catch (error) { if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error; }
      if (guard) {
        try { if (deadOwner(path, observed)) release(path, observed); }
        finally { release(recovery, guard); }
        continue;
      }
    }
    if (performance.now() >= until) {
      throw new Error(`${label} 쓰기 잠금: ${path} — 실행 중인 PACE가 없음을 확인한 뒤 ${path} 및 ${recovery}의 남은 잠금을 확인·정리하고 다시 실행하세요`);
    }
    Atomics.wait(wait, 0, 0, 20);
  }
  const identity = lstatSync(path);
  try { return action(); }
  finally { release(path, identity); }
}
