import { type ActionId, type CatalogNode, NODE_TYPES } from "../../core/types.js";
import { useLineageGraph } from "../hooks/use-lineage-graph.js";
import { countLabel } from "../utils/format.js";
import type { GraphMode } from "../utils/graph-layout.js";
import type { NodeAction } from "../utils/node-actions.js";
import { GraphLegend } from "./graph-legend.js";
import { SelectedCard } from "./selected-card.js";

interface LineageGraphProps {
  nodes: readonly CatalogNode[];
  /** 強調表示するノード（モデルページのミニマップで自分自身を示す） */
  focusId?: ActionId;
  height: string;
  mode: GraphMode;
  /** full で選択中ノードに対して出す操作（絞り込み・非表示など）。URL を組むのは呼び出し側 */
  actions?: (node: CatalogNode) => NodeAction[][];
}

export const LineageGraph = ({ nodes, focusId, height, mode, actions }: LineageGraphProps) => {
  const { containerRef, cardRef, selected, clearSelection, fitToScreen, downloadPng } = useLineageGraph({ nodes, focusId, mode });
  const presentTypes = NODE_TYPES.filter((type) => nodes.some((n) => n.type === type));

  return (
    <div className="graph-wrap" style={{ height }}>
      <div ref={containerRef} className="graph" role="img" aria-label={`Lineage graph of ${countLabel(nodes.length)}`} />
      {mode === "full" && (
        <div className="graph-overlay">
          <div className="graph-tools">
            <button type="button" title="Zoom and move the graph so that all of it is visible" onClick={fitToScreen}>
              Fit to screen
            </button>
            <button type="button" title="Save the whole graph as an image file" onClick={downloadPng}>
              Download PNG
            </button>
          </div>
          {selected && <SelectedCard ref={cardRef} node={selected} actions={actions?.(selected) ?? []} onClose={clearSelection} />}
        </div>
      )}
      {mode === "full" && (
        <div className="graph-footer">
          <GraphLegend types={presentTypes} />
          {!selected && (
            <span className="subtle">
              Click an action to highlight its direct dependencies and dependents. Double-click to open its page.
            </span>
          )}
        </div>
      )}
    </div>
  );
};
