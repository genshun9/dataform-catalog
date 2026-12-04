import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { CompiledGraph } from "../core/compiled-graph.js";
import { errorMessage } from "./errors.js";
import { isInside } from "./paths.js";

/**
 * プロジェクトに入っている dataform CLI を優先し、無ければ PATH のものを使う。
 * 自前で @dataform/cli を同梱しないのは、プロジェクトの @dataform/core と
 * バージョンがずれると compile 結果が変わりうるため。
 */
function resolveDataformBin(projectDir: string): string {
  const local = path.join(projectDir, "node_modules", ".bin", process.platform === "win32" ? "dataform.cmd" : "dataform");
  return existsSync(local) ? local : "dataform";
}

interface ProcessResult {
  code: number | null;
  stdout: string;
  stderr: string;
}

/** 外部コマンドを最後まで走らせて出力を集める。終了コードの解釈は呼び出し側に任せる */
function runProcess(bin: string, args: string[], cwd: string): Promise<ProcessResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { cwd, shell: process.platform === "win32" });
    const stdout: Buffer[] = [];
    const stderr: Buffer[] = [];
    child.stdout.on("data", (chunk: Buffer) => stdout.push(chunk));
    child.stderr.on("data", (chunk: Buffer) => stderr.push(chunk));
    child.on("error", reject);
    child.on("close", (code) => {
      resolve({ code, stdout: Buffer.concat(stdout).toString("utf8"), stderr: Buffer.concat(stderr).toString("utf8") });
    });
  });
}

const GRAPH_KEYS = ["tables", "operations", "assertions", "declarations", "projectConfig", "graphErrors"];

/**
 * CLI の出力からコンパイル済みグラフの JSON を取り出す。
 * CLI 2.x は本体の前に `{"level":"INFO",...}` というログ行を出す。これも `{` で始まるので、
 * 「最初の `{` から読む」では壊れる。行頭の `{` を順に試し、グラフのキーを持つものを採る。
 */
export function parseCompiled(text: string, source: string): CompiledGraph {
  const end = text.lastIndexOf("}") + 1;
  let lastError = `No JSON found in ${source}.`;
  for (const match of text.matchAll(/^\s*\{/gm)) {
    try {
      const parsed = JSON.parse(text.slice(match.index, end)) as Record<string, unknown>;
      if (GRAPH_KEYS.some((key) => key in parsed)) return parsed as CompiledGraph;
      lastError = `${source} contains JSON, but not a compiled Dataform graph.`;
    } catch (error) {
      lastError = `Could not parse ${source} as JSON: ${errorMessage(error)}`;
    }
  }
  throw new Error(lastError);
}

/**
 * dataform CLI の compile は既定で約5秒で打ち切られ、数百アクション規模のプロジェクトは
 * それだけで "Compilation timed out" になる。カタログ生成では待てばよいので長めに渡す。
 */
export const DEFAULT_COMPILE_TIMEOUT = "10m";

const CLI_NOT_FOUND =
  "dataform CLI not found. Install it with `npm i -g @dataform/cli`, or pass the result of " +
  "`dataform compile --json > compiled.json` with --input.";

export async function compileProject(projectDir: string, timeout: string): Promise<CompiledGraph> {
  const args = ["compile", "--json", "--timeout", timeout];
  const { code, stdout, stderr } = await runProcess(resolveDataformBin(projectDir), args, projectDir).catch((error: unknown) => {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") throw new Error(CLI_NOT_FOUND);
    throw error;
  });
  const source = "the output of dataform compile";
  if (code === 0) return parseCompiled(stdout, source);
  // compile エラー（参照の解決失敗など）があると exit 1 になるが、グラフの JSON は stdout に
  // 全量出る。エラーは JSON 内の graphErrors にも入るので、グラフが読めるなら続行して
  // カタログ側でエラーを見せる。壊れかけのプロジェクトこそリネージを見たい場面が多い。
  try {
    return parseCompiled(stdout, source);
  } catch {
    throw new Error(`dataform compile failed (exit ${code})\n${stderr.trim() || stdout.trim()}`);
  }
}

export async function readCompiledFile(file: string): Promise<CompiledGraph> {
  return parseCompiled(await readFile(file, "utf8"), file);
}

/** compile 結果が参照するソースファイルを読む。読めないものは黙って飛ばす（--input 単体利用のため） */
export async function readSourceFiles(projectDir: string, fileNames: Iterable<string>): Promise<Record<string, string>> {
  const files: Record<string, string> = {};
  const root = path.resolve(projectDir);
  for (const fileName of new Set(fileNames)) {
    if (!fileName) continue;
    const full = path.resolve(root, fileName);
    if (!isInside(root, full)) continue;
    try {
      files[fileName] = await readFile(full, "utf8");
    } catch {
      // ソースが無くてもカタログは作れる
    }
  }
  return files;
}
