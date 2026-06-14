import { createProxyMiddleware } from 'http-proxy-middleware';
import config from '../../config';

// File upload routes need raw stream — skip express.json() parsing
export function buildStreamProxy(target: string, upstreamBasePath: string) {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    pathRewrite: (_path, req) => {
      const url = req.url ?? '/';
      const incomingPath = url.startsWith('/') ? url : `/${url}`;
      return `${upstreamBasePath}${incomingPath}`;
    },
    on: {
      proxyReq(proxyReq, req) {
        proxyReq.setHeader('x-internal-key', config.s2sToken.secret);
      }
    }
  });
}
