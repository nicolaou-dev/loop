import { serveStatic } from "hono/bun";
import app from "./server";
import { Hono } from "hono";
import { compress } from "hono/compress";

const bunApp = new Hono();
app.use(compress());

bunApp.use("/*", serveStatic({ root: "./dist/client" }));

bunApp.route("/", app);

export default {
  fetch: bunApp.fetch,
  port: 3000,
};
