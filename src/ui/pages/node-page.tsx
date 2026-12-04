import { useMemo } from "react";
import { selectLineage } from "../../core/lineage.js";
import { type Catalog, type CatalogNode, NODE_TYPES, type NodeIndex, type NodeType } from "../../core/types.js";
import { CodeTabs } from "../components/code-tabs.js";
import { ColumnsTable } from "../components/columns-table.js";
import { LineageGraph } from "../components/lineage-graph.js";
import { Markdown } from "../components/markdown.js";
import { NodeList } from "../components/node-list.js";
import { TypeBadge } from "../components/type-badge.js";
import { DEFAULT_FILTERS, graphHref, nodeHref } from "../router.js";
import { codeTabsOf } from "../utils/code-tabs.js";

interface NodePageProps {
  node: CatalogNode;
  catalog: Catalog;
  byId: NodeIndex;
}

export const NodePage = ({ node, catalog, byId }: NodePageProps) => {
  // ミニマップは直接の上流・下流（1段）だけ。全系統を出すと参照の多いテーブルで枠に収まらないので、
  // 全体は「Open in full view」に任せる（dbt docs と同じ割り切り）。
  // assertion は除くが、assertion 自身のページでは親が見えるよう除外しない
  const lineage = useMemo(() => {
    const types = new Set<NodeType>(node.type === "assertion" ? NODE_TYPES : NODE_TYPES.filter((t) => t !== "assertion"));
    return selectLineage(catalog.nodes, { ...DEFAULT_FILTERS, from: [node.id], deps: 1, dependents: 1, types }).nodes;
  }, [catalog, node]);

  const codeTabs = codeTabsOf(node, catalog.files[node.fileName]);

  // assertion は下の Assertions 欄に分けて出すので、Dependents からは除く
  const dependents = node.dependents.filter((id) => byId.get(id)?.type !== "assertion");
  const start = { ...DEFAULT_FILTERS, from: [node.id] };

  return (
    <article className="page">
      <header className="node-header">
        <h1>{node.name}</h1>
        <TypeBadge type={node.type} />
        {node.disabled && <span className="chip">Disabled</span>}
        {node.tags.map((tag) => (
          <a key={tag} className="chip" href={graphHref({ tags: [tag] })} title={`Show lineage of actions tagged ${tag}`}>
            {tag}
          </a>
        ))}
      </header>
      <p className="subtle">
        <code>{node.id}</code>
      </p>
      {node.description ? <Markdown text={node.description} className="description" /> : <p className="subtle">No description.</p>}

      <dl className="details">
        {node.fileName && (
          <>
            <dt>File</dt>
            <dd>
              <code>{node.fileName}</code>
            </dd>
          </>
        )}
        {node.partitionBy && (
          <>
            <dt>Partition by</dt>
            <dd>
              <code>{node.partitionBy}</code>
            </dd>
          </>
        )}
        {node.clusterBy && (
          <>
            <dt>Cluster by</dt>
            <dd>
              <code>{node.clusterBy.join(", ")}</code>
            </dd>
          </>
        )}
        {node.parent && (
          <>
            <dt>Checks</dt>
            <dd>
              <a href={nodeHref(node.parent)}>{byId.get(node.parent)?.name ?? node.parent}</a>
            </dd>
          </>
        )}
      </dl>

      {node.type !== "assertion" && (
        <section>
          <h2>Columns</h2>
          {node.columns.length === 0 ? (
            <p className="subtle">No documented columns. Only columns described or asserted in the config block are listed.</p>
          ) : (
            <ColumnsTable columns={node.columns} />
          )}
        </section>
      )}

      <section>
        <h2>Lineage</h2>
        <p className="section-note">
          <span className="subtle">Direct dependencies and dependents.</span> Open in Lineage:{" "}
          <a href={graphHref(start)}>full lineage</a> · <a href={graphHref({ ...start, dependents: false })}>dependencies only (upstream)</a> ·{" "}
          <a href={graphHref({ ...start, deps: false })}>dependents only (downstream)</a>
        </p>
        <LineageGraph nodes={lineage} focusId={node.id} height="320px" mode="mini" />
      </section>

      <div className="columns-2">
        <section>
          <h2>Dependencies ({node.dependsOn.length})</h2>
          <NodeList ids={node.dependsOn} byId={byId} />
        </section>
        <section>
          <h2>Dependents ({dependents.length})</h2>
          <NodeList ids={dependents} byId={byId} />
        </section>
      </div>

      {node.type !== "assertion" && (
        <section>
          <h2>Assertions ({node.assertions.length})</h2>
          <NodeList ids={node.assertions} byId={byId} />
        </section>
      )}

      {codeTabs.length > 0 && (
        <section>
          <h2>Code</h2>
          <CodeTabs tabs={codeTabs} />
        </section>
      )}
    </article>
  );
};
