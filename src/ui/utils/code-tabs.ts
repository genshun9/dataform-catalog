import type { CatalogNode } from "../../core/types.js";

export type CodeLanguage = "sql" | "javascript";

export interface CodeTab {
  label: string;
  code: string;
  language: CodeLanguage;
}

const joinStatements = (statements: readonly string[]) => statements.join(";\n\n");

/** アクションのページに出すコードのタブ。持っているものだけ、実行される順に並べる */
export function codeTabsOf(node: CatalogNode, source: string | undefined): CodeTab[] {
  const tabs: CodeTab[] = [];
  if (node.compiledSql) tabs.push({ label: "Compiled SQL", code: node.compiledSql, language: "sql" });
  if (node.incrementalSql) tabs.push({ label: "Incremental SQL", code: node.incrementalSql, language: "sql" });
  if (node.preOps) tabs.push({ label: "Pre-operations", code: joinStatements(node.preOps), language: "sql" });
  if (node.postOps) tabs.push({ label: "Post-operations", code: joinStatements(node.postOps), language: "sql" });
  // .sqlx は config ブロック以外が SQL なので SQL として色付けする
  if (source) tabs.push({ label: "Definition", code: source, language: node.fileName.endsWith(".js") ? "javascript" : "sql" });
  return tabs;
}
