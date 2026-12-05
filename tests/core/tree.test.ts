import { describe, expect, it } from "vitest";
import { buildTree, containsNode, datasetPath, filePath, isBuiltInAssertion } from "../../src/core/tree.js";
import { catalog, node } from "../helpers.js";

describe("buildTree", () => {
  it("groups actions by the directory of their source file", () => {
    const tree = buildTree(catalog.nodes, filePath);
    const definitions = tree.dirs.get("definitions");
    expect([...(definitions?.dirs.keys() ?? [])].sort()).toEqual(["mart", "ops", "sources", "staging"]);
    expect(definitions?.dirs.get("staging")?.nodes.map((n) => n.name)).toEqual(["stg_orders", "stg_users"]);
  });

  it("groups actions by project and dataset", () => {
    const tree = buildTree(catalog.nodes, datasetPath);
    const stg = node("stg_orders");
    expect(tree.dirs.get(stg.database)?.dirs.get(stg.schema)?.nodes.map((n) => n.name)).toContain("stg_orders");
  });
});

describe("isBuiltInAssertion", () => {
  it("is true only for assertions generated from a config block", () => {
    const builtIn = catalog.nodes.filter(isBuiltInAssertion);
    expect(builtIn.length).toBeGreaterThan(0);
    expect(builtIn.every((n) => n.type === "assertion" && n.parent)).toBe(true);
    expect(isBuiltInAssertion(node("fct_orders"))).toBe(false);
  });
});

describe("containsNode", () => {
  const tree = buildTree(catalog.nodes, filePath);

  it("finds an action anywhere below the directory", () => {
    expect(containsNode(tree, node("fct_orders").id)).toBe(true);
    expect(containsNode(tree.dirs.get("definitions")?.dirs.get("staging") ?? tree, node("fct_orders").id)).toBe(false);
    expect(containsNode(tree, undefined)).toBe(false);
  });
});
