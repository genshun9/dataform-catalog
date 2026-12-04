import type { Catalog, NodeIndex } from "../../core/types.js";
import { EmptyGraphMessage } from "../components/empty-graph-message.js";
import { GraphControls } from "../components/graph-controls.js";
import { LargeGraphGuard } from "../components/large-graph-guard.js";
import { LineageGraph } from "../components/lineage-graph.js";
import { type GraphRoute, useGraphView } from "../hooks/use-graph-view.js";
import { nodeActions } from "../utils/node-actions.js";

interface GraphPageProps {
  catalog: Catalog;
  route: GraphRoute;
  byId: NodeIndex;
}

export const GraphPage = ({ catalog, route, byId }: GraphPageProps) => {
  const view = useGraphView(catalog, route, byId);

  const body = () => {
    if (view.nodes.length === 0) return <EmptyGraphMessage view={view} byId={byId} />;
    if (view.tooLarge) return <LargeGraphGuard view={view} nodes={catalog.nodes} />;
    return <LineageGraph nodes={view.nodes} height="100%" mode="full" actions={(node) => nodeActions(view.filters, node)} />;
  };

  return (
    <div className="graph-page">
      <GraphControls view={view} nodes={catalog.nodes} byId={byId} />
      {body()}
    </div>
  );
};
