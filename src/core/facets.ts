import { type DatasetKey, datasetKey } from "./lineage.js";
import type { CatalogNode, NodeType } from "./types.js";

/** 絞り込みの選択肢と概要の件数に使う、カタログ全体の集計 */
export interface CatalogFacets {
  typeCounts: ReadonlyMap<NodeType, number>;
  tagCounts: ReadonlyMap<string, number>;
  datasetCounts: ReadonlyMap<DatasetKey, number>;
  /** BigQuery プロジェクトが1つだけか。そのときはデータセット名にプロジェクト ID を付けても情報が増えない */
  singleDatabase: boolean;
}

const increment = <K>(counts: Map<K, number>, key: K) => counts.set(key, (counts.get(key) ?? 0) + 1);

export function catalogFacets(nodes: readonly CatalogNode[]): CatalogFacets {
  const typeCounts = new Map<NodeType, number>();
  const tagCounts = new Map<string, number>();
  const datasetCounts = new Map<DatasetKey, number>();
  const databases = new Set<string>();
  for (const node of nodes) {
    increment(typeCounts, node.type);
    for (const tag of node.tags) increment(tagCounts, tag);
    increment(datasetCounts, datasetKey(node));
    databases.add(node.database);
  }
  return { typeCounts, tagCounts, datasetCounts, singleDatabase: databases.size <= 1 };
}

/** 説明を書く対象になる種別。assertion と declaration は説明なしが普通なので含めない */
const DOCUMENTABLE_TYPES: ReadonlySet<NodeType> = new Set(["table", "view", "incremental", "operation"]);

export interface DocumentationCoverage {
  documented: number;
  total: number;
}

export function documentationCoverage(nodes: readonly CatalogNode[]): DocumentationCoverage {
  const documentable = nodes.filter((n) => DOCUMENTABLE_TYPES.has(n.type));
  return { documented: documentable.filter((n) => n.description).length, total: documentable.length };
}
