import type { NodeType } from "../../core/types.js";

// グラフのノード色と凡例・バッジで同じ色を使う。どの色も白文字とのコントラスト比が 4.5 以上に
// なるよう選んである（バッジとミニマップは 12px の白文字を載せる）。明るくするとそれを割る。
export const TYPE_COLORS: Record<NodeType, string> = {
  declaration: "#1f7f47",
  table: "#2f6fde",
  view: "#0e7785",
  incremental: "#7b55d6",
  operation: "#b35c0e",
  assertion: "#666c75",
  notebook: "#c2478f",
  unknown: "#b3423a",
};

// 表示名は sqlx の config に書く type の値と揃える。
export const TYPE_LABELS: Record<NodeType, string> = {
  declaration: "declaration",
  table: "table",
  view: "view",
  incremental: "incremental",
  operation: "operation",
  assertion: "assertion",
  notebook: "notebook",
  unknown: "unknown",
};
