import { useEffect } from "react";

/** active の間だけ、Esc キーで onEscape を呼ぶ */
export const useEscapeKey = (active: boolean, onEscape: () => void): void => {
  useEffect(() => {
    if (!active) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onEscape();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
    // onEscape は毎レンダー作り直されるが、呼ぶ内容は active が同じ間は変わらない
  }, [active]);
};
