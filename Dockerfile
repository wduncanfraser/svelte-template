# Image tags are written out in each FROM so Dependabot can see and bump them.
FROM node:24.24.0-alpine AS build

WORKDIR /app

RUN corepack enable pnpm

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build


# nginx's official non-root image: it runs as the nginx user and listens on 8080.
FROM nginxinc/nginx-unprivileged:1.30.6-alpine AS serve

COPY --from=build /app/build /usr/share/nginx/html
# The template is rendered with BACKEND_HOST and BACKEND_PORT at start. The proxy snippet it includes stays out of
# conf.d, where nginx would load it on its own.
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
# The entrypoint reads the container's DNS servers from /etc/resolv.conf into NGINX_LOCAL_RESOLVERS, which the
# template's resolver uses. That resolver doesn't apply the search domains, so a BACKEND_HOST that only resolves with
# one (a cluster's `todo-backend`) is expanded with them first.
ENV NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1
COPY --chmod=755 nginx/backend-host.envsh /docker-entrypoint.d/18-backend-host.envsh
COPY nginx/proxy.conf /etc/nginx/proxy.conf
COPY nginx/security-headers.conf /etc/nginx/security-headers.conf

EXPOSE 8080
