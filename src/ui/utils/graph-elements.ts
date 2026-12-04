import type cytoscape from "cytoscape";
import type { ActionId, CatalogNode } from "../../core/types.js";
import { TYPE_COLORS } from "../models/node-type.js";
import { GRAPH_SIZES, type GraphMode, nodeWidth } from "./graph-layout.js";

/** CSS 変数から読んだ、テーマに合わせる色 */
export interface GraphColors {
  edge: string;
  highlight: string;
  surface: string;
}

export function readGraphColors(): GraphColors {
  const css = getComputedStyle(document.documentElement);
  return {
    edge: css.getPropertyValue("--edge").trim() || "#7d8794",
    highlight: css.getPropertyValue("--text").trim() || "#111",
    surface: css.getPropertyValue("--bg").trim() || "#fff",
  };
}

export function buildElements(nodes: readonly CatalogNode[], focusId: ActionId | undefined, mode: GraphMode): cytoscape.ElementDefinition[] {
  const ids = new Set(nodes.map((n) => n.id));
  return [
    ...nodes.map((n) => ({
      data: { id: n.id, label: n.name, color: TYPE_COLORS[n.type], width: nodeWidth(n.name, mode) },
      classes: [n.id === focusId ? "focus" : "", n.disabled ? "disabled" : ""].join(" "),
    })),
    // 表示対象同士の辺だけ引く。絞り込みで間のノードが消えた場合は辺も消える
    ...nodes.flatMap((n) =>
      n.dependsOn.filter((dep) => ids.has(dep)).map((dep) => ({ data: { id: `${dep}->${n.id}`, source: dep, target: n.id } })),
    ),
  ];
}

export function buildStyle(mode: GraphMode, colors: GraphColors): cytoscape.StylesheetJson {
  const size = GRAPH_SIZES[mode];
  return [
    {
      selector: "node",
      style: {
        shape: "round-rectangle",
        "background-color": "data(color)",
        label: "data(label)",
        color: "#fff",
        "font-size": size.font,
        "font-weight": 400,
        "text-valign": "center",
        "text-halign": "center",
        width: "data(width)",
        height: size.height,
        ...(mode === "full" ? { ghost: "yes", "ghost-offset-x": 2, "ghost-offset-y": 4, "ghost-opacity": 0.35 } : {}),
      } as cytoscape.Css.Node,
    },
    { selector: "node.focus", style: { "border-width": 3, "border-color": colors.highlight } },
    // 無効化されたアクションは塗りを抜いて破線枠にする。塗りを薄くするだけだと白文字が読めなくなる
    {
      selector: "node.disabled",
      style: {
        "background-color": colors.surface,
        color: colors.highlight,
        "border-width": 2,
        "border-style": "dashed",
        "border-color": "data(color)",
      },
    },
    {
      selector: "edge",
      style: {
        width: size.edgeWidth,
        "line-color": colors.edge,
        "target-arrow-color": colors.edge,
        "target-arrow-shape": "triangle-backcurve",
        "arrow-scale": mode === "full" ? 1.5 : 1,
        // ノードの右中央から出て左中央へ入れる。中心同士を結ぶと、隣のノードを横切って見える
        "curve-style": "bezier",
        "source-endpoint": "50% 0%",
        "target-endpoint": "-50% 0%",
        "source-distance-from-node": 3,
        "target-distance-from-node": 6,
      } as cytoscape.Css.Edge,
    },
    // 選択時: 選択ノードとその直接の上流・下流だけ残し、ほかを薄くする
    { selector: ".dim", style: { opacity: 0.25 } },
    { selector: "node.picked", style: { "border-width": 4, "border-color": colors.highlight } },
    {
      selector: "edge.near",
      style: { "line-color": colors.highlight, "target-arrow-color": colors.highlight, "z-index": 1 },
    },
  ];
}

/** id のノードとその直接の上流・下流を強調し、ほかを薄くする。null なら強調を解く */
export function highlight(cy: cytoscape.Core, id: ActionId | null): void {
  cy.elements().removeClass("dim picked near");
  if (!id) return;
  const node = cy.getElementById(id);
  const neighborhood = node.closedNeighborhood();
  cy.elements().not(neighborhood).addClass("dim");
  node.addClass("picked");
  neighborhood.edges().addClass("near");
}

/** グラフ全体を PNG のデータ URL にする */
export function exportPng(cy: cytoscape.Core): string {
  const bg = getComputedStyle(document.documentElement).getPropertyValue("--bg-subtle").trim() || "#fff";
  // ブラウザの canvas 上限を超えると真っ白な画像になるので、長辺を抑える
  return cy.png({ full: true, bg, maxWidth: 8000, maxHeight: 8000 });
}
