import { useMemo } from "react";
import { type CatalogFacets, catalogFacets } from "../../core/facets.js";
import { type DatasetKey, selectLineage } from "../../core/lineage.js";
import { type ActionId, type Catalog, type CatalogNode, NODE_TYPES, type NodeIndex, type NodeType } from "../../core/types.js";
import { type GraphFilters, type Route, graphHref, hasConditions, navigate } from "../router.js";

export type GraphRoute = Extract<Route, { page: "graph" }>;

/**
 * これを超えるアクション数は、確認なしには描画しない。数百を超えると図が縦に伸びて
 * ラベルが読めず、レイアウト計算で数秒固まるだけになるため、先に絞り込みを促す。
 */
const LARGE_GRAPH_THRESHOLD = 300;

/** リネージページの状態。URL の絞り込み条件と、そこから決まる表示内容 */
export interface GraphView {
  filters: GraphFilters;
  /** 条件の一部を変えた URL へ移る */
  go: (patch: Partial<GraphFilters>) => void;
  /** 起点のうち、カタログに実在するもの */
  from: ActionId[];
  hasStart: boolean;
  facets: CatalogFacets;
  /** カタログに1件以上ある種別 */
  allTypes: NodeType[];
  activeTypes: ReadonlySet<NodeType>;
  hiddenTypes: NodeType[];
  toggleType: (type: string, on: boolean) => void;
  datasetLabel: (key: DatasetKey) => string;
  /** 図に出すアクション。中身が同じ間は同じ配列を返す */
  nodes: CatalogNode[];
  hiddenUnconnected: number;
  hiddenByFilters: number;
  hasConditions: boolean;
  /** 件数が多く、描く前に確認が要る */
  tooLarge: boolean;
}

export const useGraphView = (catalog: Catalog, route: GraphRoute, byId: NodeIndex): GraphView => {
  // route は hash が変わるたびに新しいオブジェクトになる。URL として同じ条件なら同じ filters を
  // 使い回し、下の nodes の参照を保つ。参照が変わるとグラフが作り直されてズーム位置が消える
  const filterKey = graphHref(route);
  const filters: GraphFilters = useMemo(() => {
    const { page: _page, ...rest } = route;
    return rest;
  }, [filterKey]);

  const facets = useMemo(() => catalogFacets(catalog.nodes), [catalog]);
  const allTypes = useMemo(() => NODE_TYPES.filter((t) => facets.typeCounts.has(t)), [facets]);
  // assertion は数が多くグラフが読めなくなるので、既定では隠す
  const activeTypes = useMemo(
    () => new Set<NodeType>((filters.types as NodeType[] | null) ?? allTypes.filter((t) => t !== "assertion")),
    [filters.types, allTypes],
  );

  const { nodes, hiddenUnconnected, hiddenByFilters } = useMemo(
    () =>
      selectLineage(catalog.nodes, {
        ...filters,
        deps: filters.deps ? "all" : 0,
        dependents: filters.dependents ? "all" : 0,
        types: activeTypes,
      }),
    [catalog, filters, activeTypes],
  );

  // 条件を変えたら、大規模時の「それでも描画する」は取り消して数え直す
  const go = (patch: Partial<GraphFilters>) => navigate(graphHref({ ...filters, all: false, ...patch }));
  const toggleType = (type: string, on: boolean) => {
    const next = new Set<string>(activeTypes);
    if (on) next.add(type);
    else next.delete(type);
    go({ types: allTypes.filter((t) => next.has(t)) });
  };

  const from = filters.from.filter((id) => byId.has(id));
  return {
    filters,
    go,
    from,
    hasStart: from.length > 0,
    facets,
    allTypes,
    activeTypes,
    hiddenTypes: allTypes.filter((t) => !activeTypes.has(t)),
    toggleType,
    datasetLabel: (key) => (facets.singleDatabase ? key.slice(key.indexOf(".") + 1) : key),
    nodes,
    hiddenUnconnected,
    hiddenByFilters,
    hasConditions: hasConditions(filters),
    tooLarge: nodes.length > LARGE_GRAPH_THRESHOLD && !filters.all,
  };
};
