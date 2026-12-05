import type { Ref } from "react";
import type { CatalogNode } from "../../core/types.js";
import { nodeHref } from "../router.js";
import type { NodeAction } from "../utils/node-actions.js";
import { TypeBadge } from "./type-badge.js";

interface SelectedCardProps {
  node: CatalogNode;
  /** まとまりごとの操作。まとまりの間に区切りが入る */
  actions: readonly NodeAction[][];
  onClose: () => void;
  ref?: Ref<HTMLDivElement>;
}

/** リネージ図で選んだアクションの概要と、そこから行える操作 */
export const SelectedCard = ({ node, actions, onClose, ref }: SelectedCardProps) => (
  <div ref={ref} className="graph-card" role="region" aria-label="Selected action" aria-live="polite">
    <div className="graph-card-title">
      <TypeBadge type={node.type} />
      <strong>{node.name}</strong>
      <button type="button" className="close" aria-label="Close" onClick={onClose}>
        ×
      </button>
    </div>
    <div className="subtle">{node.schema}</div>
    {node.description && <p>{node.description}</p>}
    <a className="button primary" href={nodeHref(node.id)}>
      Open details
    </a>
    {actions.map((group) => (
      <ul key={group[0]?.label}>
        {group.map((action) => (
          <li key={action.label}>
            <a href={action.href}>{action.label}</a>
          </li>
        ))}
      </ul>
    ))}
  </div>
);
