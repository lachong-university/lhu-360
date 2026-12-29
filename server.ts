import { resolve, sep } from "node:path";

const root = resolve(import.meta.dir, "dist");
const hashed = /^\/_app\/.+-[\w-]{8}\.(js|wasm)$/;
const compressible = /\.(html|js|json|wasm|glb)$/;
const gzipCache = new Map<string, Uint8Array<ArrayBuffer>>();

const server = Bun.serve({
  port: Number(process.env.PORT ?? 3000),
  async fetch(req) {
    let pathname: string;
    try {
      pathname = decodeURIComponent(new URL(req.url).pathname);
    } catch {
      return new Response("Bad Request", { status: 400 });
    }
    if (pathname.endsWith("/")) pathname += "index.html";

    const path = resolve(root, "." + pathname);
    const file = Bun.file(path);
    if (!path.startsWith(root + sep) || !(await file.exists())) {
      return new Response("Not Found", { status: 404 });
    }

    const etag = `W/"${file.size}-${file.lastModified}"`;
    const headers = new Headers({
      "Content-Type": file.type,
      "Cache-Control": hashed.test(pathname) ? "public, max-age=31536000, immutable" : "no-cache",
      ETag: etag,
      Vary: "Accept-Encoding",
    });
    if (req.headers.get("if-none-match") === etag) {
      return new Response(null, { status: 304, headers });
    }

    if (compressible.test(path) && req.headers.get("accept-encoding")?.includes("gzip")) {
      let body = gzipCache.get(path);
      if (!body) {
        body = Bun.gzipSync(await file.bytes());
        gzipCache.set(path, body);
      }
      headers.set("Content-Encoding", "gzip");
      return new Response(body, { headers });
    }
    return new Response(file, { headers });
  },
});

console.log(`http://localhost:${server.port}`);
