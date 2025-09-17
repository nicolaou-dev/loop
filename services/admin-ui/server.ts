import { Hono } from "hono";
import { createHandler } from "@universal-middleware/hono";
import { handler } from "./server/handler";
import { getCookie, setSignedCookie } from "hono/cookie";

const app = new Hono();

app.get("/api/path", async (c) => {
  console.log("Headers in /path:", c.req.raw.headers);
  const allCookies = getCookie(c);

  console.log("All cookies:", allCookies);
  return c.text("Hello from /path");
});
app.post("/set-cookie", async (c) => {
  const body = await c.req.json();
  const token = body.token;
  await setSignedCookie(c, "better-auth.session_token", token, import.meta.env.BETTER_AUTH_SECRET);
  return c.json({ message: "Cookie set successfully" });
});
app.all("*", createHandler(handler)());

export default app;
