# Stage 1: Build the Next.js application (DesignSample)
FROM node:20-alpine AS builder
WORKDIR /app
COPY DesignSample/package*.json ./
RUN npm install
COPY DesignSample/ ./
RUN npm run build

# Stage 2: Serve the Next.js production server
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

EXPOSE 3000
CMD ["node", "server.js"]
