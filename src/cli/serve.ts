import { spawn } from "node:child_process";
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import type { ServeOptions } from "./args.js";
import { isInside } from "./paths.js";

const CONTENT_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
};

function openBrowser(url: string): void {
  const [command, args]: [string, string[]] =
    process.platform === "darwin"
      ? ["open", [url]]
      : process.platform === "win32"
        ? ["cmd", ["/c", "start", "", url]]
        : ["xdg-open", [url]];
  // ブラウザを開けなくてもサーバは動かし続ける
  spawn(command, args, { stdio: "ignore", detached: true }).on("error", () => {}).unref();
}

export function serve({ dir, port, open }: ServeOptions): void {
  const root = path.resolve(dir);
  if (!existsSync(path.join(root, "index.html"))) {
    throw new Error(`${path.join(root, "index.html")} not found. Run "dataform-catalog generate" first.`);
  }

  const server = createServer((req, res) => {
    let urlPath: string;
    try {
      urlPath = decodeURIComponent((req.url ?? "/").split("?")[0] ?? "/");
    } catch {
      // `%E0%A4%A` のような壊れたエスケープ。投げたままにするとサーバごと落ちる
      res.writeHead(400).end("Bad request");
      return;
    }
    let filePath = path.resolve(root, `.${urlPath}`);
    if (filePath !== root && !isInside(root, filePath)) {
      res.writeHead(403).end("Forbidden");
      return;
    }
    if (existsSync(filePath) && statSync(filePath).isDirectory()) filePath = path.join(filePath, "index.html");
    if (!existsSync(filePath)) {
      res.writeHead(404).end("Not found");
      return;
    }
    res.writeHead(200, { "Content-Type": CONTENT_TYPES[path.extname(filePath)] ?? "application/octet-stream" });
    createReadStream(filePath).pipe(res);
  });

  server.on("error", (error: NodeJS.ErrnoException) => {
    if (error.code === "EADDRINUSE") {
      console.error(`Port ${port} is in use. Choose another one with --port.`);
    } else {
      console.error(error.message);
    }
    process.exit(1);
  });

  // ローカル閲覧専用。外部公開は静的ファイルを別途ホストする想定なので 127.0.0.1 に限定する
  server.listen(port, "127.0.0.1", () => {
    const url = `http://localhost:${port}/`;
    console.log(`Serving ${root}\n  ${url}\nCtrl+C to stop.`);
    if (open) openBrowser(url);
  });
}
