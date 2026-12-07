FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY api/package.json ./api/
COPY web/package.json ./web/
RUN npm ci --no-fund --no-audit
COPY shared ./shared
COPY api ./api
COPY web ./web
RUN npm run build

FROM build AS dependencies
RUN npm prune --omit=dev --offline --no-fund --no-audit

FROM node:22-alpine AS runtime
ENV NODE_ENV=production PORT=3001
WORKDIR /app
COPY --from=dependencies /app/node_modules ./node_modules
COPY --from=build /app/api/package.json ./api/
COPY --from=build /app/api/migrations ./api/migrations
COPY --from=build /app/api/dist ./api/dist
COPY --from=build /app/web/dist ./web/dist
USER node
EXPOSE 3001
CMD ["node", "api/dist/api/src/server.js"]
