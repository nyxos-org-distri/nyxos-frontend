# Build from monorepo root: docker build -f web/Dockerfile .
FROM node:20.18.1-alpine AS builder
WORKDIR /app

COPY package.json ./
COPY web/package.json ./web/
COPY libs/ui/package.json ./libs/ui/
RUN npm install --no-audit --no-fund

COPY libs/ui ./libs/ui
COPY web ./web
RUN npm --workspace=nyxos-web run build

FROM nginx:1.27.3-alpine
COPY web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/web/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
