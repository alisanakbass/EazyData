# ========================================
# Backend Dockerfile - Multi-stage Build
# ========================================

# Stage 1: Dependencies
FROM node:20-alpine AS dependencies

# Güvenlik: Root olmayan kullanıcı oluştur
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Build dependencies gerekli paketler
RUN apk add --no-cache python3 make g++ sqlite-dev

WORKDIR /app

# Package files kopyala
COPY package*.json ./

# Production dependencies yükle
RUN npm ci --only=production && \
    npm cache clean --force

# ========================================
# Stage 2: Production Image
FROM node:20-alpine AS production

# Güvenlik güncellemeleri
RUN apk upgrade --no-cache && \
    apk add --no-cache \
    dumb-init \
    curl \
    sqlite \
    postgresql-client

# Root olmayan kullanıcı oluştur
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

WORKDIR /app

# Dependencies'i kopyala
COPY --from=dependencies --chown=nodejs:nodejs /app/node_modules ./node_modules

# Backend kodunu kopyala
COPY --chown=nodejs:nodejs . .

# Gerekli dizinleri oluştur ve izinleri ayarla
RUN mkdir -p /app/data /app/logs /app/uploads && \
    chown -R nodejs:nodejs /app

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD node -e "require('http').get('http://localhost:3000/api/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Root olmayan kullanıcıya geç
USER nodejs

# Port expose
EXPOSE 3000

# Dumb-init ile çalıştır (zombie process önleme)
ENTRYPOINT ["dumb-init", "--"]

# Start server
CMD ["node", "server.js"]
