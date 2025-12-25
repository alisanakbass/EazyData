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
    }
})
