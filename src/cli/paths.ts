import path from "node:path";

/** target が root の配下にあるか（root 自身は含めない）。どちらも絶対パスで渡す */
export function isInside(root: string, target: string): boolean {
  return target.startsWith(root + path.sep);
}
