import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApiApp } from '../server/app.ts';

const app = createApiApp();

export default function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.url) {
    const urlObj = new URL(req.url, 'http://localhost');
    const rewrittenPath = urlObj.searchParams.get('__path');
    if (rewrittenPath) {
      urlObj.searchParams.delete('__path');
      const normalizedSubpath = rewrittenPath.startsWith('/') ? rewrittenPath : `/${rewrittenPath}`;
      const qs = urlObj.searchParams.toString();
      req.url = `/api${normalizedSubpath}${qs ? `?${qs}` : ''}`;
    }
  }
  return app(req as Parameters<typeof app>[0], res as Parameters<typeof app>[1]);
}
