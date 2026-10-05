import test from 'node:test';
import assert from 'node:assert/strict';
import {scryptSync} from 'node:crypto';
import {boundedText,BodyLimitError,sameOriginMutation,contentSecurityPolicy} from '../src/lib/http-security';
import {hashBoardPassword,checkBoardPassword} from '../src/services/board-password';
import {seoulPages} from '../src/ingestion/adapters';
import {searchSchema} from '../src/lib/validation';
import {siteUrl,publicIndexing} from '../src/lib/site-url';

test('body limit rejects a chunked upload early and cancels the stream',async()=>{
 let cancelled=false,pulls=0;
 const stream=new ReadableStream({pull(c){pulls++;c.enqueue(new Uint8Array(9000));},cancel(){cancelled=true;}});
 await assert.rejects(boundedText(new Response(stream),16000),BodyLimitError);
 assert.equal(cancelled,true);assert.ok(pulls<=3);
 await assert.rejects(boundedText(new Response(new Uint8Array([0xc3,0x28])),16000),TypeError);
 assert.equal(await boundedText(new Response('정상 JSON'),16000),'정상 JSON');
});
test('CSRF binds production to configured origin and refuses hostile development Host',()=>{
 const h=new Headers({host:'evil.example',origin:'https://evil.example'});
 assert.equal(sameOriginMutation(h,'https:',true,'https://map.example'),false);
 assert.equal(sameOriginMutation(h,'https:',false),false);
 h.set('host','127.0.0.1:3000');h.set('origin','http://127.0.0.1:3000');
 assert.equal(sameOriginMutation(h,'http:',false),true);
 assert.equal(sameOriginMutation(h,'http:',true,undefined),false);
 h.set('origin','https://map.example');
 assert.equal(sameOriginMutation(h,'http:',true,'https://map.example'),true);
 h.set('sec-fetch-site','cross-site');assert.equal(sameOriginMutation(h,'http:',true,'https://map.example'),false);
});
test('production CSP prevents arbitrary scripts and framing while retaining map styling',()=>{
 const policy=contentSecurityPolicy('c2VjdXJl',false,true),scripts=policy.split('; ').find(s=>s.startsWith('script-src'))!;
 assert.ok(scripts.includes("'nonce-c2VjdXJl'"));assert.ok(scripts.includes("'strict-dynamic'"));
 assert.equal(scripts.includes('unsafe-inline'),false);assert.equal(scripts.includes('unsafe-eval'),false);
 assert.ok(policy.includes("frame-ancestors 'none'"));assert.ok(policy.includes('upgrade-insecure-requests'));
 assert.equal(contentSecurityPolicy('c2VjdXJl',true,false).includes('upgrade-insecure-requests'),false);
 assert.throws(()=>contentSecurityPolicy("'; unsafe-inline",false,true));
});
test('board stronger salted hashes preserve old author passwords but reject corrupted formats',async()=>{
 const password='test-only-author-password',salt='0'.repeat(32);
 const legacy=`${salt}:${scryptSync(password,salt,64).toString('hex')}`;
 assert.equal(await checkBoardPassword(password,legacy),true);
 const hashed=await hashBoardPassword(password);
 assert.match(hashed,/^scrypt-v2:[a-f0-9]{32}:[a-f0-9]{128}$/);
 assert.equal(await checkBoardPassword(password,hashed),true);
 assert.equal(await checkBoardPassword('wrong-password',hashed),false);
 assert.equal(await checkBoardPassword(password,`${hashed}:extra`),false);
});
test('credentialed ingestion refuses non-provider origins before making requests',async()=>{
 let calls=0;const fetchFn:typeof fetch=async()=>{calls++;return Response.json({});};
 for(const base of ['https://evil.example','http://openapi.seoul.go.kr','https://user:pass@openapi.seoul.go.kr','https://openapi.seoul.go.kr:8443']){
  await assert.rejects(async()=>{for await(const batch of seoulPages(base,'test-only-key','fixture',fetchFn))void batch;});
 }
 assert.equal(calls,0);
 let redirect:RequestRedirect|undefined;
 for await(const batch of seoulPages('https://openapi.seoul.go.kr','test-only-key','fixture',async(_url,options)=>{redirect=options?.redirect;return Response.json({RESULT:{CODE:'INFO-200'}});}))void batch;
 assert.equal(redirect,'error');
 assert.equal(searchSchema.safeParse({bbox:'1'.repeat(161)}).success,false);
});
test('canonical origins reject embedded credentials and previews are excluded from indexing',()=>{
 const prior={site:process.env.SITE_URL,node:process.env.NODE_ENV,vercel:process.env.VERCEL_ENV,url:process.env.VERCEL_URL};
 try{
  Reflect.set(process.env,'NODE_ENV','production');process.env.SITE_URL='https://map.example';process.env.VERCEL_ENV='production';assert.equal(publicIndexing(),true);
  process.env.VERCEL_ENV='preview';assert.equal(publicIndexing(),false);
  process.env.SITE_URL='http://127.0.0.1:3000';assert.equal(publicIndexing(),false);
  for(const value of ['javascript:alert(1)','https://user:password@map.example','https://map.example/path']){process.env.SITE_URL=value;assert.throws(siteUrl);}
  delete process.env.SITE_URL;process.env.VERCEL_URL='verified-preview.example';assert.equal(siteUrl(),'https://verified-preview.example');
 }finally{
  for(const [key,value] of Object.entries({SITE_URL:prior.site,NODE_ENV:prior.node,VERCEL_ENV:prior.vercel,VERCEL_URL:prior.url})){if(value===undefined)delete process.env[key];else process.env[key]=value;}
 }
});
