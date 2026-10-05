export class BodyLimitError extends Error {}

// Enforce the limit while reading, including chunked bodies without Content-Length.
export async function boundedText(message: Request | Response, maxBytes: number) {
  const declared = message.headers.get('content-length');
  if (declared && Number(declared) > maxBytes) throw new BodyLimitError('Body exceeds limit');
  if (!message.body) return '';
  const reader = message.body.getReader(), decoder = new TextDecoder('utf-8', {fatal:true});
  let size = 0, text = '';
  try {
    while (true) {
      const {done,value} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) throw new BodyLimitError('Body exceeds limit');
      text += decoder.decode(value,{stream:true});
    }
    return text + decoder.decode();
  } catch (error) {
    // A provider of the stream must not delay the rejection by delaying cancel().
    void reader.cancel().catch(()=>{});
    throw error;
  } finally { reader.releaseLock(); }
}

export function sameOriginMutation(headers: Headers, protocol: string, production = process.env.NODE_ENV === 'production', siteUrl = process.env.SITE_URL||(process.env.VERCEL_URL?`https://${process.env.VERCEL_URL}`:undefined)) {
  if (headers.get('sec-fetch-site') === 'cross-site') return false;
  const origin = headers.get('origin'), host = headers.get('host');
  if (!origin || !host) return false;
  try {
    const expected = production ? new URL(siteUrl || '').origin : `${protocol}//${host}`;
    // Development is local only; a forged Host must not authorize another website.
    if (!production && !['localhost','127.0.0.1','[::1]'].includes(new URL(expected).hostname)) return false;
    return origin === expected;
  } catch { return false; }
}

export function contentSecurityPolicy(nonce: string, development: boolean, https: boolean) {
  if (!/^[A-Za-z0-9+/=]+$/.test(nonce)) throw new Error('Invalid nonce');
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${development ? " 'unsafe-eval'" : ''}`,
    // Leaflet positions markers with inline styles; scripts remain nonce restricted.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' https: data: blob:", "font-src 'self'",
    `connect-src 'self'${/^G-[A-Z0-9]+$/.test(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID||process.env.GOOGLE_ANALYTICS_ID||'') ? ' https://www.google-analytics.com https://region1.google-analytics.com https://www.googletagmanager.com' : ''}${development ? ' ws: wss:' : ''}`,
    "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
    ...(https ? ['upgrade-insecure-requests'] : []),
  ].join('; ');
}
