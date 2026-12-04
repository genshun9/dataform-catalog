import type { CompiledAction, CompiledGraph, Target } from "./compiled-graph.js";
import type { ActionId, Catalog, CatalogColumn, CatalogNode, ColumnTest, NodeType } from "./types.js";

export interface NormalizeOptions {
  projectName: string;
  generatedAt: string;
  files?: Record<string, string>;
}

type NodeMap = Map<ActionId, CatalogNode>;

function targetId(target: Target | undefined): ActionId {
  return [target?.database, target?.schema, target?.name].filter(Boolean).join(".");
}

function tableNodeType(action: CompiledAction): NodeType {
  const raw = (action.type ?? action.enumType ?? "").toLowerCase();
  if (raw === "view" || raw === "incremental" || raw === "table") return raw;
  return "table";
}

function columnsOf(action: CompiledAction): CatalogColumn[] {
  return (action.actionDescriptor?.columns ?? []).flatMap((c) =>
    c.path && c.path.length > 0 ? [{ name: c.path.join("."), description: c.description ?? "" }] : [],
  );
}

function toNode(action: CompiledAction, type: NodeType): CatalogNode {
  const target = action.target ?? {};
  const sql = action.query ?? (action.queries ? action.queries.join(";\n\n") : undefined);
  const node: CatalogNode = {
    id: targetId(target),
    database: target.database ?? "",
    schema: target.schema ?? "",
    name: target.name ?? "",
    type,
    fileName: action.fileName ?? "",
    description: action.actionDescriptor?.description ?? "",
    columns: columnsOf(action),
    tags: action.tags ?? [],
    disabled: action.disabled ?? false,
    dependsOn: [...new Set((action.dependencyTargets ?? []).map(targetId))],
    dependents: [],
    assertions: [],
  };
  if (action.parentAction) node.parent = targetId(action.parentAction);
  if (sql !== undefined) node.compiledSql = sql.trim();
  if (action.incrementalQuery) node.incrementalSql = action.incrementalQuery.trim();
  if (action.preOps?.length) node.preOps = action.preOps;
  if (action.postOps?.length) node.postOps = action.postOps;
  if (action.bigquery?.partitionBy) node.partitionBy = action.bigquery.partitionBy;
  if (action.bigquery?.clusterBy?.length) node.clusterBy = action.bigquery.clusterBy;
  return node;
}

function toNodes(compiled: CompiledGraph): CatalogNode[] {
  return [
    ...(compiled.declarations ?? []).map((a) => toNode(a, "declaration")),
    ...(compiled.tables ?? []).map((a) => toNode(a, tableNodeType(a))),
    ...(compiled.operations ?? []).map((a) => toNode(a, "operation")),
    ...(compiled.notebooks ?? []).map((a) => toNode(a, "notebook")),
    ...(compiled.assertions ?? []).map((a) => toNode(a, "assertion")),
  ].filter((n) => n.id !== "");
}

function placeholderNode(id: ActionId): CatalogNode {
  const [database = "", schema = "", ...rest] = id.split(".");
  return {
    id,
    database,
    schema,
    name: rest.join("."),
    type: "unknown",
    fileName: "",
    description: "",
    columns: [],
    tags: [],
    disabled: false,
    dependsOn: [],
    dependents: [],
    assertions: [],
  };
}

/**
 * 依存先がグラフに無い場合（通常は compile エラーになるが、--input で壊れた JSON を
 * 渡されたとき）でもリネージが途切れないよう、プレースホルダのノードを立てる。
 */
function addPlaceholders(nodes: CatalogNode[], byId: NodeMap): void {
  for (const node of [...nodes]) {
    for (const dep of node.dependsOn) {
      if (byId.has(dep)) continue;
      const placeholder = placeholderNode(dep);
      byId.set(dep, placeholder);
      nodes.push(placeholder);
    }
  }
}

/** dependsOn の逆向き（dependents）と、検査している assertion の一覧を埋める */
function linkDependents(nodes: CatalogNode[], byId: NodeMap): void {
  for (const node of nodes) {
    for (const dep of node.dependsOn) {
      const upstream = byId.get(dep);
      if (!upstream) continue;
      upstream.dependents.push(node.id);
      if (node.type === "assertion") upstream.assertions.push(node.id);
    }
  }
}

// compile 結果には uniqueKey / nonNull に指定したカラム名が残らず、@dataform/core が生成した SQL
// だけが出る。そこでその SQL の決まった形（CompilationSql.indexAssertion / rowConditionsAssertion）
// からカラムを読み戻す。形が違えば何も返さず、assertion は一覧に載るだけになる。
const UNIQUE_KEY_SQL = /GROUP BY ([^\n]+)\n\s*\) AS data\s*\nWHERE index_row_count > 1/;
const NON_NULL_SQL = /^WHERE NOT \(([\w.`]+) IS NOT NULL\)$/gm;

export interface ParsedColumnTest {
  column: string;
  /** 複合キーの一部である場合は "unique (a, b)" のようにキー全体を含む */
  label: string;
}

/** 親アクションを持つ組み込み assertion の SQL から、検査対象のカラムと表示ラベルを取り出す */
export function parseColumnTests(sql: string): ParsedColumnTest[] {
  const unquote = (column: string) => column.trim().replaceAll("`", "");
  const tests: ParsedColumnTest[] = [];
  const unique = UNIQUE_KEY_SQL.exec(sql);
  if (unique?.[1]) {
    const key = unique[1].split(",").map(unquote);
    const label = key.length === 1 ? "unique" : `unique (${key.join(", ")})`;
    for (const column of key) tests.push({ column, label });
  }
  for (const match of sql.matchAll(NON_NULL_SQL)) {
    if (match[1]) tests.push({ column: unquote(match[1]), label: "not null" });
  }
  return tests;
}

function attachColumnTests(nodes: CatalogNode[], byId: NodeMap): void {
  for (const assertion of nodes) {
    if (assertion.type !== "assertion" || !assertion.parent || !assertion.compiledSql) continue;
    const parent = byId.get(assertion.parent);
    if (!parent) continue;
    for (const { column: name, label } of parseColumnTests(assertion.compiledSql)) {
      let column = parent.columns.find((c) => c.name === name);
      if (!column) {
        // 説明が書かれていないカラムでも、検査があることは一覧で分かるようにする
        column = { name, description: "" };
        parent.columns.push(column);
      }
      const test: ColumnTest = { label, assertion: assertion.id };
      (column.tests ??= []).push(test);
    }
  }
}

/** 同じエラーが参照箇所の数だけ重複して報告されるので、ファイルとメッセージの組で1件にまとめる */
function dedupeGraphErrors(compiled: CompiledGraph): string[] {
  const messages = (compiled.graphErrors?.compilationErrors ?? []).map((e) => [e.fileName, e.message].filter(Boolean).join(": "));
  return [...new Set(messages)];
}

export function normalize(compiled: CompiledGraph, options: NormalizeOptions): Catalog {
  const nodes = toNodes(compiled);
  const byId: NodeMap = new Map(nodes.map((n) => [n.id, n]));
  addPlaceholders(nodes, byId);
  linkDependents(nodes, byId);

  // カラムへのテストの付き方は assertion を処理する順で決まるので、id 順に並べてから付ける
  nodes.sort((a, b) => a.id.localeCompare(b.id));
  attachColumnTests(nodes, byId);
  for (const node of nodes) {
    node.dependsOn.sort();
    node.dependents.sort();
    node.assertions.sort();
  }

  return {
    projectName: options.projectName,
    generatedAt: options.generatedAt,
    dataformCoreVersion: compiled.dataformCoreVersion ?? "",
    defaultDatabase: compiled.projectConfig?.defaultDatabase ?? "",
    defaultSchema: compiled.projectConfig?.defaultSchema ?? "",
    nodes,
    files: options.files ?? {},
    graphErrors: dedupeGraphErrors(compiled),
  };
}
