import { describe, expect, it } from "vitest";
import { catalogFacets, documentationCoverage } from "../../src/core/facets.js";
import { catalog } from "../helpers.js";

describe("catalogFacets", () => {
  const facets = catalogFacets(catalog.nodes);

  it("counts actions by type, tag and dataset", () => {
    expect(facets.typeCounts.get("view")).toBe(2);
    expect(facets.typeCounts.get("declaration")).toBe(2);
    expect(facets.tagCounts.get("daily")).toBe(2);
    expect(facets.tagCounts.get("mart")).toBe(2);
    expect([...facets.datasetCounts.keys()].every((key) => key.split(".").length === 2)).toBe(true);
  });

  it("reports whether everything lives in one BigQuery project", () => {
    expect(facets.singleDatabase).toBe(new Set(catalog.nodes.map((n) => n.database)).size <= 1);
  });
});

describe("documentationCoverage", () => {
  it("counts only tables, views and operations", () => {
    // 対象は stg_orders / stg_users / fct_orders / rpt_daily_sales / grant_access。declaration と assertion は数えない
    expect(documentationCoverage(catalog.nodes)).toEqual({ documented: 3, total: 5 });
  });
});
