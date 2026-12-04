import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import type { Catalog } from "../core/types.js";

/** src/ui/index.html に置いてあるプレースホルダ。UI のビルド後もそのまま残る */
export const DATA_PLACEHOLDER = "__DATAFORM_CATALOG_DATA__";

export async function loadTemplate(): Promise<string> {
  const templatePath = fileURLToPath(new URL("../ui/index.html", import.meta.url));
  try {
    return await readFile(templatePath, "utf8");
  } catch {
    throw new Error(`UI template not found: ${templatePath} (run "pnpm build:ui" when developing)`);
  }
}

export function renderHtml(template: string, catalog: Catalog): string {
  if (!template.includes(DATA_PLACEHOLDER)) {
    throw new Error("UI template has no data placeholder.");
  }
  // <script> 内に埋めるので、SQL 中の `</script>` や `<!--` でタグが閉じないよう `<` を逃がす。
  // U+2028/2029 は JSON としては合法だが、古い JS パーサで行終端扱いになるため同様に逃がす。
  const json = JSON.stringify(catalog)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
  // 置換文字列に `$&` 等が含まれうるので、関数で渡して特殊パターンの展開を避ける
  return template.replace(DATA_PLACEHOLDER, () => json);
}
