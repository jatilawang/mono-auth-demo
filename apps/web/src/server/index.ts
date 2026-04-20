import { startWebServer } from "./runtime";

const port = Number(process.env.PORT ?? "3000");

startWebServer({
  port: Number.isFinite(port) && port > 0 ? port : 3000,
  staticMode: "spa",
});
