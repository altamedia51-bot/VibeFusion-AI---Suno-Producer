import type { IncomingMessage, ServerResponse } from 'http';
import { executeMusicFusion, BackendError, FusionRequestParams } from '../services/fusionBackend.js';

interface VercelRequest extends IncomingMessage {
  body?: unknown;
}

interface VercelResponse extends ServerResponse {
  status?: (statusCode: number) => VercelResponse;
  json?: (data: unknown) => VercelResponse;
}

async function parseBody(req: VercelRequest): Promise<FusionRequestParams> {
  if (req.body) {
    if (typeof req.body === 'string') {
      try {
        return JSON.parse(req.body) as FusionRequestParams;
      } catch {
        return {};
      }
    }
    return req.body as FusionRequestParams;
  }

  return new Promise((resolve) => {
    let data = '';
    req.on?.('data', (chunk: Buffer | string) => {
      data += chunk.toString();
    });
    req.on?.('end', () => {
      try {
        resolve(data ? (JSON.parse(data) as FusionRequestParams) : {});
      } catch {
        resolve({});
      }
    });
    req.on?.('error', () => resolve({}));
  });
}

function sendResponse(res: VercelResponse, statusCode: number, data: unknown) {
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    return res.status(statusCode).json(data);
  }
  res.statusCode = statusCode;
  res.setHeader?.('Content-Type', 'application/json');
  res.end?.(JSON.stringify(data));
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // CORS Support
  res.setHeader?.('Access-Control-Allow-Credentials', 'true');
  res.setHeader?.('Access-Control-Allow-Origin', '*');
  res.setHeader?.('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader?.(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, x-gemini-api-key'
  );

  if (req.method === 'OPTIONS') {
    if (typeof res.status === 'function') {
      return res.status(200).end();
    }
    res.statusCode = 200;
    return res.end?.();
  }

  if (req.method !== 'POST') {
    return sendResponse(res, 405, { error: 'Method Not Allowed. Use POST.' });
  }

  try {
    const body = await parseBody(req);
    const customHeader = req.headers?.['x-gemini-api-key'];
    const apiKey =
      typeof customHeader === 'string' && customHeader.trim()
        ? customHeader.trim()
        : typeof body.apiKey === 'string' && body.apiKey.trim()
        ? body.apiKey.trim()
        : undefined;

    const result = await executeMusicFusion({
      ...body,
      apiKey,
    });
    return sendResponse(res, 200, result);
  } catch (err: unknown) {
    console.error('API /api/music-fusion error:', err);
    if (err instanceof BackendError) {
      return sendResponse(res, err.statusCode, {
        error: err.message,
        retryAfter: err.retryAfter,
      });
    }

    const message = err instanceof Error ? err.message : 'Internal Server Error';
    return sendResponse(res, 500, { error: message });
  }
}
