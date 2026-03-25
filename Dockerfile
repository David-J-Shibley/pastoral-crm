# App server only — Ollama runs in the separate `ollama` service (see docker-compose.yml).
# Pull models there, e.g. after `docker compose up -d`:
#   docker exec -it pastoral-ollama ollama pull llama3.2
# Or use profile `pull-models` to auto-pull on first compose up.
FROM node:20-alpine

WORKDIR /app

# Install dependencies (include devDependencies for tsx)
COPY package.json package-lock.json* ./
RUN npm ci

# Copy source and config
COPY index.html vite.config.ts tsconfig.json tsconfig.app.json tsconfig.node.json eslint.config.js ./
COPY server.ts ./
COPY public ./public
COPY src ./src

# Build client (produces dist/)
RUN npm run build:client

EXPOSE 8000

ENV NODE_ENV=production
ENV PORT=8000

CMD ["npm", "start"]
