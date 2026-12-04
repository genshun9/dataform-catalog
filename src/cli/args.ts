import path from "node:path";
import { parseArgs } from "node:util";
import { DEFAULT_COMPILE_TIMEOUT } from "./compile.js";

const DEFAULT_OUTPUT = "dataform-catalog";
const DEFAULT_PORT = 8080;

export const HELP = `dataform-catalog — static catalog and lineage viewer for Dataform

Usage:
  dataform-catalog generate [options]   Compile the project and write a single index.html
  dataform-catalog serve [options]      Serve the generated catalog on localhost

generate options:
  -p, --project <dir>   Dataform project directory (default: .)
  -o, --output <dir>    Output directory (default: ./${DEFAULT_OUTPUT})
  -i, --input <file>    Use an existing \`dataform compile --json\` result instead of compiling
  -n, --name <name>     Project name shown in the catalog (default: the project directory name)
      --timeout <dur>   Compilation timeout passed to dataform, e.g. 30s, 10m (default: ${DEFAULT_COMPILE_TIMEOUT})
      --no-source       Do not embed .sqlx / .js source files

serve options:
  -p, --project <dir>   Dataform project directory; serves its ${DEFAULT_OUTPUT} folder (default: .)
  -d, --dir <dir>       Directory to serve, when generate was run with --output
      --port <number>   Port (default: ${DEFAULT_PORT})
      --no-open         Do not open the browser

  -h, --help            Show this help
  -v, --version         Show the version
`;

export interface GenerateOptions {
  /** 絶対パス */
  projectDir: string;
  /** 絶対パス */
  outputDir: string;
  /** compile 済み JSON の絶対パス。無ければ compile する */
  inputFile: string | undefined;
  projectName: string;
  timeout: string;
  embedSource: boolean;
}

export function parseGenerateArgs(argv: string[]): GenerateOptions {
  const { values } = parseArgs({
    args: argv,
    options: {
      project: { type: "string", short: "p", default: "." },
      output: { type: "string", short: "o" },
      input: { type: "string", short: "i" },
      name: { type: "string", short: "n" },
      timeout: { type: "string", default: DEFAULT_COMPILE_TIMEOUT },
      "no-source": { type: "boolean", default: false },
    },
  });
  const projectDir = path.resolve(values.project);
  return {
    projectDir,
    outputDir: path.resolve(values.output ?? path.join(projectDir, DEFAULT_OUTPUT)),
    inputFile: values.input ? path.resolve(values.input) : undefined,
    projectName: values.name ?? path.basename(projectDir),
    timeout: values.timeout,
    embedSource: !values["no-source"],
  };
}

export interface ServeOptions {
  /** 絶対パス */
  dir: string;
  port: number;
  open: boolean;
}

export function parseServeArgs(argv: string[]): ServeOptions {
  const { values } = parseArgs({
    args: argv,
    options: {
      project: { type: "string", short: "p", default: "." },
      dir: { type: "string", short: "d" },
      port: { type: "string", default: String(DEFAULT_PORT) },
      "no-open": { type: "boolean", default: false },
    },
  });
  const port = Number(values.port);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error(`Invalid --port: ${values.port}`);
  // generate と同じ -p で同じ場所を指せるようにする。-o で別の場所へ出した場合だけ -d を使う
  const dir = path.resolve(values.dir ?? path.join(values.project, DEFAULT_OUTPUT));
  return { dir, port, open: !values["no-open"] };
}
