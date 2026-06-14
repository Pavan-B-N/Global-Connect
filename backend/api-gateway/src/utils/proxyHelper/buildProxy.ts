import { createProxyMiddleware } from 'http-proxy-middleware';
import config from '../../config';

export function buildProxy(target: string, upstreamBasePath: string) {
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

        // Skip body rewriting for multipart/form-data (file uploads)
        const contentType = req.headers['content-type'] || '';
        if (contentType.includes('multipart/form-data')) return;

        // Express JSON middleware consumes the original stream, so we must
        // explicitly forward the serialized body to downstream services.
        const body = (req as unknown as { body?: Record<string, unknown> }).body;
        if (body && Object.keys(body).length > 0) {
          const bodyData = JSON.stringify(body);
          proxyReq.setHeader('Content-Type', 'application/json');
          proxyReq.setHeader('Content-Length', Buffer.byteLength(bodyData));
          proxyReq.end(bodyData);
        } else if (contentType.includes('application/json')) {
          // Empty JSON body — stream already consumed, must end explicitly
          proxyReq.setHeader('Content-Type', 'application/json');
          proxyReq.setHeader('Content-Length', '2');
          proxyReq.end('{}');
        }
      }
    }
  });
}
