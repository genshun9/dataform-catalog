import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseGenerateArgs, parseServeArgs } from "../../src/cli/args.js";

describe("parseGenerateArgs", () => {
  it("defaults the output to a folder inside the project and the name to the project folder", () => {
    const options = parseGenerateArgs(["-p", "some/project"]);
    expect(options.projectDir).toBe(path.resolve("some/project"));
    expect(options.outputDir).toBe(path.resolve("some/project/dataform-catalog"));
    expect(options.projectName).toBe("project");
    expect(options.inputFile).toBeUndefined();
    expect(options.embedSource).toBe(true);
  });

  it("takes explicit values over the defaults", () => {
    const options = parseGenerateArgs(["-o", "out", "-i", "compiled.json", "-n", "demo", "--timeout", "30s", "--no-source"]);
    expect(options.outputDir).toBe(path.resolve("out"));
    expect(options.inputFile).toBe(path.resolve("compiled.json"));
    expect(options.projectName).toBe("demo");
    expect(options.timeout).toBe("30s");
    expect(options.embedSource).toBe(false);
  });
});

describe("parseServeArgs", () => {
  it("parses the port and the open flag", () => {
    expect(parseServeArgs(["--port", "9000", "--no-open"])).toEqual({ dir: path.resolve("dataform-catalog"), port: 9000, open: false });
  });

  it("finds the folder that generate wrote for the same --project", () => {
    expect(parseServeArgs(["-p", "some/project"]).dir).toBe(parseGenerateArgs(["-p", "some/project"]).outputDir);
    expect(parseServeArgs(["-p", "some/project", "-d", "elsewhere"]).dir).toBe(path.resolve("elsewhere"));
  });

  it("rejects a port that is not a valid number", () => {
    expect(() => parseServeArgs(["--port", "abc"])).toThrow(/Invalid --port/);
    expect(() => parseServeArgs(["--port", "70000"])).toThrow(/Invalid --port/);
  });
});
