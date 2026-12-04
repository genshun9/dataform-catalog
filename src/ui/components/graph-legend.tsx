import type { NodeType } from "../../core/types.js";
import { TYPE_COLORS, TYPE_LABELS } from "../models/node-type.js";

interface GraphLegendProps {
  types: readonly NodeType[];
}

export const GraphLegend = ({ types }: GraphLegendProps) => (
  <ul className="legend" aria-label="Legend">
    {types.map((type) => (
      <li key={type}>
        <span className="type-dot" style={{ background: TYPE_COLORS[type] }} />
        {TYPE_LABELS[type]}
      </li>
    ))}
  </ul>
);
