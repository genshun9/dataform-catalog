import type { ActionId, NodeIndex } from "../../core/types.js";
import { nodeHref } from "../router.js";
import { TypeBadge } from "./type-badge.js";

interface NodeListProps {
  ids: readonly ActionId[];
  byId: NodeIndex;
}

/** アクションの一覧を、説明付きのリンクで並べる */
export const NodeList = ({ ids, byId }: NodeListProps) => {
  if (ids.length === 0) return <p className="subtle">None</p>;
  return (
    <ul className="node-list">
      {ids.map((id) => {
        const node = byId.get(id);
        return (
          <li key={id}>
            <a className="node-link" href={nodeHref(id)} title={id}>
              {node && <TypeBadge type={node.type} compact />}
              <span>{node ? node.name : id}</span>
            </a>
            {node?.description && <span className="subtle"> — {node.description}</span>}
          </li>
        );
      })}
    </ul>
  );
};
