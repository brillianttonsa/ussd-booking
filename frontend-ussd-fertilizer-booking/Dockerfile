# Stage 1: build the static files.
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: serve them with nginx, which also passes /api on to the backend.
# This variant of nginx does not run as root.
FROM nginxinc/nginx-unprivileged:stable-alpine
# Address of the backend, filled into nginx.conf when the container starts.
ENV API_ORIGIN=http://api:4000
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=5s --start-period=10s \
  CMD wget -qO /dev/null http://127.0.0.1:8080/ || exit 1
