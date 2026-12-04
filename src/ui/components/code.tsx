import hljs from "highlight.js/lib/core";
import javascript from "highlight.js/lib/languages/javascript";
import sql from "highlight.js/lib/languages/sql";
import { useMemo } from "react";
import type { CodeLanguage } from "../utils/code-tabs.js";

hljs.registerLanguage("sql", sql);
hljs.registerLanguage("javascript", javascript);

/** これより長いコードは色付けしない。数 MB の生成 SQL で画面が固まるのを避ける */
const MAX_HIGHLIGHT_LENGTH = 300_000;

interface CodeProps {
  code: string;
  language: CodeLanguage;
}

export const Code = ({ code, language }: CodeProps) => {
  const html = useMemo(
    () => (code.length > MAX_HIGHLIGHT_LENGTH ? null : hljs.highlight(code, { language }).value),
    [code, language],
  );
  return <pre>{html === null ? <code>{code}</code> : <code dangerouslySetInnerHTML={{ __html: html }} />}</pre>;
};
