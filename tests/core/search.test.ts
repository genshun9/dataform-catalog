import { describe, expect, it } from "vitest";
import { matchActions, search } from "../../src/core/search.js";
import { catalog, node } from "../helpers.js";

describe("search", () => {
  it("ranks name matches above column, description and SQL matches", () => {
    const hits = search("orders", catalog.nodes).map((h) => h.node.name);
    expect(hits[0]).toBe("orders");
    expect(hits.indexOf("stg_orders")).toBeLessThan(hits.indexOf("grant_access"));
  });

  it("requires every term to match and reports where", () => {
    expect(search("nested", catalog.nodes).map((h) => [h.node.name, h.matchedIn])).toEqual([["stg_orders", ["column"]]]);
    expect(search("orders email", catalog.nodes).map((h) => h.node.name)).toEqual(["fct_orders"]);
    expect(search("   ", catalog.nodes)).toEqual([]);
  });

  it("ranks a name match above an assertion that mentions the word everywhere", () => {
    const ranked = search("fct_orders", catalog.nodes).map((h) => h.node.name);
    expect(ranked[0]).toBe("fct_orders");
    expect(ranked.indexOf("mart_fct_orders_assertions_uniqueKey_0")).toBeGreaterThan(ranked.indexOf("fct_orders"));
  });

  it("ignores matches in fields that are switched off", () => {
    expect(search("nested", catalog.nodes, new Set(["name", "sql"]))).toEqual([]);
    expect(search("orders", catalog.nodes, new Set(["tag"])).every((h) => h.matchedIn.join() === "tag")).toBe(true);
  });
});

describe("matchActions", () => {
  const pick = (query: string, exclude: string[] = [], limit = 12) => matchActions(catalog.nodes, query, exclude, limit).map((n) => n.name);

  it("lists names starting with the term before names that only contain it", () => {
    expect(pick("orders")).toEqual(["orders", "mart_fct_orders_assertions_uniqueKey_0", "fct_orders", "stg_orders"]);
  });

  it("also matches the dataset part of the id", () => {
    expect(pick("staging.")).toEqual(["stg_orders", "stg_users"]);
  });

  it("leaves out excluded actions and returns nothing for a blank query", () => {
    expect(pick("stg", [node("stg_orders").id])).toEqual(["stg_users"]);
    expect(pick("  ")).toEqual([]);
  });

  it("stops at the limit", () => {
    expect(pick("s", [], 2)).toHaveLength(2);
  });
});
