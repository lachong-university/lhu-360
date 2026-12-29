FROM oven/bun:1-alpine
WORKDIR /app
COPY server.ts ./
COPY dist/ ./dist/
USER bun
EXPOSE 3000
CMD ["bun", "server.ts"]
