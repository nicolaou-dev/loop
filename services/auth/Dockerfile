FROM oven/bun AS build

WORKDIR /app

# Cache packages installation
COPY package.json .
COPY bun.lock .

RUN bun install

COPY . .

ENV NODE_ENV=production

RUN bun build \
	--compile \
	--minify-whitespace \
	--minify-syntax \
	--target bun \
	--outfile server \
	./server.ts

FROM gcr.io/distroless/base

COPY --from=build /app/server /server

ENV NODE_ENV=production

CMD ["/server"]

EXPOSE 3000
