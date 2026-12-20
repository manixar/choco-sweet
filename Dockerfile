# ===== Stage 1: build =====
FROM node:22-alpine AS builder
WORKDIR /app

ENV HTTP_PROXY=""
ENV HTTPS_PROXY=""
ENV NO_PROXY="*"

# Build settings (docker build --build-arg ...):
#   VITE_API_URL  "/" = API behind this same address (Nginx below passes /api to the backend)
#                 ""  = demo mode, no backend
#   SITE_URL      the public address, for sitemap.xml and link previews
ARG VITE_API_URL=/
ARG SITE_URL=
ARG VITE_OTP_LENGTH=5
ENV VITE_API_URL=$VITE_API_URL SITE_URL=$SITE_URL VITE_OTP_LENGTH=$VITE_OTP_LENGTH

COPY package.json package-lock.json ./
RUN npm ci --legacy-peer-deps --no-audit --no-fund

COPY . .
RUN npm run build


# ===== Stage 2: serve =====
FROM nginx:alpine
RUN apk add --no-cache curl && rm -rf /usr/share/nginx/html/*

# where Nginx sends /api and /media (docker run -e API_UPSTREAM=...)
ENV API_UPSTREAM=http://87.107.193.52:4083
COPY deploy/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD curl -f http://localhost/ || exit 1
CMD ["nginx", "-g", "daemon off;"]
