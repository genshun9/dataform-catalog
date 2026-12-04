import type { ActionId, CatalogNode, NodeIndex, NodeType } from "./types.js";

/** 辿る段数。0 は辿らない、"all" は末端まで */
export type Depth = number | "all";

export type HideMode = "self" | "deps" | "dependents";

/** リネージ図から隠すアクション。deps / dependents は、その上流・下流ごと隠す */
export interface HideSpec {
  id: ActionId;
  mode: HideMode;
}

/** データセットを一意に指す `database.schema` */
export type DatasetKey = string;

/** グラフを辿る向き。dependsOn が上流、dependents が下流 */
export type EdgeKind = "dependsOn" | "dependents";

export interface LineageQuery {
  /** 起点にするアクション。空ならプロジェクト全体 */
  from: readonly ActionId[];
  /** 起点から依存先（上流）へ辿る段数 */
  deps: Depth;
  /** 起点から依存元（下流）へ辿る段数 */
  dependents: Depth;
  types: ReadonlySet<NodeType>;
  /** 空なら絞らない。いずれかのタグを持つものを残す */
  tags: readonly string[];
  /** 空なら絞らない。いずれかのデータセットにあるものを残す */
  datasets: readonly DatasetKey[];
  hide: readonly HideSpec[];
  /** プロジェクト全体でどこにも繋がっていないアクションも出す */
  unconnected: boolean;
}

export interface LineageResult {
  nodes: CatalogNode[];
  /** unconnected: false で除いた数 */
  hiddenUnconnected: number;
  /** 起点から辿った範囲にあるが、種別・タグ・データセットの条件で出ていない数 */
  hiddenByFilters: number;
}

export const datasetKey = (node: CatalogNode): DatasetKey => `${node.database}.${node.schema}`;

/** start 自身は含めず、edge の向きに depth 段まで辿った先を返す */
export function traverse(start: Iterable<ActionId>, edge: EdgeKind, depth: Depth, byId: NodeIndex): Set<ActionId> {
  const limit = depth === "all" ? Number.POSITIVE_INFINITY : depth;
  const seen = new Set<ActionId>();
  let frontier = [...start];
  for (let level = 0; level < limit && frontier.length > 0; level++) {
    const next: ActionId[] = [];
    for (const id of frontier) {
      for (const neighbor of byId.get(id)?.[edge] ?? []) {
        if (seen.has(neighbor)) continue;
        seen.add(neighbor);
        next.push(neighbor);
      }
    }
    frontier = next;
  }
  return seen;
}

const HIDE_EDGE: Record<Exclude<HideMode, "self">, EdgeKind> = { deps: "dependsOn", dependents: "dependents" };

/** 辿る範囲。起点とその上流・下流（起点が無ければ全体）から、隠す指定のものを引く */
function resolveScope(from: readonly ActionId[], query: LineageQuery, byId: NodeIndex): Set<ActionId> {
  const scope = new Set<ActionId>(from.length === 0 ? byId.keys() : from);
  if (from.length > 0) {
    for (const id of traverse(from, "dependsOn", query.deps, byId)) scope.add(id);
    for (const id of traverse(from, "dependents", query.dependents, byId)) scope.add(id);
  }
  for (const { id, mode } of query.hide) {
    scope.delete(id);
    if (mode === "self") continue;
    for (const related of traverse([id], HIDE_EDGE[mode], "all", byId)) scope.delete(related);
  }
  return scope;
}

/**
 * リネージ図に出すアクションを決める。
 *
 * 上流・下流は必ずプロジェクト全体のグラフで辿り、種別・タグ・データセットは辿った結果の
 * 表示だけを絞る。先に絞ってから辿ると、条件外のアクションを挟んだ先が黙って欠けて、
 * 欠けた図を全量だと読み違える。
 */
export function selectLineage(all: readonly CatalogNode[], query: LineageQuery): LineageResult {
  const byId: NodeIndex = new Map(all.map((n) => [n.id, n]));
  const from = query.from.filter((id) => byId.has(id));
  const hasStart = from.length > 0;
  const scope = resolveScope(from, query, byId);

  const tags = new Set(query.tags);
  const datasets = new Set(query.datasets);
  const matchesFilters = (node: CatalogNode) =>
    query.types.has(node.type) &&
    (tags.size === 0 || node.tags.some((t) => tags.has(t))) &&
    (datasets.size === 0 || datasets.has(datasetKey(node)));

  // 未使用の declaration などが数百個並ぶと図が潰れるので、全体表示では既定で隠す。
  // 「繋がっていない」はプロジェクト全体で判定する。表示中の範囲で判定すると、タグで絞った
  // ときに、依存相手がタグ外というだけで該当アクションまで消えてしまう。
  // assertion を出していない間は、assertion からの参照だけでは繋がっていると数えない。
  const countAssertions = query.types.has("assertion");
  const isUnconnected = (node: CatalogNode) => {
    if (node.dependsOn.length > 0) return false;
    const counted = countAssertions ? node.dependents : node.dependents.filter((id) => byId.get(id)?.type !== "assertion");
    return counted.length === 0;
  };
  const hideUnconnected = !hasStart && !query.unconnected;

  const nodes: CatalogNode[] = [];
  let hiddenUnconnected = 0;
  let hiddenByFilters = 0;
  for (const node of all) {
    if (!scope.has(node.id)) continue;
    if (!matchesFilters(node)) {
      // 全体表示では「条件に合うものを探している」ので数えない。起点があるときだけ、
      // 辿った系統のうち出ていない数として知らせる。assertion は系統の末端にぶら下がるだけで、
      // 隠しても経路は途切れない。既定で隠しているので、数えると常に件数が出て紛らわしい
      if (hasStart && node.type !== "assertion") hiddenByFilters++;
      continue;
    }
    if (hideUnconnected && isUnconnected(node)) {
      hiddenUnconnected++;
      continue;
    }
    nodes.push(node);
  }
  return { nodes, hiddenUnconnected, hiddenByFilters };
}
