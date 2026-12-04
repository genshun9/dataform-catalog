import { type ReactNode, useState } from "react";

export interface CheckListOption {
  value: string;
  label: ReactNode;
  /** 絞り込み欄で照合する文字列 */
  text: string;
  note?: string;
}

/** これより選択肢が多いときだけ、絞り込み欄を出す */
const FILTERABLE_FROM = 12;

interface CheckListProps {
  options: readonly CheckListOption[];
  selected: ReadonlySet<string>;
  onToggle: (value: string, on: boolean) => void;
  /** 渡すと、選択があるときに全解除のボタンを出す */
  onClear?: () => void;
}

/** 複数選択のチェックボックス一覧。Dropdown の中身として使う */
export const CheckList = ({ options, selected, onToggle, onClear }: CheckListProps) => {
  const [filter, setFilter] = useState("");
  const term = filter.trim().toLowerCase();
  const visible = term ? options.filter((o) => o.text.toLowerCase().includes(term)) : options;
  return (
    <>
      {options.length > FILTERABLE_FROM && (
        <input className="dropdown-filter" aria-label="Filter options" placeholder="Filter…" value={filter} onChange={(e) => setFilter(e.target.value)} />
      )}
      {onClear && selected.size > 0 && (
        <button type="button" className="link" onClick={onClear}>
          Clear
        </button>
      )}
      {visible.map((option) => (
        <label key={option.value} className="checkbox">
          <input type="checkbox" checked={selected.has(option.value)} onChange={(e) => onToggle(option.value, e.target.checked)} />
          {option.label}
          {option.note && <span className="subtle">{option.note}</span>}
        </label>
      ))}
      {visible.length === 0 && <span className="subtle">No match.</span>}
    </>
  );
};
