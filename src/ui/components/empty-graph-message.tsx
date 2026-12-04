import type { NodeIndex } from "../../core/types.js";
import type { GraphView } from "../hooks/use-graph-view.js";
import { TYPE_LABELS } from "../models/node-type.js";
import { graphHref } from "../router.js";
import { countLabel } from "../utils/format.js";

interface EmptyGraphMessageProps {
  view: GraphView;
  byId: NodeIndex;
}

/** 条件に合うアクションが無いとき、効いている条件を並べて解除へ導く */
export const EmptyGraphMessage = ({ view, byId }: EmptyGraphMessageProps) => {
  const { filters, from, hiddenTypes, hiddenUnconnected } = view;
  return (
    <div className="graph-message">
      <h2>No actions match these filters</h2>
      <ul>
        {view.hasStart && <li>Starting from {from.map((id) => byId.get(id)?.name).join(", ")}</li>}
        {filters.tags.length > 0 && <li>Tags: {filters.tags.join(", ")}</li>}
        {filters.datasets.length > 0 && <li>Datasets: {filters.datasets.map(view.datasetLabel).join(", ")}</li>}
        {hiddenTypes.length > 0 && <li>Types not shown: {hiddenTypes.map((t) => TYPE_LABELS[t]).join(", ")}</li>}
        {filters.hide.length > 0 && <li>{countLabel(filters.hide.length, "hidden item")}</li>}
        {hiddenUnconnected > 0 && <li>{countLabel(hiddenUnconnected, "unconnected action")} hidden</li>}
      </ul>
      <a className="button" href={graphHref()}>
        Clear filters
      </a>
    </div>
  );
};
