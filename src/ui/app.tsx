import { useMemo } from "react";
import type { Catalog, NodeIndex } from "../core/types.js";
import { Sidebar } from "./components/sidebar.js";
import { useRoute } from "./hooks/use-route.js";
import { GraphPage } from "./pages/graph-page.js";
import { NodePage } from "./pages/node-page.js";
import { OverviewPage } from "./pages/overview-page.js";
import { graphHref } from "./router.js";

interface AppProps {
  catalog: Catalog;
}

export const App = ({ catalog }: AppProps) => {
  const route = useRoute();
  const byId: NodeIndex = useMemo(() => new Map(catalog.nodes.map((n) => [n.id, n])), [catalog]);
  const current = route.page === "node" ? byId.get(route.id) : undefined;

  return (
    <div className="layout">
      <header className="topbar">
        <a className="brand" href="#/">
          {catalog.projectName}
        </a>
        <nav>
          <a href="#/" aria-current={route.page === "overview" ? "page" : undefined}>
            Overview
          </a>
          <a href={graphHref()} aria-current={route.page === "graph" ? "page" : undefined}>
            Lineage
          </a>
        </nav>
        <span className="meta">
          {catalog.dataformCoreVersion && `Dataform core ${catalog.dataformCoreVersion} · `}
          Generated{" "}
          <time dateTime={catalog.generatedAt}>
            {new Date(catalog.generatedAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}
          </time>
        </span>
      </header>
      <Sidebar catalog={catalog} currentId={current?.id} />
      <main className="content">
        {route.page === "overview" && <OverviewPage catalog={catalog} />}
        {route.page === "node" &&
          (current ? (
            <NodePage key={current.id} node={current} catalog={catalog} byId={byId} />
          ) : (
            <p className="empty">
              No action named “{route.id}” in this catalog. <a href="#/">Back to overview</a>
            </p>
          ))}
        {route.page === "graph" && <GraphPage catalog={catalog} route={route} byId={byId} />}
      </main>
    </div>
  );
};
