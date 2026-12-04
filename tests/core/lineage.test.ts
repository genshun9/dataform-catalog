import { describe, expect, it } from "vitest";
import { type LineageQuery, selectLineage, traverse } from "../../src/core/lineage.js";
import { NODE_TYPES, type NodeType } from "../../src/core/types.js";
import { catalog, names, node } from "../helpers.js";

describe("lineage", () => {
  const byId = new Map(catalog.nodes.map((n) => [n.id, n]));
  const withoutAssertions = NODE_TYPES.filter((t) => t !== "assertion");
  const run = (query: Partial<LineageQuery>) =>
    selectLineage(catalog.nodes, {
      from: [],
      deps: "all",
      dependents: "all",
      types: new Set(withoutAssertions),
      tags: [],
      datasets: [],
      hide: [],
      unconnected: false,
      ...query,
    });
  const shown = (query: Partial<LineageQuery>) => names(run(query).nodes.map((n) => n.id));

  it("walks dependencies and dependents up to the given depth", () => {
    const fct = node("fct_orders").id;
    expect(names(traverse([fct], "dependsOn", "all", byId))).toEqual(["orders", "stg_orders", "stg_users", "users"]);
    expect(names(traverse([fct], "dependsOn", 1, byId))).toEqual(["stg_orders", "stg_users"]);
    expect(names(traverse([fct], "dependsOn", 0, byId))).toEqual([]);
    expect(names(traverse([node("orders").id], "dependents", 1, byId))).toEqual(["stg_orders"]);
  });

  it("starts from the given actions in the chosen directions", () => {
    const from = [node("stg_orders").id];
    expect(shown({ from })).toEqual(["fct_orders", "grant_access", "orders", "rpt_daily_sales", "stg_orders"]);
    expect(shown({ from, dependents: 0 })).toEqual(["orders", "stg_orders"]);
    expect(shown({ from, deps: 0, dependents: 1 })).toEqual(["fct_orders", "stg_orders"]);
    expect(shown({ from, deps: 0, dependents: 0 })).toEqual(["stg_orders"]);
  });

  it("walks through actions that the filters do not show", () => {
    // fct_orders（incremental）を表示から外しても、その先の rpt_daily_sales まで辿れている
    const result = run({ from: [node("stg_orders").id], deps: 0, types: new Set<NodeType>(["view", "table"]) });
    expect(names(result.nodes.map((n) => n.id))).toEqual(["rpt_daily_sales", "stg_orders"]);
    expect(result.hiddenByFilters).toBe(2);
  });

  it("filters by tag and dataset without dropping actions whose neighbours are filtered out", () => {
    expect(shown({ tags: ["daily"] })).toEqual(["fct_orders", "stg_orders"]);
    expect(shown({ datasets: ["demo-project.raw"] })).toEqual(["orders", "users"]);
    expect(shown({ tags: ["daily"], datasets: ["demo-project.mart"] })).toEqual(["fct_orders"]);
  });

  it("hides an action alone or together with one side of its lineage", () => {
    const stg = node("stg_orders").id;
    expect(shown({ hide: [{ id: stg, mode: "self" }] })).not.toContain("stg_orders");
    expect(shown({ hide: [{ id: stg, mode: "deps" }] })).toEqual(["fct_orders", "grant_access", "rpt_daily_sales", "stg_users", "users"]);
    expect(shown({ hide: [{ id: stg, mode: "dependents" }] })).toEqual(["orders", "stg_users", "users"]);
  });

  it("hides actions that are unconnected in the whole project, unless asked or started from", () => {
    const lonely = { ...node("users"), id: "demo-project.raw.lonely", name: "lonely", dependents: [] };
    const all = [...catalog.nodes, lonely];
    const query: LineageQuery = {
      from: [],
      deps: "all",
      dependents: "all",
      types: new Set(withoutAssertions),
      tags: [],
      datasets: [],
      hide: [],
      unconnected: false,
    };
    const hidden = selectLineage(all, query);
    expect(hidden.hiddenUnconnected).toBe(1);
    expect(hidden.nodes.map((n) => n.name)).not.toContain("lonely");
    expect(selectLineage(all, { ...query, unconnected: true }).nodes.map((n) => n.name)).toContain("lonely");
    expect(selectLineage(all, { ...query, from: [lonely.id], unconnected: false }).nodes.map((n) => n.name)).toEqual(["lonely"]);
  });
});
