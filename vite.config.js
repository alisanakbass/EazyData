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
        host: '0.0.0.0', // IPv4 üzerinden yerel ağ erişimi için
        port: 5174,
        https: true, // HTTPS aktif
        proxy: {
            // API isteklerini backend'e yönlendir
            '/api': {
                target: 'http://127.0.0.1:3000',
                changeOrigin: true,
                secure: false,
            },
            // WebSocket bağlantılarını yönlendir
            '/ws': {
                target: 'ws://127.0.0.1:3000',
                ws: true,
                changeOrigin: true,
                rewrite: (path) => path.replace(/^\/ws/, ''),
            }
        }
    }
})
