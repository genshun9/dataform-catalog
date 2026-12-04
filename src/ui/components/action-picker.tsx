import { type KeyboardEvent, useId, useMemo, useState } from "react";
import { matchActions } from "../../core/search.js";
import type { ActionId, CatalogNode } from "../../core/types.js";
import { TypeBadge } from "./type-badge.js";

const MAX_OPTIONS = 12;
// 既定値を毎回新しい配列にすると、候補の計算が再レンダーのたびにやり直しになる
const NO_EXCLUDE: readonly ActionId[] = [];

interface ActionPickerProps {
  nodes: readonly CatalogNode[];
  /** すでに選んであるもの。候補から外す */
  exclude?: readonly ActionId[];
  placeholder: string;
  label: string;
  onPick: (id: ActionId) => void;
  autoFocus?: boolean;
}

/** 名前の一部を打ってアクションを1つ選ぶ入力。リネージの起点選びに使う */
export const ActionPicker = ({ nodes, exclude = NO_EXCLUDE, placeholder, label, onPick, autoFocus = false }: ActionPickerProps) => {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();

  const options = useMemo(() => matchActions(nodes, query, exclude, MAX_OPTIONS), [nodes, query, exclude]);

  const pick = (node: CatalogNode | undefined) => {
    if (!node) return;
    setQuery("");
    setOpen(false);
    onPick(node.id);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, options.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      pick(options[active]);
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  };

  const showList = open && query.trim() !== "";
  return (
    <div className="picker">
      <input
        role="combobox"
        aria-label={label}
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && options[active] ? `${listId}-${active}` : undefined}
        placeholder={placeholder}
        value={query}
        spellCheck={false}
        autoFocus={autoFocus}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        // 候補のクリックより先に閉じないよう、候補側は onMouseDown で確定する
        onBlur={() => setOpen(false)}
        onKeyDown={handleKeyDown}
      />
      {showList && (
        <ul className="picker-list" id={listId} role="listbox">
          {options.length === 0 && <li className="picker-empty">No action matches “{query.trim()}”.</li>}
          {options.map((node, i) => (
            <li
              key={node.id}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(node);
              }}
            >
              <TypeBadge type={node.type} compact />
              <span className="picker-name">{node.name}</span>
              <span className="subtle">{node.schema}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
