# Image tags are written out in each FROM so Dependabot can see and bump them.
FROM node:26.15.1-alpine AS build

WORKDIR /app

COPY package.json pnpm-lock.yaml ./
# Node 25 and later ship without Corepack: install the pnpm that package.json's packageManager pins.
RUN npm install -g "$(node -p 'require("./package.json").packageManager')"
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build


# nginx's official non-root image: it runs as the nginx user and listens on 8080.
FROM nginxinc/nginx-unprivileged:1.31.7-alpine AS serve

COPY --from=build /app/build /usr/share/nginx/html
# The template is rendered with BACKEND_HOST and BACKEND_PORT at start. The proxy snippet it includes stays out of
# conf.d, where nginx would load it on its own.
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY nginx/proxy.conf /etc/nginx/proxy.conf
COPY nginx/security-headers.conf /etc/nginx/security-headers.conf

EXPOSE 8080
