import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import basicSsl from '@vitejs/plugin-basic-ssl'

// https://vite.dev/config/
export default defineConfig({
    plugins: [
        react(),
        basicSsl() // HTTPS için (kamera erişimi gerektirir)
    ],
    server: {
        host: true, // Yerel ağdan erişim için
        port: 5174,
        https: true, // HTTPS aktif
        proxy: {
            // API isteklerini backend'e yönlendir
            '/api': {
                target: 'http://localhost:3000',
                changeOrigin: true,
                secure: false,
            },
            // WebSocket bağlantılarını yönlendir
            '/ws': {
                target: 'ws://localhost:3000',
                ws: true,
                changeOrigin: true,
                rewrite: (path) => path.replace(/^\/ws/, ''),
            }
        }
    }
})
