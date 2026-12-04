import { describe, expect, it } from "vitest";
import { normalize, parseColumnTests } from "../../src/core/normalize.js";
import { catalog, names, node } from "../helpers.js";

describe("normalize", () => {
  it("maps every action kind to a typed node", () => {
    expect(Object.fromEntries(catalog.nodes.map((n) => [n.name, n.type]))).toEqual({
      orders: "declaration",
      users: "declaration",
      stg_orders: "view",
      stg_users: "view",
      fct_orders: "incremental",
      rpt_daily_sales: "table",
      grant_access: "operation",
      mart_fct_orders_assertions_uniqueKey_0: "assertion",
    });
  });

  it("builds reverse edges and attaches assertions to the action they check", () => {
    const fct = node("fct_orders");
    expect(names(fct.dependsOn)).toEqual(["stg_orders", "stg_users"]);
    expect(names(fct.dependents)).toEqual(["grant_access", "mart_fct_orders_assertions_uniqueKey_0", "rpt_daily_sales"]);
    expect(names(fct.assertions)).toEqual(["mart_fct_orders_assertions_uniqueKey_0"]);
    expect(node("mart_fct_orders_assertions_uniqueKey_0").parent).toBe(fct.id);
  });

  it("keeps table metadata, joining nested column paths and multi-statement operations", () => {
    expect(node("stg_orders").columns).toEqual([
      { name: "order_id", description: "Primary key" },
      { name: "user.id", description: "Nested user id" },
    ]);
    const fct = node("fct_orders");
    expect(fct.partitionBy).toBe("DATE(created_at)");
    expect(fct.clusterBy).toEqual(["user_id"]);
    expect(fct.incrementalSql).toContain("CURRENT_DATE()");
    expect(node("rpt_daily_sales").disabled).toBe(true);
    expect(node("grant_access").compiledSql).toContain(";\n\nSELECT 1");
  });

  it("adds a placeholder for a dependency missing from the graph instead of dropping the edge", () => {
    const broken = normalize(
      {
        tables: [
          {
            type: "table",
            target: { database: "p", schema: "s", name: "child" },
            dependencyTargets: [{ database: "p", schema: "s", name: "ghost" }],
          },
        ],
      },
      { projectName: "x", generatedAt: "" },
    );
    const ghost = broken.nodes.find((n) => n.name === "ghost");
    expect(ghost?.type).toBe("unknown");
    expect(ghost?.dependents).toEqual(["p.s.child"]);
  });
});

describe("normalize graph errors", () => {
  it("collapses errors repeated once per reference into one entry per file and message", () => {
    const withErrors = normalize(
      {
        graphErrors: {
          compilationErrors: [
            { fileName: "a.sqlx", message: "Could not resolve x" },
            { fileName: "a.sqlx", message: "Could not resolve x" },
            { fileName: "b.sqlx", message: "Could not resolve x" },
          ],
        },
      },
      { projectName: "x", generatedAt: "" },
    );
    expect(withErrors.graphErrors).toEqual(["a.sqlx: Could not resolve x", "b.sqlx: Could not resolve x"]);
  });
});

// SQL の形は @dataform/core 2.4.2 と 3.0.0 の CompilationSql が生成するもの（両者で同一）

describe("column tests from built-in assertions", () => {
  const rowConditions = (conditions: string[]) =>
    conditions.map((c) => `\nSELECT\n  '${c}' AS failing_row_condition,\n  *\nFROM \`p.s.t\`\nWHERE NOT (${c})\n`).join("UNION ALL");
  const uniqueKey = (columns: string) =>
    `\nSELECT\n  *\nFROM (\n  SELECT\n    ${columns},\n    COUNT(1) AS index_row_count\n  FROM \`p.s.t\`\n  GROUP BY ${columns}\n  ) AS data\nWHERE index_row_count > 1\n`;

  it("reads nonNull columns and ignores free-form row conditions", () => {
    expect(parseColumnTests(rowConditions(["order_id IS NOT NULL", "amount >= 0", "user_id IS NOT NULL"]))).toEqual([
      { column: "order_id", label: "not null" },
      { column: "user_id", label: "not null" },
    ]);
  });

  it("reads single and composite unique keys", () => {
    expect(parseColumnTests(uniqueKey("order_id"))).toEqual([{ column: "order_id", label: "unique" }]);
    expect(parseColumnTests(uniqueKey("order_id, line_no"))).toEqual([
      { column: "order_id", label: "unique (order_id, line_no)" },
      { column: "line_no", label: "unique (order_id, line_no)" },
    ]);
  });

  it("returns nothing for hand-written assertion SQL", () => {
    expect(parseColumnTests("SELECT order_id FROM t GROUP BY order_id HAVING COUNT(*) > 1")).toEqual([]);
  });

  it("attaches the test to the parent's column", () => {
    const column = node("fct_orders").columns.find((c) => c.name === "order_id");
    expect(column?.tests).toEqual([{ label: "unique", assertion: node("mart_fct_orders_assertions_uniqueKey_0").id }]);
  });
});
