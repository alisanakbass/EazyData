# ========================================
# Frontend Dockerfile - Multi-stage Build
# ========================================

# Stage 1: Build
FROM node:20-alpine AS builder

WORKDIR /app

# Package files kopyala
COPY package*.json ./

# Dependencies yükle
RUN npm ci && npm cache clean --force

# Source code kopyala
COPY . .

# Production build
RUN npm run build

# ========================================
# Stage 2: Production with Nginx
FROM nginx:1.27-alpine AS production

# Güvenlik güncellemeleri
RUN apk upgrade --no-cache && \
    apk add --no-cache curl

# Nginx konfigürasyonunu kopyala
COPY nginx.conf /etc/nginx/nginx.conf

# Build artifacts kopyala
COPY --from=builder /app/dist /usr/share/nginx/html

# Root olmayan kullanıcı için izin ayarla
RUN chown -R nginx:nginx /usr/share/nginx/html && \
    chown -R nginx:nginx /var/cache/nginx && \
    chown -R nginx:nginx /var/log/nginx && \
    chown -R nginx:nginx /etc/nginx/conf.d

RUN touch /var/run/nginx.pid && \
    chown -R nginx:nginx /var/run/nginx.pid

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
    CMD curl -f http://localhost:80/ || exit 1

# Root olmayan kullanıcıya geç
USER nginx

# Port expose
EXPOSE 80

# Start nginx
CMD ["nginx", "-g", "daemon off;"]
