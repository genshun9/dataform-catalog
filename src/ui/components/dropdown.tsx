import { type ReactNode, useEffect, useRef, useState } from "react";
import { useEscapeKey } from "../hooks/use-escape-key.js";

interface DropdownProps {
  label: string;
  /** 既定から変えてあることをボタンの見た目で示す */
  active?: boolean;
  children: ReactNode;
}

/** ボタンを押すと下にパネルが開く。外側のクリックと Esc で閉じる */
export const Dropdown = ({ label, active = false, children }: DropdownProps) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);
  useEscapeKey(open, () => setOpen(false));

  return (
    <div className="dropdown" ref={ref}>
      <button type="button" className={active ? "active" : ""} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {label} <span aria-hidden="true">▾</span>
      </button>
      {open && <div className="dropdown-menu">{children}</div>}
    </div>
  );
};
