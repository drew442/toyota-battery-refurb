FROM node:24-bookworm-slim
WORKDIR /srv
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8080 DATA_DIR=/data
RUN mkdir -p /data && chown node:node /data
COPY package.json ./
COPY app ./app
COPY scripts/store.mjs ./scripts/store.mjs
USER node
EXPOSE 8080
CMD ["node", "app/server.mjs"]
