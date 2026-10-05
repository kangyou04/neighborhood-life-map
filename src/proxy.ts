import {siteUrl} from "./lib/site-url";
import {randomBytes} from 'node:crypto';
import {NextResponse,type NextRequest} from 'next/server';
import {contentSecurityPolicy} from './lib/http-security';

export function proxy(request:NextRequest) {
  const nonce=randomBytes(16).toString('base64');
  const https=siteUrl().startsWith('https://');
  const policy=contentSecurityPolicy(nonce,process.env.NODE_ENV==='development',https);
  const headers=new Headers(request.headers);
  headers.set('x-nonce',nonce);
  headers.set('x-page-language',request.nextUrl.pathname.startsWith('/en/')?'en':'ko');
  headers.set('Content-Security-Policy',policy);
  const response=NextResponse.next({request:{headers}});
  response.headers.set('Content-Security-Policy',policy);
  response.headers.set('Cache-Control','private, no-store');
  return response;
}
export const config={matcher:'/((?!api|_next/static|_next/image|favicon.ico).*)'};
