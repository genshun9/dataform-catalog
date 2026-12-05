import type { ActionId, CatalogNode } from "./types.js";

/** サイドバーのツリーの1階層 */
export interface TreeDir {
  dirs: Map<string, TreeDir>;
  nodes: CatalogNode[];
}

/** ツリー上でアクションを置く場所（上の階層から順に） */
export type TreePath = (node: CatalogNode) => string[];

/** ソースファイルのあるディレクトリで分ける */
export const filePath: TreePath = (node) => (node.fileName ? node.fileName.split("/").slice(0, -1) : ["(no file)"]);

/** 出力先の BigQuery プロジェクトとデータセットで分ける */
export const datasetPath: TreePath = (node) => [node.database, node.schema];

/**
 * config の `assertions`（uniqueKey / nonNull など）から自動で作られた assertion か。
 * 自分のファイルを持たず、fileName は親アクションのファイルを指す。
 */
export const isBuiltInAssertion = (node: CatalogNode): boolean => node.type === "assertion" && node.parent !== undefined;

export function buildTree(nodes: readonly CatalogNode[], pathOf: TreePath): TreeDir {
  const root: TreeDir = { dirs: new Map(), nodes: [] };
  for (const node of nodes) {
    let dir = root;
    for (const segment of pathOf(node)) {
      let child = dir.dirs.get(segment);
      if (!child) {
        child = { dirs: new Map(), nodes: [] };
        dir.dirs.set(segment, child);
      }
      dir = child;
    }
    dir.nodes.push(node);
  }
  return root;
}

/** dir かその配下に id のアクションがあるか */
export function containsNode(dir: TreeDir, id: ActionId | undefined): boolean {
  if (!id) return false;
  return dir.nodes.some((n) => n.id === id) || [...dir.dirs.values()].some((d) => containsNode(d, id));
}
