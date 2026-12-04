/** 画面に並べるときの順序も兼ねる（上流に来やすいものから） */
export const NODE_TYPES = ["declaration", "table", "incremental", "view", "operation", "assertion", "notebook", "unknown"] as const;
export type NodeType = (typeof NODE_TYPES)[number];

/** アクションを一意に指す `database.schema.name`。ノード間の参照はすべてこれで行う */
export type ActionId = string;

/** config の `assertions: { uniqueKey, nonNull }` から作られた、カラム単位の検査 */
export interface ColumnTest {
  /** 複合キーの一部である場合は "unique (a, b)" のようにキー全体を含む */
  label: string;
  /** 検査を実行する assertion */
  assertion: ActionId;
}

export interface CatalogColumn {
  /** ネストしたカラムは "parent.child" の形 */
  name: string;
  description: string;
  tests?: ColumnTest[];
}

export interface CatalogNode {
  id: ActionId;
  database: string;
  schema: string;
  name: string;
  type: NodeType;
  fileName: string;
  description: string;
  columns: CatalogColumn[];
  tags: string[];
  disabled: boolean;
  dependsOn: ActionId[];
  dependents: ActionId[];
  /** このノードを検査する assertion */
  assertions: ActionId[];
  /** 組み込み assertion（uniqueKey 等）の場合の親アクション */
  parent?: ActionId;
  compiledSql?: string;
  incrementalSql?: string;
  preOps?: string[];
  postOps?: string[];
  partitionBy?: string;
  clusterBy?: string[];
}

/** id からアクションを引く索引 */
export type NodeIndex = ReadonlyMap<ActionId, CatalogNode>;

export interface Catalog {
  projectName: string;
  generatedAt: string;
  dataformCoreVersion: string;
  defaultDatabase: string;
  defaultSchema: string;
  nodes: CatalogNode[];
  /** fileName → ソースコード。1ファイルに複数アクションがあるので nodes とは別に持つ */
  files: Record<string, string>;
  graphErrors: string[];
}
