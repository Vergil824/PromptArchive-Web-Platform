import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
      '/media': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    // Code splitting optimization
    rollupOptions: {
      output: {
        // Manual chunk splitting for better caching
        manualChunks: {
          // Vendor chunk: Core libraries that rarely change
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          
          // UI components library
          'vendor-ui': [
            '@radix-ui/react-dropdown-menu',
            '@radix-ui/react-label',
            '@radix-ui/react-popover',
            '@radix-ui/react-select',
            '@radix-ui/react-slot',
            '@radix-ui/react-tabs',
          ],
          
          // Utilities and other libraries
          'vendor-utils': [
            'clsx',
            'tailwind-merge',
            'class-variance-authority',
            'axios',
            '@tanstack/react-query',
          ],
        },
        
        // Optimize chunk file names for better caching
        chunkFileNames: 'assets/[name]-[hash].js',
        entryFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
      },
    },
    
    // Increase chunk size warning limit (optional, to reduce warnings)
    chunkSizeWarningLimit: 600,
    
    // Enable minification
    minify: 'terser',
    // Use any-cast to avoid TypeScript TerserOptions typing issues in this environment
    terserOptions: ({
      compress: {
        drop_console: true, // Remove console.log in production
        drop_debugger: true,
      },
    } as any),
  },
})
