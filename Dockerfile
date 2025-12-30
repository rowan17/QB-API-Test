# Multi-stage Dockerfile
# Builder stage (installs dev deps and builds TypeScript)
FROM node:18-slim AS builder
WORKDIR /usr/src/app
COPY package*.json ./
# Install all deps (including dev) so we have tsc available to build
RUN npm install
COPY . .
RUN npm run build

# Runtime stage (small, production image)
FROM node:18-slim AS runtime
WORKDIR /usr/src/app
COPY package*.json ./
# Install only production dependencies
RUN npm install --omit=dev
# Copy built artifacts from builder
COPY --from=builder /usr/src/app/dist ./dist
# Copy package.json for runtime metadata
COPY --from=builder /usr/src/app/package.json ./package.json
ENV NODE_ENV=production
CMD ["node", "dist/index.js"]
