# Stage 1: Build the React application
FROM node:20-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install
COPY . .
# Build the Vite app
RUN npm run build

# Stage 2: Serve the application with Nginx
FROM nginx:alpine
# Remove default nginx static assets
RUN rm -rf /usr/share/nginx/html/*
# Copy static assets from builder stage
COPY --from=builder /app/dist /usr/share/nginx/html
# Copy nginx config template (uses envsubst at startup)
COPY nginx/nginx.conf /etc/nginx/templates/default.conf.template

EXPOSE 80
# nginx:alpine image supports templates/ dir with envsubst natively
CMD ["/docker-entrypoint.sh", "nginx", "-g", "daemon off;"]
