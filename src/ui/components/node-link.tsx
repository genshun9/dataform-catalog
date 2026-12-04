import type { CatalogNode } from "../../core/types.js";
import { nodeHref } from "../router.js";
import { TypeBadge } from "./type-badge.js";

interface NodeLinkProps {
  node: CatalogNode;
  /** 表示中のページのアクションか */
  current: boolean;
}

export const NodeLink = ({ node, current }: NodeLinkProps) => (
  <a className="node-link" href={nodeHref(node.id)} aria-current={current ? "page" : undefined} title={node.id}>
    <TypeBadge type={node.type} compact />
    <span>{node.name}</span>
  </a>
);
