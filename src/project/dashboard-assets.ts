import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, rmdirSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { writeFileAtomic } from "../core/fsutil.ts";
import { packageRoot } from "../core/paths.ts";
import { safeTeamPath } from "../team/store.ts";
import { sameFile } from "./dashboard-lock.ts";

export const dashboardAssetFolder = "pace-assets";
export const dashboardIgnore = "*\n";
const manifestName = ".pace-assets.json";
const assetName = /^[a-z0-9][a-z0-9_-]*\.(?:css|js)$/;
const digest = /^[a-f0-9]{64}$/;
export const dashboardAssetHash = (bytes: Buffer | string) => createHash("sha256").update(bytes).digest("hex");

type Manifest = { files: [string, string][]; page: string | null };
type Release = { name: string; manifest: Manifest };
const required = { backlog: ["style.css", "core.js", "app.js"], project: ["style.css", "app.js", "backlog.css"] };

export function dashboardGit(root: string, args: string[]) {
  const env = { ...process.env, GIT_OPTIONAL_LOCKS: "0", GIT_TERMINAL_PROMPT: "0", GIT_NO_LAZY_FETCH: "1" };
  for (const key of ["GIT_DIR", "GIT_WORK_TREE", "GIT_COMMON_DIR", "GIT_INDEX_FILE"]) delete (env as NodeJS.ProcessEnv)[key];
  return spawnSync("git", ["-c", "core.fsmonitor=false", "-C", root, ...args], {
    env, encoding: "utf8", timeout: 5000, windowsHide: true,
  });
}

export function assertDashboardUntracked(root: string, path: string): void {
  const tracked = dashboardGit(root, ["ls-files", "--cached", "-z", "--", `:(top,icase)${path}`]);
  if (tracked.status !== 0) throw new Error("대시보드 경로의 Git 인덱스를 확인하지 못했습니다");
  if (tracked.stdout) throw new Error(`기존 Git 경로를 보존했습니다(추적 중): ${path}`);
}

export function assertNoNestedDashboardGit(root: string, directory: string): void {
  const base = resolve(root);
  for (let folder = directory; folder !== base; folder = dirname(folder)) {
    if (lstatSync(join(folder, ".git"), { throwIfNoEntry: false })) throw new Error(`중첩 Git 경로를 보존했습니다: ${folder}`);
  }
}

function readRelease(directory: string, name: string): Release | null {
  const path = join(directory, name);
  const folder = lstatSync(path, { throwIfNoEntry: false });
  if (!folder?.isDirectory() || realpathSync(path) !== path ||
      lstatSync(join(path, ".git"), { throwIfNoEntry: false })) return null;
  const file = join(path, manifestName);
  const info = lstatSync(file, { throwIfNoEntry: false });
  if (!info?.isFile() || info.nlink !== 1) return null;
  const text = readFileSync(file);
  if (dashboardAssetHash(text) !== name) return null;
  try {
    const manifest = JSON.parse(text.toString("utf8")) as Manifest;
    if (!Array.isArray(manifest.files) || !manifest.files.every(row => Array.isArray(row) && row.length === 2 &&
      typeof row[0] === "string" && assetName.test(row[0]) && typeof row[1] === "string" && digest.test(row[1]))) return null;
    if (manifest.page !== null && (typeof manifest.page !== "string" || !digest.test(manifest.page))) return null;
    return { name, manifest };
  } catch { return null; }
}

function removeRelease(directory: string, release: Release): void {
  const path = join(directory, release.name);
  // Keep any user additions, edited copies, and links. Remove the manifest
  // only when the entire release has gone, including after an interrupted cleanup.
  if (!readRelease(directory, release.name)) return;
  for (const [name, hash] of release.manifest.files) {
    const file = join(path, name);
    const info = lstatSync(file, { throwIfNoEntry: false });
    if (info?.isFile() && info.nlink === 1 && dashboardAssetHash(readFileSync(file)) === hash &&
        sameFile(info, lstatSync(file, { throwIfNoEntry: false }))) unlinkSync(file);
  }
  if (readdirSync(path).join() === manifestName && readRelease(directory, release.name)) {
    unlinkSync(join(path, manifestName));
    rmdirSync(path);
  }
}

/** Publish a complete release before replacing its loader. Callers serialize publication. */
export function withDashboardAssets<T>(
  root: string, parent: string, gitDirectory: string, kind: keyof typeof required,
  publish: (release: string, publishedPages: ReadonlySet<string | null>) => T, page?: string,
): T {
  const path = `${parent}/${dashboardAssetFolder}`;
  assertDashboardUntracked(root, path);
  const directory = safeTeamPath(root, path, true);
  assertNoNestedDashboardGit(root, directory);
  const before = lstatSync(directory, { throwIfNoEntry: false });
  const ignore = join(directory, ".gitignore");
  const releases: Release[] = [];
  if (before) {
    const rule = lstatSync(safeTeamPath(root, `${path}/.gitignore`), { throwIfNoEntry: false });
    if (rule?.size !== dashboardIgnore.length || readFileSync(ignore, "utf8") !== dashboardIgnore) {
      throw new Error(`대시보드 자산 폴더의 무시 규칙을 확인할 수 없어 보존했습니다: ${path}`);
    }
    for (const name of readdirSync(directory).filter(name => digest.test(name))) {
      const release = readRelease(directory, name);
      if (release) releases.push(release);
    }
    if (!releases.length) throw new Error(`PACE가 만든 대시보드 자산 폴더인지 확인할 수 없어 보존했습니다: ${path}`);
  }
  const source = join(packageRoot, "src", "dashboard", kind);
  const readAsset = (file: string) => {
    if (!lstatSync(file).isFile() || realpathSync(file) !== file) throw new Error(`공통 대시보드 파일을 확인하세요: ${file}`);
    return readFileSync(file);
  };
  const contents = new Map(readdirSync(source).filter(name => assetName.test(name)).sort().map(name => [name, readAsset(join(source, name))]));
  if (kind === "project") {
    const shared = join(source, "..", "backlog", "style.css");
    if (contents.has("backlog.css")) throw new Error(`공통 스타일 이름이 겹칩니다: ${source}`);
    if (lstatSync(shared, { throwIfNoEntry: false })) contents.set("backlog.css", readAsset(shared));
  }
  if (!before && required[kind].some(file => !contents.has(file))) throw new Error(`공통 대시보드 파일이 없습니다: ${source}`);
  const manifest: Manifest = {
    files: [...contents].map(([name, bytes]) => [name, dashboardAssetHash(bytes)]),
    page: page === undefined ? null : dashboardAssetHash(page),
  };
  const manifestText = JSON.stringify(manifest) + "\n";
  const release = { name: dashboardAssetHash(manifestText), manifest };
  const output = join(directory, release.name);
  let installed = false;
  if (lstatSync(output, { throwIfNoEntry: false })) {
    if (!releases.some(item => item.name === release.name)) throw new Error(`기존 대시보드 자산 경로를 보존했습니다: ${output}`);
    for (const [name, bytes] of contents) {
      const file = safeTeamPath(root, `${path}/${release.name}/${name}`);
      if (lstatSync(file, { throwIfNoEntry: false }) && !readFileSync(file).equals(bytes)) {
        throw new Error(`변경된 대시보드 자산을 보존했습니다: ${file}`);
      }
    }
    for (const [name, bytes] of contents) {
      const file = join(output, name);
      if (!lstatSync(file, { throwIfNoEntry: false })) writeFileAtomic(file, bytes, { exclusive: true });
    }
  } else {
    const staging = mkdtempSync(join(gitDirectory, "pace-dashboard-assets-"));
    try {
      const stagedRelease = join(staging, release.name);
      mkdirSync(stagedRelease);
      for (const [name, bytes] of contents) writeFileSync(join(stagedRelease, name), bytes, { flag: "wx" });
      writeFileSync(join(stagedRelease, manifestName), manifestText, { flag: "wx" });
      if (!before) writeFileSync(join(staging, ".gitignore"), dashboardIgnore, { flag: "wx" });
      renameSync(before ? stagedRelease : staging, before ? output : directory);
      installed = true;
    } finally { rmSync(staging, { recursive: true, force: true }); }
  }
  const check = () => {
    safeTeamPath(root, path, true);
    assertNoNestedDashboardGit(root, directory);
    assertDashboardUntracked(root, path);
    if (dashboardGit(root, ["check-ignore", "-q", "--", `${path}/.gitignore`]).status !== 0) {
      throw new Error(`대시보드 자산을 Git에서 제외할 수 없습니다: ${path}`);
    }
  };
  let result: T;
  try {
    check();
    result = publish(release.name, new Set([...releases, release].map(item => item.manifest.page)));
  } catch (error) {
    if (installed) {
      try {
        check();
        removeRelease(directory, release);
        if (!before && readdirSync(directory).join() === ".gitignore" && readFileSync(ignore, "utf8") === dashboardIgnore) {
          unlinkSync(ignore);
          rmdirSync(directory);
        }
      } catch (cleanup) {
        process.stderr.write(`pace: 경고: 대시보드 자산 복구 실패: ${(cleanup as Error).message}\n`);
      }
    }
    throw error;
  }
  try {
    check();
    for (const previous of releases) {
      if (previous.name !== release.name) removeRelease(directory, previous);
    }
  } catch (error) {
    process.stderr.write(`pace: 경고: 이전 대시보드 자산을 정리하지 못했습니다: ${(error as Error).message}\n`);
  }
  return result;
}
