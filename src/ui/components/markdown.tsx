import MarkdownIt from "markdown-it";
import { useMemo } from "react";

// html: false で、説明文に書かれた生の HTML はタグとして描画せず文字のまま出す。
// 生成物は他人に渡されうるので、sqlx に書かれた文字列をそのまま DOM に入れない。
// breaks: true は、config の description が改行で段落を区切って書かれることが多いため。
const md = new MarkdownIt({ html: false, linkify: true, breaks: true });

const renderLink = md.renderer.rules.link_open ?? ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));
md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
  tokens[idx]?.attrSet("target", "_blank");
  tokens[idx]?.attrSet("rel", "noopener noreferrer");
  return renderLink(tokens, idx, options, env, self);
};

interface MarkdownProps {
  text: string;
  className?: string;
}

export const Markdown = ({ text, className = "" }: MarkdownProps) => {
  const html = useMemo(() => md.render(text), [text]);
  return <div className={`markdown ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
};
