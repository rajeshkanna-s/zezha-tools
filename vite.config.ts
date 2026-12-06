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
          if (id.includes('node_modules')) {
            if (id.includes('pdf-lib') || id.includes('pdfjs-dist') || id.includes('jspdf') || id.includes('html2pdf') || id.includes('html2canvas') || id.includes('mammoth')) {
              return 'vendor-pdf-docs';
            }
            if (id.includes('docx-preview')) {
              return 'vendor-docx';
            }
            if (id.includes('qrcode') || id.includes('jsqr') || id.includes('jsbarcode')) {
              return 'vendor-qr-barcodes';
            }
            if (id.includes('sql-formatter') || id.includes('js-yaml') || id.includes('marked') || id.includes('dompurify') || id.includes('diff') || id.includes('fflate') || id.includes('gifenc') || id.includes('exifr')) {
              return 'vendor-syntax-data';
            }
            if (id.includes('xlsx') || id.includes('papaparse')) {
              return 'vendor-sheets';
            }
            if (id.includes('tesseract.js')) {
              return 'vendor-tesseract';
            }
            if (id.includes('echarts') || id.includes('recharts')) {
              return 'vendor-charts';
            }
            if (id.includes('lucide-react')) {
              return 'vendor-icons';
            }
            if (id.includes('react') || id.includes('react-dom')) {
              return 'vendor-react';
            }
          }
        }
      }
    }
  }
})
