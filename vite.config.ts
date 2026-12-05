import { appendFileSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import license from "rollup-plugin-license";
import { defineConfig } from "vitest/config";
import { viteSingleFile } from "vite-plugin-singlefile";

const fromRoot = (path: string): string => fileURLToPath(new URL(path, import.meta.url));
const THIRD_PARTY_LICENSES = fromRoot("dist/THIRD-PARTY-LICENSES.txt");

// cytoscape-dagre は dagre と graphlib を自分の配布物に取り込み済みで、依存としては宣言していない。
// そのため自動の一覧には載らないので、手で持っている表記を後ろに足す。
// cytoscape-dagre を上げたら、取り込まれているライブラリが変わっていないか確かめること
const appendBundledLicenses = () => ({
  name: "append-bundled-licenses",
  closeBundle() {
    appendFileSync(THIRD_PARTY_LICENSES, readFileSync(fromRoot("licenses/bundled-by-dependencies.txt")));
  },
});

// UI は JS/CSS をすべてインライン化した HTML 1枚にビルドする。
// CLI の generate がこの HTML のプレースホルダへカタログ JSON を埋め込む。
export default defineConfig({
  root: "src/ui",
  plugins: [
    react(),
    viteSingleFile(),
    // UI の HTML には React や cytoscape などを同梱する。どれも再配布時に著作権表示とライセンス文を
    // 求めるが、圧縮でコメントが落ちるので、同梱した分を1つのファイルに書き出して配布物に入れる
    license({ thirdParty: { output: THIRD_PARTY_LICENSES } }),
    appendBundledLicenses(),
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
