import { useMemo } from "react";
import { catalogFacets, documentationCoverage } from "../../core/facets.js";
import { type Catalog, NODE_TYPES } from "../../core/types.js";
import { TypeBadge } from "../components/type-badge.js";
import { graphHref } from "../router.js";
import { formatCount } from "../utils/format.js";

interface OverviewPageProps {
  catalog: Catalog;
}

export const OverviewPage = ({ catalog }: OverviewPageProps) => {
  const { typeCounts, tagCounts } = useMemo(() => catalogFacets(catalog.nodes), [catalog]);
  const coverage = useMemo(() => documentationCoverage(catalog.nodes), [catalog]);

  return (
    <article className="page">
      <h1>{catalog.projectName}</h1>
      <p className="subtle">
        Default project and dataset: <code>{[catalog.defaultDatabase, catalog.defaultSchema].filter(Boolean).join(".")}</code>
      </p>

      {catalog.graphErrors.length > 0 && (
        <section className="errors">
          <h2>Compilation errors</h2>
          <ul>
            {catalog.graphErrors.map((message, i) => (
              <li key={i}>{message}</li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2>Actions</h2>
        <ul className="stats">
          {NODE_TYPES.filter((type) => typeCounts.has(type)).map((type) => (
            <li key={type}>
              <strong>{formatCount(typeCounts.get(type) ?? 0)}</strong>
              <TypeBadge type={type} />
            </li>
          ))}
        </ul>
        <p className="subtle">
          {coverage.documented} of {coverage.total} tables, views and operations have a description.
        </p>
      </section>

      {tagCounts.size > 0 && (
        <section>
          <h2>Tags</h2>
          <ul className="chips">
            {[...tagCounts.entries()]
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([tag, count]) => (
                <li key={tag}>
                  <a className="chip" href={graphHref({ tags: [tag] })} title={`Show lineage of actions tagged ${tag}`}>
                    {tag} <span className="subtle">{count}</span>
                  </a>
                </li>
              ))}
          </ul>
        </section>
      )}
    </article>
  );
};
