import type { DatasetKey, HideMode, HideSpec } from "../core/lineage.js";
import type { ActionId } from "../core/types.js";

// file:// で開いても動くよう、ルーティングは location.hash だけで行う。
// リネージの絞り込み条件はすべてここに載せる。URL を渡せば同じ図が開ける。

export interface GraphFilters {
  /** 起点にするアクション。空ならプロジェクト全体 */
  from: ActionId[];
  /** 起点の上流を含めるか。Dataform の「Include dependencies」と同じ二択で、段数は指定させない */
  deps: boolean;
  /** 起点の下流を含めるか */
  dependents: boolean;
  /** 表示する種別。null は既定（assertion 以外すべて） */
  types: string[] | null;
  tags: string[];
  datasets: DatasetKey[];
  hide: HideSpec[];
  /** どこにも繋がっていないアクションも出す */
  unconnected: boolean;
  /** アクション数が多くても描画する（大規模時の確認を済ませた印） */
  all: boolean;
}

export const DEFAULT_FILTERS: GraphFilters = {
  from: [],
  deps: true,
  dependents: true,
  types: null,
  tags: [],
  datasets: [],
  hide: [],
  unconnected: false,
  all: false,
};

export type Route = { page: "overview" } | { page: "node"; id: ActionId } | ({ page: "graph" } & GraphFilters);

// BigQuery の名前に使えない文字を区切りにする
const LIST_SEPARATOR = ",";
const HIDE_MODE_SEPARATOR = "~";

const list = (value: string | null) => (value ? value.split(LIST_SEPARATOR).filter(Boolean) : []);

function parseHide(value: string): HideSpec {
  const at = value.lastIndexOf(HIDE_MODE_SEPARATOR);
  const mode = at > 0 ? value.slice(at + 1) : "";
  if (mode === "deps" || mode === "dependents") return { id: value.slice(0, at), mode };
  return { id: value, mode: "self" };
}

const formatHide = ({ id, mode }: HideSpec) => (mode === "self" ? id : `${id}${HIDE_MODE_SEPARATOR}${mode satisfies HideMode}`);

/** 壊れた `%` を含む hash でも投げない。そのままの文字列を返し、「該当なし」の案内に任せる */
function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function parseRoute(hash: string): Route {
  const [pathPart = "", queryPart = ""] = hash.replace(/^#/, "").split("?");
  const segments = pathPart.split("/").filter(Boolean);
  if (segments[0] === "node" && segments[1]) return { page: "node", id: safeDecode(segments[1]) };
  if (segments[0] === "graph") {
    const params = new URLSearchParams(queryPart);
    return {
      page: "graph",
      from: list(params.get("from")),
      deps: params.get("deps") !== "0",
      dependents: params.get("dependents") !== "0",
      types: params.has("types") ? list(params.get("types")) : null,
      tags: list(params.get("tags")),
      datasets: list(params.get("datasets")),
      hide: list(params.get("hide")).map(parseHide),
      unconnected: params.get("unconnected") === "1",
      all: params.get("all") === "1",
    };
  }
  return { page: "overview" };
}

export function nodeHref(id: ActionId): string {
  return `#/node/${encodeURIComponent(id)}`;
}

export function graphHref(filters: Partial<GraphFilters> = {}): string {
  const params = new URLSearchParams();
  if (filters.from?.length) {
    params.set("from", filters.from.join(LIST_SEPARATOR));
    // 方向は起点があるときだけ意味を持つ。外したときだけ URL に出す
    if (filters.deps === false) params.set("deps", "0");
    if (filters.dependents === false) params.set("dependents", "0");
  }
  if (filters.types) params.set("types", filters.types.join(LIST_SEPARATOR));
  if (filters.tags?.length) params.set("tags", filters.tags.join(LIST_SEPARATOR));
  if (filters.datasets?.length) params.set("datasets", filters.datasets.join(LIST_SEPARATOR));
  if (filters.hide?.length) params.set("hide", filters.hide.map(formatHide).join(LIST_SEPARATOR));
  if (filters.unconnected) params.set("unconnected", "1");
  if (filters.all) params.set("all", "1");
  const query = params.toString();
  return `#/graph${query ? `?${query}` : ""}`;
}

/** 絞り込みが1つでも指定されているか（大規模時の確認済みの印は条件に数えない） */
export function hasConditions(filters: GraphFilters): boolean {
  return graphHref({ ...filters, all: false }) !== graphHref();
}

export function navigate(href: string): void {
  window.location.hash = href;
}
