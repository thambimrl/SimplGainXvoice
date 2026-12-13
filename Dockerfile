# Runs the SimplGainX Express server (server.ts) on Cloud Run
FROM node:22-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build
ENV NODE_ENV=production
# Cloud Run provides PORT (8080); server.ts reads process.env.PORT
CMD ["npx", "tsx", "server.ts"]
