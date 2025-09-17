FROM oven/bun:1.2.10-alpine

ARG PUBLIC_ENV__SHOP_API_URL

ENV PUBLIC_ENV__SHOP_API_URL=$PUBLIC_ENV__SHOP_API_URL

WORKDIR /app
COPY bun.lock package.json ./
RUN bun install

COPY . .
RUN bun run build

EXPOSE 3000

CMD ["bun", "run", "start"]
