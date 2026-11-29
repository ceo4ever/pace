import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { commonGitDirectory } from "../src/core/git-directory.ts";
import { digest } from "../src/project/handoff-files.ts";
import { openRepo } from "../src/project/harness.ts";

/** Load fixtures in the format of an already existing local protection registry. */
export function registerProtectedSource(path: string, publicBaseline?: Buffer | string): string {
  const root = realpathSync.native(openRepo(dirname(path)).root);
  const rel = relative(root, realpathSync.native(path)).split(sep).join("/");
  const pathHash = digest(rel), rootHash = digest(root);
  const dir = join(commonGitDirectory(root), "pace/handoffs");
  mkdirSync(dir, { recursive: true });
  const registry = join(dir, "staging-protection.json");
  const contents = existsSync(registry) ? JSON.parse(readFileSync(registry, "utf8")) : { version: 1, sources: [] };
  contents.sources.push({ rootHash, pathHash, rel, ...(publicBaseline === undefined ? {} : { publicBaselineHash: digest(publicBaseline) }) });
  writeFileSync(registry, JSON.stringify(contents));
  return registry;
}
