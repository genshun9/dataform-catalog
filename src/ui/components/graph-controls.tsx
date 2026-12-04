import type { HideMode } from "../../core/lineage.js";
import type { CatalogNode, NodeIndex } from "../../core/types.js";
import type { GraphView } from "../hooks/use-graph-view.js";
import { TYPE_COLORS, TYPE_LABELS } from "../models/node-type.js";
import { graphHref } from "../router.js";
import { countLabel, formatCount } from "../utils/format.js";
import { ActionPicker } from "./action-picker.js";
import { CheckList } from "./check-list.js";
import { Dropdown } from "./dropdown.js";

const HIDE_SUFFIX: Record<HideMode, string> = { self: "", deps: " + dependencies", dependents: " + dependents" };

const toggled = (current: readonly string[], value: string, on: boolean) => (on ? [...current, value] : current.filter((v) => v !== value));

interface DirectionCheckProps {
  label: string;
  checked: boolean;
  disabled: boolean;
  onChange: (on: boolean) => void;
}

const DirectionCheck = ({ label, checked, disabled, onChange }: DirectionCheckProps) => (
  <label className="checkbox" title={disabled ? "Pick a starting action first" : undefined}>
    <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
    {label}
  </label>
);

interface GraphControlsProps {
  view: GraphView;
  nodes: readonly CatalogNode[];
  byId: NodeIndex;
}

/** リネージページ上部の操作欄。起点、含める方向、表示フィルタ、件数の状況 */
export const GraphControls = ({ view, nodes, byId }: GraphControlsProps) => {
  const { filters, go, from, hasStart, facets, activeTypes, allTypes } = view;
  const byName = ([a]: [string, number], [b]: [string, number]) => a.localeCompare(b);

  return (
    <div className="graph-controls">
      <div className="control-row">
        <span className="control-label">Start from</span>
        {from.map((id) => (
          <span key={id} className="chip removable" title={id}>
            {byId.get(id)?.name}
            <button type="button" aria-label={`Remove ${byId.get(id)?.name}`} onClick={() => go({ from: from.filter((v) => v !== id) })}>
              ×
            </button>
          </span>
        ))}
        <ActionPicker
          nodes={nodes}
          exclude={from}
          label="Add a starting action"
          placeholder={hasStart ? "Add another action…" : "All actions — type a name to start from one"}
          onPick={(id) => go({ from: [...from, id] })}
        />
      </div>
      <div className="control-row">
        <span className="control-label">Include</span>
        <DirectionCheck label="Dependencies (upstream)" checked={filters.deps} disabled={!hasStart} onChange={(deps) => go({ deps })} />
        <DirectionCheck label="Dependents (downstream)" checked={filters.dependents} disabled={!hasStart} onChange={(dependents) => go({ dependents })} />
      </div>
      <div className="control-row">
        <span className="control-label">Filter</span>
        {facets.tagCounts.size > 0 && (
          <Dropdown label={filters.tags.length === 0 ? "Tags" : `Tags: ${filters.tags.length} selected`} active={filters.tags.length > 0}>
            <CheckList
              options={[...facets.tagCounts.entries()].sort(byName).map(([tag, count]) => ({ value: tag, label: tag, text: tag, note: String(count) }))}
              selected={new Set(filters.tags)}
              onToggle={(tag, on) => go({ tags: toggled(filters.tags, tag, on) })}
              onClear={() => go({ tags: [] })}
            />
          </Dropdown>
        )}
        <Dropdown
          label={filters.datasets.length === 0 ? "Datasets" : `Datasets: ${filters.datasets.length} selected`}
          active={filters.datasets.length > 0}
        >
          <CheckList
            options={[...facets.datasetCounts.entries()]
              .sort(byName)
              .map(([key, count]) => ({ value: key, label: view.datasetLabel(key), text: key, note: String(count) }))}
            selected={new Set(filters.datasets)}
            onToggle={(key, on) => go({ datasets: toggled(filters.datasets, key, on) })}
            onClear={() => go({ datasets: [] })}
          />
        </Dropdown>
        <Dropdown label={`Types: ${activeTypes.size} of ${allTypes.length}`} active={filters.types !== null}>
          <CheckList
            options={allTypes.map((type) => ({
              value: type,
              text: TYPE_LABELS[type],
              label: (
                <>
                  <span className="type-dot" style={{ background: TYPE_COLORS[type] }} />
                  {TYPE_LABELS[type]}
                </>
              ),
              ...(type === "assertion" ? { note: "hidden by default" } : {}),
            }))}
            selected={activeTypes}
            onToggle={view.toggleType}
          />
        </Dropdown>
        {filters.hide.length > 0 && (
          <Dropdown label={`Hidden (${filters.hide.length})`} active>
            <button type="button" className="link" onClick={() => go({ hide: [] })}>
              Restore all
            </button>
            {filters.hide.map((spec, i) => (
              <span key={`${spec.id}~${spec.mode}`} className="hidden-item" title={spec.id}>
                {byId.get(spec.id)?.name ?? spec.id}
                {HIDE_SUFFIX[spec.mode]}
                <button type="button" aria-label="Restore" onClick={() => go({ hide: filters.hide.filter((_, j) => j !== i) })}>
                  ×
                </button>
              </span>
            ))}
          </Dropdown>
        )}
        {view.hasConditions && (
          <a className="reset" href={graphHref()}>
            Reset
          </a>
        )}
        <span className="status" aria-live="polite">
          {countLabel(view.nodes.length)} shown
          {view.hiddenByFilters > 0 && ` · ${formatCount(view.hiddenByFilters)} in this lineage hidden by filters`}
          {view.hiddenUnconnected > 0 && (
            <>
              {` · ${formatCount(view.hiddenUnconnected)} unconnected hidden `}
              {/* 件数が増えるので、大規模時の確認をやり直す */}
              <a href={graphHref({ ...filters, unconnected: true, all: false })}>Show</a>
            </>
          )}
          {filters.unconnected && !hasStart && (
            <>
              {" · unconnected shown "}
              <a href={graphHref({ ...filters, unconnected: false })}>Hide</a>
            </>
          )}
        </span>
      </div>
    </div>
  );
};
