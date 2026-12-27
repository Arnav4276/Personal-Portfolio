# Stage 1: Install dependencies & build React + Vite frontend
FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json ./
COPY frontend/package.json ./frontend/
RUN npm install --include=dev

COPY frontend ./frontend
COPY tsconfig.server.json server.ts ./
RUN npm run build

# Stage 2: Production Node.js 22 runtime serving frontend + API
FROM node:22-alpine
WORKDIR /app

ENV NODE_ENV=production \
    PORT=7860

COPY package.json ./
RUN npm install --omit=dev

COPY server.ts tsconfig.server.json ./
COPY data ./data
COPY static ./static
COPY --from=builder /app/frontend/dist ./frontend/dist

RUN chmod -R a+rX /app

EXPOSE 7860
CMD ["node", "server.ts"]
