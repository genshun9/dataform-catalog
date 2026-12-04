import { useState } from "react";
import type { CodeTab } from "../utils/code-tabs.js";
import { Code } from "./code.js";

/** 「Copied」と出しておく時間 */
const COPIED_FEEDBACK_MS = 1500;

interface CodeTabsProps {
  tabs: readonly CodeTab[];
}

export const CodeTabs = ({ tabs }: CodeTabsProps) => {
  const [active, setActive] = useState(0);
  const [copied, setCopied] = useState(false);
  const current = tabs[active] ?? tabs[0];
  if (!current) return null;

  const handleCopy = () => {
    void navigator.clipboard.writeText(current.code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), COPIED_FEEDBACK_MS);
    });
  };

  return (
    <div className="code">
      <div className="tabs" role="tablist">
        {tabs.map((tab, i) => (
          <button key={tab.label} role="tab" aria-selected={i === active} onClick={() => setActive(i)}>
            {tab.label}
          </button>
        ))}
        <button className="copy" onClick={handleCopy}>
          <span aria-live="polite">{copied ? "Copied" : "Copy code"}</span>
        </button>
      </div>
      <Code code={current.code} language={current.language} />
    </div>
  );
};
