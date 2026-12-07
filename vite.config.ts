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
            if (/\/node_modules\/(pdf-lib|@pdf-lib)\//.test(norm)) {
              return 'vendor-pdf-lib';
            }
            if (/\/node_modules\/pdfjs-dist\//.test(norm)) {
              return 'vendor-pdfjs';
            }
            if (/\/node_modules\/(jspdf|jspdf-autotable)\//.test(norm)) {
              return 'vendor-jspdf';
            }
            if (/\/node_modules\/(html2canvas|html2pdf\.js)\//.test(norm)) {
              return 'vendor-html2canvas';
            }
            if (/\/node_modules\/mammoth\//.test(norm)) {
              return 'vendor-mammoth';
            }
            if (/\/node_modules\/docx-preview\//.test(norm)) {
              return 'vendor-docx';
            }
            if (/\/node_modules\/(qrcode|jsqr|jsbarcode)\//.test(norm)) {
              return 'vendor-qr-barcodes';
            }
            if (/\/node_modules\/sql-formatter\//.test(norm)) {
              return 'vendor-sql';
            }
            if (/\/node_modules\/(js-yaml|marked|dompurify|diff|fflate|gifenc|exifr)\//.test(norm)) {
              return 'vendor-syntax-data';
            }
            if (/\/node_modules\/@breezystack\/lamejs\//.test(norm)) {
              return 'vendor-mp3';
            }
            if (/\/node_modules\/mediabunny\//.test(norm)) {
              return 'vendor-mp4';
            }
            if (/\/node_modules\/@mediapipe\/tasks-vision\//.test(norm)) {
              return 'vendor-ai-bg';
            }
            if (/\/node_modules\/papaparse\//.test(norm)) {
              return 'vendor-csv';
            }
            if (/\/node_modules\/tesseract\.js\//.test(norm)) {
              return 'vendor-tesseract';
            }
            if (/\/node_modules\/(echarts|echarts-for-react|zrender)\//.test(norm)) {
              return 'vendor-echarts';
            }
            if (/\/node_modules\/(recharts|d3-|victory-vendor)/.test(norm)) {
              return 'vendor-recharts';
            }
            if (/\/node_modules\/@supabase\//.test(norm)) {
              return 'vendor-supabase';
            }
          }
        }
      }
    }
  }
})
