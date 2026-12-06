import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 8083,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  worker: {
    format: 'es',
  },
  build: {
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks(id) {
          const norm = id.replace(/\\/g, '/');
          if (norm.includes('vite/preload-helper') || norm.includes('commonjsHelpers')) {
            return 'vendor-react';
          }
          if (norm.includes('/node_modules/')) {
            if (/\/node_modules\/(react|react-dom|scheduler|sonner)\//.test(norm)) {
              return 'vendor-react';
            }
            if (/\/node_modules\/lucide-react\//.test(norm)) {
              return 'vendor-icons';
            }
            if (/\/node_modules\/(pdf-lib|pdfjs-dist|jspdf|jspdf-autotable|html2pdf\.js|html2canvas|mammoth)\//.test(norm)) {
              return 'vendor-pdf-docs';
            }
            if (/\/node_modules\/docx-preview\//.test(norm)) {
              return 'vendor-docx';
            }
            if (/\/node_modules\/(qrcode|jsqr|jsbarcode)\//.test(norm)) {
              return 'vendor-qr-barcodes';
            }
            if (/\/node_modules\/(sql-formatter|js-yaml|marked|dompurify|diff|fflate|gifenc|exifr)\//.test(norm)) {
              return 'vendor-syntax-data';
            }
            if (/\/node_modules\/(xlsx|papaparse)\//.test(norm)) {
              return 'vendor-sheets';
            }
            if (/\/node_modules\/tesseract\.js\//.test(norm)) {
              return 'vendor-tesseract';
            }
            if (/\/node_modules\/(echarts|recharts|zrender)\//.test(norm)) {
              return 'vendor-charts';
            }
          }
        }
      }
    }
  }
})
