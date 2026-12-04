import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { viteSingleFile } from "vite-plugin-singlefile";

// UI は JS/CSS をすべてインライン化した HTML 1枚にビルドする。
// CLI の generate がこの HTML のプレースホルダへカタログ JSON を埋め込む。
export default defineConfig({
  root: "src/ui",
  plugins: [react(), viteSingleFile()],
  // root が src/ui なので、その外にある src/core と tests/fixtures を dev サーバから読めるようにする
  server: { fs: { allow: ["../.."] } },
  build: {
    outDir: "../../dist/ui",
    emptyOutDir: true,
  },
  test: {
    root: ".",
    include: ["tests/**/*.test.ts"],
  },
});
