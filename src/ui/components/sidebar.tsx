import { useMemo, useState } from "react";
import { SEARCH_FIELDS, type SearchField, search } from "../../core/search.js";
import { buildTree, datasetPath, filePath, isBuiltInAssertion } from "../../core/tree.js";
import type { ActionId, Catalog } from "../../core/types.js";
import { ActionTree } from "./action-tree.js";
import { SearchResults } from "./search-results.js";

type TreeMode = "files" | "datasets";

const FIELD_LABELS: Record<SearchField, string> = {
  name: "Name",
  description: "Description",
  column: "Columns",
  tag: "Tags",
  sql: "SQL",
};

interface SidebarProps {
  catalog: Catalog;
  currentId: ActionId | undefined;
}

export const Sidebar = ({ catalog, currentId }: SidebarProps) => {
  const [mode, setMode] = useState<TreeMode>("files");
  const [query, setQuery] = useState("");
  const [fields, setFields] = useState<ReadonlySet<SearchField>>(() => new Set(SEARCH_FIELDS));
  const toggleField = (field: SearchField, on: boolean) => {
    const next = new Set(fields);
    if (on) next.add(field);
    else next.delete(field);
    setFields(next);
  };

  const tree = useMemo(() => {
    if (mode === "datasets") return buildTree(catalog.nodes, datasetPath);
    // 自動生成の assertion は親と同じフォルダに長い名前で並び、テーブルを下へ押しやる。ファイルの一覧からは外し、
    // 親アクションのページ（Assertions 欄）と検索、Datasets の一覧から辿ってもらう
    return buildTree(
      catalog.nodes.filter((n) => !isBuiltInAssertion(n)),
      filePath,
    );
  }, [catalog, mode]);
  const hits = useMemo(() => search(query, catalog.nodes, fields), [query, catalog, fields]);

  return (
    <aside className="sidebar">
      <input
        className="search"
        type="search"
        placeholder="Search actions…"
        aria-label="Search actions by name, description, columns, tags or SQL"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {query.trim() ? (
        <>
          <div className="search-fields" role="group" aria-label="Search in">
            <span>Search in:</span>
            {SEARCH_FIELDS.map((field) => (
              <label key={field} className="checkbox">
                <input type="checkbox" checked={fields.has(field)} onChange={(e) => toggleField(field, e.target.checked)} />
                {FIELD_LABELS[field]}
              </label>
            ))}
          </div>
          <SearchResults hits={hits} currentId={currentId} />
        </>
      ) : (
        <>
          <div className="tabs" role="tablist">
            <button role="tab" aria-selected={mode === "files"} onClick={() => setMode("files")}>
              Files
            </button>
            <button role="tab" aria-selected={mode === "datasets"} onClick={() => setMode("datasets")}>
              Datasets
            </button>
          </div>
          <ActionTree dir={tree} currentId={currentId} depth={0} />
        </>
      )}
    </aside>
  );
};
