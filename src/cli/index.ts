#!/usr/bin/env node
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { allActions } from "../core/compiled-graph.js";
import { normalize } from "../core/normalize.js";
import { type GenerateOptions, HELP, parseGenerateArgs, parseServeArgs } from "./args.js";
import { compileProject, readCompiledFile, readSourceFiles } from "./compile.js";
import { errorMessage } from "./errors.js";
import { loadTemplate, renderHtml } from "./render.js";
import { serve } from "./serve.js";

async function generate(options: GenerateOptions): Promise<void> {
  const compiled = options.inputFile
    ? await readCompiledFile(options.inputFile)
    : await compileProject(options.projectDir, options.timeout);
  const fileNames = allActions(compiled).map((action) => action.fileName ?? "");
  const files = options.embedSource ? await readSourceFiles(options.projectDir, fileNames) : {};

  const catalog = normalize(compiled, {
    projectName: options.projectName,
    generatedAt: new Date().toISOString(),
    files,
  });

  const html = renderHtml(await loadTemplate(), catalog);
  await mkdir(options.outputDir, { recursive: true });
  const outputFile = path.join(options.outputDir, "index.html");
  await writeFile(outputFile, html);

  console.log(`${catalog.nodes.length} actions -> ${outputFile}`);
  if (catalog.graphErrors.length > 0) {
    console.warn(`dataform compile reported ${catalog.graphErrors.length} error(s). The catalog may be incomplete.`);
  }
}

async function main(): Promise<void> {
  const [command, ...rest] = process.argv.slice(2);
  switch (command) {
    case "generate":
      await generate(parseGenerateArgs(rest));
      break;
    case "serve":
      serve(parseServeArgs(rest));
      break;
    case undefined:
    case "help":
    case "-h":
    case "--help":
      console.log(HELP);
      break;
    default:
      console.error(`Unknown command: ${command}\n\n${HELP}`);
      process.exitCode = 1;
  }
}

main().catch((error: unknown) => {
  console.error(errorMessage(error));
  process.exit(1);
});
