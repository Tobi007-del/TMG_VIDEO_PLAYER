import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  Object.assign(process.env, env);

  return {
    base: "./",
    publicDir: "public",
    optimizeDeps: {
      exclude: ["@ffmpeg/ffmpeg"],
    },
    plugins: [
      {
        name: "dev-api-handler",
        configureServer(server) {
          const routes = { "log-ip": () => import("./api/log-ip.js"), ai: () => import("./api/ai.js") };
          for (const [route, load] of Object.entries(routes))
            server.middlewares.use(`/api/${route}`, async (req, res) => {
              if (req.method === "OPTIONS") {
                res.writeHead(204, { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" });
                return res.end();
              }
              let bodyStr = "";
              req.on("data", (chunk) => (bodyStr += chunk));
              req.on("end", async () => {
                try {
                  const { default: handler } = await load();
                  const webReq = new Request(`http://localhost:5173/api/${route}${req.url}`, { method: req.method, headers: req.headers, body: req.method !== "GET" && req.method !== "HEAD" ? bodyStr : undefined });
                  const webRes = await handler(webReq);
                  res.writeHead(webRes.status, Object.fromEntries(webRes.headers.entries()));
                  if (webRes.body) for await (const chunk of webRes.body) res.write(chunk);
                  res.end();
                } catch (err) {
                  res.writeHead(500, { "Content-Type": "application/json" });
                  res.end(JSON.stringify({ error: { message: err.message } }));
                }
              });
            });
        },
      },
    ],
    build: {
      outDir: "dist",
      emptyOutDir: true,
      assetsDir: "assets",
      rollupOptions: {
        input: {
          main: "./index.html",
        },
      },
    },
  };
});
