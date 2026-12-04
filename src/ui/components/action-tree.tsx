import { type TreeDir, containsNode } from "../../core/tree.js";
import type { ActionId } from "../../core/types.js";
import { NodeLink } from "./node-link.js";

interface ActionTreeProps {
  dir: TreeDir;
  currentId: ActionId | undefined;
  depth: number;
}

export const ActionTree = ({ dir, currentId, depth }: ActionTreeProps) => (
  <ul className="tree">
    {[...dir.dirs.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([name, child]) => (
        <li key={name}>
          {/* 浅い階層と、表示中ノードを含む枝だけ最初から開く */}
          <details open={depth < 1 || containsNode(child, currentId)}>
            <summary>{name}</summary>
            <ActionTree dir={child} currentId={currentId} depth={depth + 1} />
          </details>
        </li>
      ))}
    {dir.nodes.map((node) => (
      <li key={node.id}>
        <NodeLink node={node} current={node.id === currentId} />
      </li>
    ))}
  </ul>
);
