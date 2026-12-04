import path from "node:path";
import { runProcess } from "./process.js";

// `git check-ignore -q` の終了コード。0: 無視されている、1: 無視されていない、
// それ以外（128 など）: git リポジトリの外、または判定できない
const NOT_IGNORED = 1;

/**
 * file が git リポジトリの中にあり、.gitignore で外されていないか。
 * 生成物には SQL が入るので、気づかずコミットされうる状態を知らせるために使う。
 * git が無い、リポジトリの外、といった判定できない場合は false（何も言わない）。
 */
export async function isExposedToGit(file: string): Promise<boolean> {
  try {
    const { code } = await runProcess("git", ["check-ignore", "-q", file], path.dirname(file));
    return code === NOT_IGNORED;
  } catch {
    return false;
  }
}
