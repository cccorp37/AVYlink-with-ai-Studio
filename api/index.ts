import type { IncomingMessage, ServerResponse } from "http";

type ServerModule = {
  app: (req: IncomingMessage, res: ServerResponse) => unknown;
  startServer: (options?: { listen?: boolean }) => Promise<void>;
};

let serverPromise: Promise<ServerModule> | null = null;
let readyPromise: Promise<void> | null = null;

async function getServerModule(): Promise<ServerModule> {
  if (!serverPromise) {
    serverPromise = import("../server.js") as Promise<ServerModule>;
  }
  return serverPromise;
}

export default async function handler(
  req: IncomingMessage & { url?: string; originalUrl?: string },
  res: ServerResponse,
) {
  try {
    const { app, startServer } = await getServerModule();

    if (!readyPromise) {
      readyPromise = startServer({ listen: false });
    }
    await readyPromise;

    // Reconstruct full /api/<subpath> when routed via Vercel rewrites (/api?__route=...)
    const parsed = new URL(req.url || "/", "http://localhost");
    const routeParam = parsed.searchParams.get("__route");
    if (routeParam !== null) {
      parsed.searchParams.delete("__route");
      const qs = parsed.searchParams.toString();
      const cleanRoute = routeParam.replace(/^\/+/, "");
      req.url = `/api/${cleanRoute}${qs ? `?${qs}` : ""}`;
      req.originalUrl = req.url;
    } else if (req.url && !req.url.startsWith("/api")) {
      req.url = `/api${req.url.startsWith("/") ? "" : "/"}${req.url}`;
      req.originalUrl = req.url;
    }

    return app(req, res);
  } catch (err: any) {
    serverPromise = null;
    readyPromise = null;
    console.error("Vercel API handler error:", err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(
        JSON.stringify({
          success: false,
          error: err?.message || "Erreur serveur interne.",
        }),
      );
    }
  }
}
