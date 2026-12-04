import type { CatalogNode } from "../../core/types.js";
import type { GraphView } from "../hooks/use-graph-view.js";
import { graphHref } from "../router.js";
import { countLabel, formatCount } from "../utils/format.js";
import { ActionPicker } from "./action-picker.js";

/** 案内に並べるタグの数。多いプロジェクトでは全部は並べず、件数の多い順に出す */
const TAG_LIMIT = 12;

interface LargeGraphGuardProps {
  view: GraphView;
  nodes: readonly CatalogNode[];
}

/** 件数が多すぎるとき、描く前に絞り込みの入口を示す */
export const LargeGraphGuard = ({ view, nodes }: LargeGraphGuardProps) => {
  const { filters, go, hasStart } = view;
  const topTags = [...view.facets.tagCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, TAG_LIMIT);

  return (
    <div className="graph-message">
      <h2>{countLabel(view.nodes.length)} match — too many to draw clearly</h2>
      <p>
        {hasStart
          ? "This lineage is large. Show only one direction, or narrow it by tag or dataset."
          : "Pick a starting action to see its lineage, or narrow the graph by tag or dataset. You can also open any action from the sidebar and follow its lineage from there."}
      </p>
      {hasStart ? (
        filters.deps &&
        filters.dependents && (
          <p className="button-row">
            <a className="button" href={graphHref({ ...filters, dependents: false })}>
              Dependencies only (upstream)
            </a>
            <a className="button" href={graphHref({ ...filters, deps: false })}>
              Dependents only (downstream)
            </a>
          </p>
        )
      ) : (
        <ActionPicker
          nodes={nodes}
          label="Start from an action"
          placeholder="Start from an action — type a name"
          onPick={(id) => go({ from: [id] })}
          autoFocus
        />
      )}
      {topTags.length > 0 && filters.tags.length === 0 && (
        <>
          <h3>Browse by tag</h3>
          <ul className="chips">
            {topTags.map(([tag, count]) => (
              <li key={tag}>
                <a className="chip" href={graphHref({ ...filters, tags: [tag] })}>
                  {tag} <span className="subtle">{count}</span>
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
      <p>
        <a href={graphHref({ ...filters, all: true })}>Draw all {formatCount(view.nodes.length)} anyway (may be slow)</a>
      </p>
    </div>
  );
};
