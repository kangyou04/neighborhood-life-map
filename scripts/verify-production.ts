import './env';
import assert from 'node:assert/strict';
import {createHmac,randomBytes} from 'node:crypto';
import {writeFile,mkdir} from 'node:fs/promises';
import {getPool} from '../src/db/connection';
const base=process.env.VERIFY_BASE_URL||'http://127.0.0.1:3000';
// Never send a signed administrator session to an arbitrary verification target.
assert.equal(new URL(base).origin,new URL(process.env.SITE_URL||'http://127.0.0.1:3000').origin,'Verification target must match SITE_URL');
const checks:{check:string;status:string}[]=[];
const pass=(check:string)=>checks.push({check,status:'PASS'});
async function get(path:string,status=200){const response=await fetch(new URL(path,base),{signal:AbortSignal.timeout(20000)});assert.equal(response.status,status,path);return response;}
async function html(path:string){const response=await get(path),body=await response.text();assert.ok(body.includes('<title>')&&body.includes('name="description"'),path);return {response,body};}
try{
 const first=await html('/map'),second=await html('/map');
 const nonce=(r:Response)=>r.headers.get('content-security-policy')?.match(/'nonce-([^']+)'/)?.[1];
 assert.ok(nonce(first.response));assert.notEqual(nonce(first.response),nonce(second.response));
 const scripts=first.response.headers.get('content-security-policy')!.split(';').find(v=>v.trim().startsWith('script-src'))!;
 assert.equal(scripts.includes('unsafe-inline'),false);assert.equal(scripts.includes('unsafe-eval'),false);
 assert.equal(first.response.headers.get('x-frame-options'),'DENY');assert.equal(first.response.headers.get('x-content-type-options'),'nosniff');
 assert.ok(first.body.includes(`nonce="${nonce(first.response)}"`));pass('Production CSP: unique nonce, no unsafe script execution, anti-framing');
 await get('/place/missing-00000000-0000-0000-0000-000000000000',404);
 await get('/exhibition/missing-00000000-0000-0000-0000-000000000000',404);
 await get('/subway/99999999',404);await get('/region/no-such-region',404);
 await get('/region/no-such-region/childcare',404);pass('Missing facility / exhibition / station / region return 404');
 for(const query of ['bbox=1,2,3,4&limit=0','zoom=20&bbox=126,37,127,38','categories=subway,invalid','q='+encodeURIComponent('a'.repeat(121))])await get('/api/facilities?'+query,400);
 await get('/api/subway/realtime?kind=arrival&id=invalid!',400);pass('Invalid map and realtime input rejected');
 for(const category of ['free','police','fire','119','shade','snow-box','childcare','museum','art-museum','culture','community-center','district-office','subway']){
  const value=await (await get('/api/facilities?category='+category+'&limit=5')).json();
  assert.ok(value.available&&value.total>0&&value.facilities.length<=5,category);
  assert.ok(value.facilities.every((f:Record<string,unknown>)=>!('raw_data' in f)));
 }
 pass('All 13 facility filter aliases return real data within the marker limit');
 const sample=await (await get('/api/facilities?category=museum&limit=1')).json();
 const facility=sample.facilities[0],detail=await html(`/place/${facility.slug}-${facility.id}`);
 assert.ok(detail.body.includes('rel="canonical"')&&detail.body.includes('BreadcrumbList'));
 assert.ok(detail.body.includes(`nonce="${nonce(detail.response)}" type="application/ld+json"`));pass('Facility metadata and structured data nonce');
 const regional=await html(`/region/${facility.region_id}/museum`);
 assert.ok(regional.body.includes('rel="canonical"'));pass('Regional metadata');
 const station=await html('/subway/0222');assert.ok(station.body.includes('Gangnam')&&station.body.includes('rel="canonical"'));pass('Subway metadata and English station name');
 const subway=await (await get('/api/facilities?q=Gangnam%20Station&categories=subway&limit=5')).json();assert.ok(subway.facilities.some((s:{name:string})=>s.name==='강남'));pass('English station search');
 await get('/robots.txt');await get('/sitemap.xml');await get('/sitemaps/0.xml');await get('/sitemaps/999999.xml',404);pass('Robots and bounded sitemap routes');
 const pool=getPool(),event=(await pool.query('SELECT id,slug FROM events ORDER BY id LIMIT 1')).rows[0];
 if(event){const page=await html(`/exhibition/${event.slug}-${event.id}`);assert.ok(page.body.includes('rel="canonical"'));pass('Official exhibition detail metadata');}
 else checks.push({check:'Positive exhibition detail: no official record in local DB',status:'NOT AVAILABLE'});
 const admin=await (await get('/admin/data-health')).text();assert.ok(admin.includes('name="password"')&&!admin.includes('<h2>익명 검색 집계'));pass('Admin data unavailable without session');
 const secret=process.env.ADMIN_DATA_HEALTH_SECRET;
 if(secret&&secret.length>=32){
  const payload=`${Date.now()+3600000}.${randomBytes(16).toString('hex')}`;
  const cookie=`${payload}.${createHmac('sha256',secret).update(payload).digest('hex')}`;
  const privatePage=await fetch(new URL('/admin/data-health',base),{headers:{cookie:`data-health-session=${cookie}`}});
  assert.equal(privatePage.status,200);assert.ok((await privatePage.text()).includes('<h2>익명 검색 집계'));
  const tampered=await fetch(new URL('/admin/data-health',base),{headers:{cookie:`data-health-session=${cookie}.extra`}});
  assert.ok((await tampered.text()).includes('name="password"'));pass('Signed admin session accepted; trailing-data forgery refused');
 }
 for(const method of ['POST','PATCH','DELETE']){
  const rejected=await fetch(new URL('/api/board',base),{method,headers:{origin:'https://attacker.example','content-type':'application/json'},body:'{}'});assert.equal(rejected.status,403);
 }
 const large=await fetch(new URL('/api/board',base),{method:'POST',headers:{origin:new URL(base).origin,'content-type':'application/json'},body:JSON.stringify({content:'x'.repeat(17000)})});assert.equal(large.status,413);pass('Board CSRF and oversized bodies blocked over HTTP');
 if(process.argv.includes('--with-board-mutations')){
  assert.ok(['localhost','127.0.0.1'].includes(new URL(base).hostname),'Test mutations are local-only');
  let id:string|undefined;
  const request=(method:string,value:unknown)=>fetch(new URL('/api/board',base),{method,headers:{origin:new URL(base).origin,'content-type':'application/json'},body:JSON.stringify(value)});
  const password='local-test-only-author-password';
  try{
   const created=await request('POST',{kind:'suggestion',title:'security-test-public-beta',content:'Local disposable security verification post.',nickname:'test',password});
   assert.equal(created.status,201);id=(await created.json()).post.id;
   assert.equal((await request('PATCH',{id,password:'wrong-test-password',title:'security-test-edited',content:'Only the author may change this post.'})).status,403);
   assert.equal((await request('PATCH',{id,password,title:'security-test-edited',content:'Only the author may change this post.'})).status,200);
   assert.equal((await request('DELETE',{id,password:'wrong-test-password'})).status,403);
   assert.equal((await request('DELETE',{id,password})).status,200);pass('Production board author password: create, edit, delete and denial');
  }finally{if(id)await pool.query("DELETE FROM board_posts WHERE id=$1 AND nickname='test' AND title IN ('security-test-public-beta','security-test-edited')",[id]);}
 }
 await mkdir('work',{recursive:true});await writeFile('work/production-http-results.json',JSON.stringify({base,checks},null,2));
 console.log(JSON.stringify({checks:checks.filter(c=>c.status==='PASS').length,unavailable:checks.filter(c=>c.status==='NOT AVAILABLE').length,status:'PASS'}));
}finally{await getPool().end();}
