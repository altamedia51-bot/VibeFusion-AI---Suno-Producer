import type { IncomingMessage, ServerResponse } from 'http';

interface VercelResponse extends ServerResponse {
  status?: (statusCode: number) => VercelResponse;
  json?: (data: unknown) => VercelResponse;
}

export default function handler(_req: IncomingMessage, res: VercelResponse) {
  res.setHeader?.('Access-Control-Allow-Origin', '*');
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    return res.status(200).json({ status: 'ok' });
  }
  res.statusCode = 200;
  res.setHeader?.('Content-Type', 'application/json');
  res.end?.(JSON.stringify({ status: 'ok' }));
}
