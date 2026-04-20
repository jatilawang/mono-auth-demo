import { startWebServer } from "./runtime";

const port = Number(process.env.WEB_API_PORT ?? "3001");

startWebServer({
  port: Number.isFinite(port) && port > 0 ? port : 3001,
  staticMode: "none",
});
