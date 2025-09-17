import { Elysia } from "elysia";
import { cors } from "@elysiajs/cors";
import { auth } from "./lib/auth";

// Better Auth middleware with session and organization context
const betterAuth = new Elysia({ name: "better-auth" }).mount(auth.handler);

const app = new Elysia().use(betterAuth).use(cors()).listen(3000);

console.log(
  `🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`,
);
