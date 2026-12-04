import type { ActionId, CatalogNode } from "./types.js";

export const SEARCH_FIELDS = ["name", "description", "column", "tag", "sql"] as const;
export type SearchField = (typeof SEARCH_FIELDS)[number];

export interface SearchHit {
  node: CatalogNode;
  score: number;
  /** どこに一致したか（結果一覧に表示する） */
  matchedIn: SearchField[];
}

// 一致箇所ごとの重み。名前の一致を最優先し、SQL 本文は「拾えるが下位」に置く。
// 名前の重みは、ほかの全項目に一致した合計より大きくしてある。そうしないと、SQL と説明の両方に
// 語を含む assertion が、名前そのものが一致するテーブルより上に並ぶ。
const WEIGHTS = { nameExact: 1000, namePrefix: 300, name: 200, column: 20, tag: 15, description: 10, sql: 2 } as const;
/** assertion は親テーブルの名前を含むことが多く結果を埋めるので、同じ一致なら下位に置く */
const ASSERTION_PENALTY = 0.3;

/** 全語がノードのどこかに一致すれば採点結果を、1語でも一致しなければ null を返す */
function scoreNode(node: CatalogNode, terms: readonly string[], fields: ReadonlySet<SearchField>): Omit<SearchHit, "node"> | null {
  const name = node.name.toLowerCase();
  const description = node.description.toLowerCase();
  const sql = (node.compiledSql ?? "").toLowerCase();
  const matchedIn = new Set<SearchField>();
  let score = 0;

  for (const term of terms) {
    let termScore = 0;
    if (fields.has("name") && name.includes(term)) {
      termScore += name === term ? WEIGHTS.nameExact : name.startsWith(term) ? WEIGHTS.namePrefix : WEIGHTS.name;
      matchedIn.add("name");
    }
    if (
      fields.has("column") &&
      node.columns.some((c) => c.name.toLowerCase().includes(term) || c.description.toLowerCase().includes(term))
    ) {
      termScore += WEIGHTS.column;
      matchedIn.add("column");
    }
    if (fields.has("tag") && node.tags.some((t) => t.toLowerCase().includes(term))) {
      termScore += WEIGHTS.tag;
      matchedIn.add("tag");
    }
    if (fields.has("description") && description.includes(term)) {
      termScore += WEIGHTS.description;
      matchedIn.add("description");
    }
    if (fields.has("sql") && sql.includes(term)) {
      termScore += WEIGHTS.sql;
      matchedIn.add("sql");
    }
    if (termScore === 0) return null;
    score += termScore;
  }
  return { score: node.type === "assertion" ? score * ASSERTION_PENALTY : score, matchedIn: [...matchedIn] };
}

/**
 * 空白区切りの全語が、ノードのどこかに含まれるものだけを返す（AND 検索）。
 * fields で探す場所を絞れる。外した場所への一致は無かったものとして扱う。
 * 件数は切らずに全件返す。表示側で切るときに「何件中の何件か」を出せるようにするため。
 */
export function search(
  query: string,
  nodes: readonly CatalogNode[],
  fields: ReadonlySet<SearchField> = new Set(SEARCH_FIELDS),
): SearchHit[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];

  const hits: SearchHit[] = [];
  for (const node of nodes) {
    const scored = scoreNode(node, terms, fields);
    if (scored) hits.push({ node, ...scored });
  }
  return hits.sort((a, b) => b.score - a.score || a.node.name.localeCompare(b.node.name));
}

/**
 * 名前の一部からアクションを選ぶ入力欄の候補。全文検索と違い、名前と id だけを見る。
 * 名前が語で始まるものを先に、続いて名前や id の途中に含むものを、合わせて limit 件まで返す。
 */
export function matchActions(nodes: readonly CatalogNode[], query: string, exclude: readonly ActionId[], limit: number): CatalogNode[] {
  const term = query.trim().toLowerCase();
  if (!term) return [];
  const taken = new Set(exclude);
  const starts: CatalogNode[] = [];
  const contains: CatalogNode[] = [];
  for (const node of nodes) {
    if (taken.has(node.id)) continue;
    const name = node.name.toLowerCase();
    if (name.startsWith(term)) starts.push(node);
    else if (name.includes(term) || node.id.toLowerCase().includes(term)) contains.push(node);
    // 前方一致だけで上限に届いたら、残りを見ても結果は変わらない
    if (starts.length >= limit) break;
  }
  return [...starts, ...contains].slice(0, limit);
}
