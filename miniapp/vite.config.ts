import { defineConfig, type PluginOption } from 'vite';
import uniBundle from '@dcloudio/vite-plugin-uni';

const srcDir = new URL('./src', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const uni = ((uniBundle as unknown as { default?: () => PluginOption }).default ??
  (uniBundle as unknown as () => PluginOption));

export default defineConfig({
  plugins: [uni()],
  resolve: {
    alias: {
      '@': srcDir
    }
  },
  server: {
    host: '0.0.0.0',
    port: 5173
  }
});
