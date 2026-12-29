import vue from '@vitejs/plugin-vue'

export default {
  plugins: [vue()],
  build: { target: 'esnext' },
  server: {
    port: 5211,
    proxy: {
      '/api': 'http://127.0.0.1:5210',
      '/race': {
        // Vite writes the target scheme into Origin. The native host expects
        // the page's HTTP origin, even though the request upgrades to WS.
        target: 'http://127.0.0.1:5210',
        ws: true,
        changeOrigin: true,
        rewriteWsOrigin: true,
        bypass(req) {
          const { host, origin } = req.headers
          if (!/^(127\.0\.0\.1|localhost):\d+$/.test(host) || origin !== 'http://' + host) return false
        },
      },
    },
  },
}
