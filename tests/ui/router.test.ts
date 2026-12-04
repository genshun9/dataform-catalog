import { describe, expect, it } from "vitest";
import { DEFAULT_FILTERS, type GraphFilters, graphHref, hasConditions, nodeHref, parseRoute } from "../../src/ui/router.js";

describe("router", () => {
  it("round-trips every graph filter through the URL", () => {
    const filters: GraphFilters = {
      from: ["p.mart.fct_orders", "p.staging.stg_orders"],
      deps: false,
      dependents: true,
      types: ["table", "view"],
      tags: ["daily", "type:assertion"],
      datasets: ["p.mart"],
      hide: [
        { id: "p.raw.orders", mode: "self" },
        { id: "p.raw.users", mode: "deps" },
        { id: "p.mart.rpt", mode: "dependents" },
      ],
      unconnected: true,
      all: true,
    };
    expect(parseRoute(graphHref(filters))).toEqual({ page: "graph", ...filters });
  });

  it("does not throw on a malformed escape in the hash", () => {
    expect(parseRoute("#/node/%E0%A4%A")).toEqual({ page: "node", id: "%E0%A4%A" });
  });

  it("keeps the default graph URL free of parameters", () => {
    expect(graphHref(DEFAULT_FILTERS)).toBe("#/graph");
    expect(parseRoute("#/graph")).toEqual({ page: "graph", ...DEFAULT_FILTERS });
  });

  it("drops the direction when there is no starting action", () => {
    expect(graphHref({ ...DEFAULT_FILTERS, deps: false })).toBe("#/graph");
  });

  it("does not count the large-graph confirmation as a condition", () => {
    expect(hasConditions({ ...DEFAULT_FILTERS, all: true })).toBe(false);
    expect(hasConditions({ ...DEFAULT_FILTERS, tags: ["daily"] })).toBe(true);
  });

  it("round-trips action ids with non-ASCII names", () => {
    const id = "p.mart.月次_予算実績";
    expect(parseRoute(nodeHref(id))).toEqual({ page: "node", id });
    expect(parseRoute("#/nowhere")).toEqual({ page: "overview" });
  });
});
