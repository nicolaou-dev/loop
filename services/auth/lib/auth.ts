import { betterAuth } from "better-auth";
import { Pool } from "pg";
import { emailOTP } from "better-auth/plugins";
import { createClient } from "redis";

const redis = createClient({
  url: process.env.REDIS_URL,
  socket: {
    connectTimeout: 5000,
    keepAlive: 5000,
    reconnectStrategy: (retries) => {
      if (retries > 10) {
        console.error("Redis: Too many reconnection attempts");
        return new Error("Too many retries");
      }
      const delay = Math.min(retries * 50, 500);
      console.log(`Redis: Reconnecting... attempt ${retries} (delay: ${delay}ms)`);
      return delay;
    },
  },
});

redis.on("error", (err) => console.error("Redis Client Error:", err));
redis.on("connect", () => console.log("Redis Client Connected"));
redis.on("reconnecting", () => console.log("Redis Client Reconnecting..."));
redis.on("ready", () => console.log("Redis Client Ready"));

await redis.connect().catch((err) => {
  console.error("Failed to connect to Redis:", err);
  process.exit(1);
});

export const auth = betterAuth({
  secondaryStorage: {
    get: async (k) => (await redis.get(k)) ?? null,
    set: async (k, v, t) => (t ? redis.set(k, v, { EX: t }) : redis.set(k, v)),
    delete: async (k) => {
      await redis.del(k);
    },
  },

  session: {
    storeSessionInDatabase: false, // save sessions in Redis
  },

  database: new Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  }),
  advanced: {
    defaultCookieAttributes: {
      sameSite: "none",
      secure: true,
      partitioned: true,
      domain: ".loopmart.co",
    },
  },
  plugins: [
    emailOTP({
      async sendVerificationOTP({ email, otp }) {
        const response = await fetch(
          process.env.API_URL + "/notification.v1.NotificationService/SendOTP",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              email,
              otp,
            }),
          },
        );

        if (!response.ok) {
          throw new Error(`Failed to send OTP: ${response.statusText}`);
        }

        const result = await response.json();
        if (result.status !== "SEND_STATUS_SUCCESS") {
          throw new Error(
            `Failed to send OTP: ${result.message || "Unknown error"}`,
          );
        }
      },
    }),
  ],
});
