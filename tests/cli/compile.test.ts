import { describe, expect, it } from "vitest";
import { parseCompiled } from "../../src/cli/compile.js";

describe("parseCompiled", () => {
  const graph = '{\n  "tables": [],\n  "projectConfig": { "defaultDatabase": "p" }\n}';

  it("skips the JSON log line that CLI 2.x prints before the graph", () => {
    const output = `{"level":"INFO","message":"Configuring logger"}\n${graph}\n`;
    expect(parseCompiled(output, "out").projectConfig?.defaultDatabase).toBe("p");
  });

  it("reads a bare graph and tolerates plain-text noise around it", () => {
    expect(parseCompiled(graph, "out").tables).toEqual([]);
    expect(parseCompiled(`Compiling...\n${graph}\nDone.\n`, "out").tables).toEqual([]);
  });

  it("rejects output without a graph instead of returning an empty catalog", () => {
    expect(() => parseCompiled("Compilation timed out", "out")).toThrow(/No JSON/);
    expect(() => parseCompiled('{"level":"INFO"}', "out")).toThrow(/not a compiled Dataform graph/);
  });
});
