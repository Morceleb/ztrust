import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { resolve } from 'path';


// Validate the same native HTTP allowlist before building, including when unconfigured.
import './src/renderer/src/utils/managedScope.mjs';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    vue(),
  ],

  // Vite 选项
  clearScreen: false,

  // 开发服务器配置
  server: {
    port: 5173,
    strictPort: true,
    host: '127.0.0.1',
    watch: {
      // 忽略文件变更
      ignored: ['**/src-tauri/**'],
    },
  },

  // 构建选项
  build: {
    // Tauri 使用 Chromium，需要 ES2020 以上的目标
    target: 'es2020',
  },

  // 路径别名
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src/renderer/src'),
      '@renderer': resolve(__dirname, 'src/renderer/src'),
    },
  },

  // 确保外部化 Tauri API 调用
  envPrefix: ['VITE_'],

  // 基础路径配置
  base: './',
});
