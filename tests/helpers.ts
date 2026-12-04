import { readFileSync } from "node:fs";
import type { CompiledGraph } from "../src/core/compiled-graph.js";
import { normalize } from "../src/core/normalize.js";
import type { ActionId, CatalogNode } from "../src/core/types.js";

export const compiled = JSON.parse(readFileSync(new URL("./fixtures/compiled.json", import.meta.url), "utf8")) as CompiledGraph;
export const catalog = normalize(compiled, { projectName: "demo", generatedAt: "2026-01-01T00:00:00.000Z" });

/** フィクスチャのアクションを名前で引く */
export const node = (name: string): CatalogNode => {
  const found = catalog.nodes.find((n) => n.name === name);
  if (!found) throw new Error(`fixture has no node ${name}`);
  return found;
};

/** id の並びを、比較しやすい名前の昇順にする */
export const names = (ids: Iterable<ActionId>) => [...ids].map((id) => id.split(".").pop()).sort();
