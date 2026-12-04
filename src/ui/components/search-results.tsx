import type { SearchField, SearchHit } from "../../core/search.js";
import type { ActionId } from "../../core/types.js";
import { formatCount } from "../utils/format.js";
import { NodeLink } from "./node-link.js";

/** 検索結果を一度に並べる件数。超えた分は件数だけ知らせ、語を足して絞ってもらう */
const MAX_HITS = 50;

const MATCH_LABELS: Record<SearchField, string> = { name: "name", description: "description", column: "columns", tag: "tags", sql: "SQL" };

interface SearchResultsProps {
  hits: readonly SearchHit[];
  currentId: ActionId | undefined;
}

export const SearchResults = ({ hits, currentId }: SearchResultsProps) => (
  <ul className="hits">
    {hits.length === 0 && <li className="empty">No results</li>}
    {hits.slice(0, MAX_HITS).map((hit) => (
      <li key={hit.node.id}>
        <NodeLink node={hit.node} current={hit.node.id === currentId} />
        <span className="hit-meta">
          {hit.node.schema} · matched in {hit.matchedIn.map((f) => MATCH_LABELS[f]).join(", ")}
        </span>
      </li>
    ))}
    {hits.length > MAX_HITS && (
      <li className="empty">
        Showing {MAX_HITS} of {formatCount(hits.length)}. Add a word to narrow the search.
      </li>
    )}
  </ul>
);
