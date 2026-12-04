import type { HideMode } from "../../core/lineage.js";
import type { CatalogNode } from "../../core/types.js";
import { DEFAULT_FILTERS, type GraphFilters, graphHref } from "../router.js";

export interface NodeAction {
  label: string;
  href: string;
}

/** リネージ図で選んだアクションに対して出す操作を、まとまりごとに返す */
export function nodeActions(filters: GraphFilters, node: CatalogNode): NodeAction[][] {
  // 起点を置き換える。種別・タグ・データセットは見ている文脈なので残し、個別に隠したものだけ戻す
  const start = { ...DEFAULT_FILTERS, types: filters.types, tags: filters.tags, datasets: filters.datasets, from: [node.id] };
  const hide = (mode: HideMode) => graphHref({ ...filters, hide: [...filters.hide, { id: node.id, mode }] });
  return [
    [
      { label: "Show only this action's lineage", href: graphHref(start) },
      { label: "Dependencies only (upstream)", href: graphHref({ ...start, dependents: false }) },
      { label: "Dependents only (downstream)", href: graphHref({ ...start, deps: false }) },
    ],
    [
      { label: "Hide this action", href: hide("self") },
      { label: "Hide with its dependencies", href: hide("deps") },
      { label: "Hide with its dependents", href: hide("dependents") },
    ],
  ];
}
