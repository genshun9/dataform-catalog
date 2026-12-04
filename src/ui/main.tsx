import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import type { CompiledGraph } from "../core/compiled-graph.js";
import type { Catalog } from "../core/types.js";
import { App } from "./app.js";
import "./styles.css";

async function loadCatalog(): Promise<Catalog> {
  const embedded = document.getElementById("catalog-data")?.textContent?.trim() ?? "";
  // generate 済みの HTML では JSON が埋まっている。
  if (embedded.startsWith("{")) return JSON.parse(embedded) as Catalog;
  // vite dev ではプレースホルダのままなので、テスト用フィクスチャをその場で正規化して表示する。
  // 本番ビルドではこの分岐ごと消えるので、フィクスチャは配布物に入らない。
  if (import.meta.env.DEV) {
    const [{ normalize }, fixture] = await Promise.all([
      import("../core/normalize.js"),
      import("../../tests/fixtures/compiled.json"),
    ]);
    return normalize(fixture.default as CompiledGraph, { projectName: "dev fixture", generatedAt: new Date().toISOString() });
  }
  throw new Error("No catalog data. Run `dataform-catalog generate`.");
}

const root = createRoot(document.getElementById("root") as HTMLElement);

loadCatalog().then(
  (catalog) => {
    document.title = `${catalog.projectName} — Dataform Catalog`;
    root.render(
      <StrictMode>
        <App catalog={catalog} />
      </StrictMode>,
    );
  },
  (error: unknown) => root.render(<p className="fatal">{error instanceof Error ? error.message : String(error)}</p>),
);
