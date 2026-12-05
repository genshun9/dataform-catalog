import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import license from "rollup-plugin-license";
import { defineConfig } from "vitest/config";
import { viteSingleFile } from "vite-plugin-singlefile";

// UI は JS/CSS をすべてインライン化した HTML 1枚にビルドする。
// CLI の generate がこの HTML のプレースホルダへカタログ JSON を埋め込む。
export default defineConfig({
  root: "src/ui",
  plugins: [
    react(),
    viteSingleFile(),
    // UI の HTML には React や cytoscape などを同梱する。どれも再配布時に著作権表示とライセンス文を
    // 求めるが、圧縮でコメントが落ちるので、同梱した分を1つのファイルに書き出して配布物に入れる
    license({ thirdParty: { output: fileURLToPath(new URL("dist/THIRD-PARTY-LICENSES.txt", import.meta.url)) } }),
  ],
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
