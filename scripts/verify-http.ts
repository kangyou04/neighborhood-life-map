import assert from "node:assert/strict";
const base=process.env.VERIFY_BASE_URL||"http://127.0.0.1:3000";
let checks=0;
async function api(query:string){const response=await fetch(`${base}/api/facilities?${query}`);assert.equal(response.status,200);return response.json();}
for(const query of ["lat=37","radius=2000&lat=37&lng=127","bbox=128,38,127,37","limit=1.5","limit=101","category=made-up"]){assert.equal((await fetch(`${base}/api/facilities?${query}`)).status,400);checks++;}
const search=await api(`q=${encodeURIComponent("성수동 그늘막")}&limit=5`);assert.ok(search.total>=41);assert.equal(search.facilities.length,5);assert.ok(search.facilities.every((f:{category:string;raw_data?:unknown})=>f.category==="SHADE"&&f.raw_data===undefined));checks++;
const free=await api("category=museum&free=1&limit=100");assert.ok(free.total>0);assert.ok(free.facilities.every((f:{fee_status:string})=>f.fee_status==="FREE"));checks++;
for(const radius of [500,1000,3000]){const result=await api(`category=shade&lat=37.54&lng=127.05&radius=${radius}&limit=100`);assert.ok(result.total>0);assert.ok(result.facilities.every((f:{distance_m:number})=>f.distance_m<=radius));assert.deepEqual(result.facilities.map((f:{distance_m:number})=>f.distance_m),result.facilities.map((f:{distance_m:number})=>f.distance_m).sort((a:number,b:number)=>a-b));checks++;}
const events=await api("category=exhibition");assert.ok(events.available);checks++;
for(const path of ["/","/search?category=childcare","/search?category=exhibition","/sources","/robots.txt","/sitemap.xml","/sitemaps/0.xml"]){const response=await fetch(`${base}${path}`);assert.equal(response.status,200);const body=await response.text();assert.ok(body.length>100);if(path==="/sitemap.xml")assert.ok(body.includes("<urlset")||body.includes("<sitemapindex"));checks++;}
assert.equal((await fetch(`${base}/region/no-such-region/childcare`)).status,404);checks++;
const detail=`/place/${search.facilities[0].slug}-${search.facilities[0].id}`,html=await (await fetch(`${base}${detail}`)).text();assert.ok(html.includes(search.facilities[0].name));assert.ok(html.includes('rel="canonical"'));assert.ok(html.includes('BreadcrumbList'));assert.ok(html.includes('데이터 출처'));checks++;
console.log(JSON.stringify({base,checks,status:"passed",shadeTotal:search.total,freeMuseumTotal:free.total}));
