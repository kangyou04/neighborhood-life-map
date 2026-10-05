import assert from "node:assert/strict";
const base="http://127.0.0.1:3000",bbox="126.75,37.4,127.2,37.75";
async function facilities(category:string){const bounds=category==="free"?"124,33,132,39.5":bbox;const response=await fetch(`${base}/api/facilities?category=${category}&bbox=${bounds}&limit=100`);assert.equal(response.status,200);return response.json();}
for(const category of ["free","police","fire","shade","snow-box","childcare","museum","art-museum","culture","community-center","district-office"]){
  const result=await facilities(category);assert.ok(result.facilities.length>0,`${category}: no markers`);
  assert.ok(result.facilities.every((f:{latitude:number|null;longitude:number|null})=>f.latitude!==null&&f.longitude!==null));
  if(category==="fire")assert.deepEqual([...new Set(result.facilities.map((f:{category:string})=>f.category))].sort(),["FIRE_119","FIRE_STATION"]);
  if(category==="shade")assert.ok(new Set(result.facilities.map((f:{sigungu:string})=>f.sigungu)).size>=20);
  if(category==="community-center")assert.equal(result.total,53);
  if(category==="district-office")assert.equal(result.total,25);
  console.log(JSON.stringify({category,total:result.total,markers:result.facilities.length}));
}
const multi=await (await fetch(`${base}/api/facilities?categories=police,fire,shade,snow-box&bbox=${bbox}&limit=100`)).json();
assert.deepEqual([...new Set(multi.facilities.map((f:{category:string})=>f.category))].sort(),["FIRE_119","FIRE_STATION","POLICE","SHADE","SNOW_BOX"]);
const administrative=await(await fetch(`${base}/api/facilities?categories=community-center,district-office&bbox=${bbox}&limit=100`)).json();
assert.equal(administrative.total,78);assert.equal(administrative.facilities.length,78);
assert.deepEqual([...new Set(administrative.facilities.map((f:{category:string})=>f.category))].sort(),["COMMUNITY_CENTER","DISTRICT_OFFICE"]);
const board=await fetch(`${base}/api/board`);assert.equal(board.status,200);assert.ok(Array.isArray((await board.json()).posts));
const oldSources=await fetch(`${base}/sources`,{redirect:"manual"});assert.equal(oldSources.status,307);assert.equal(oldSources.headers.get("location"),"/board");
const crime=await(await fetch(`${base}/api/crime`)).json();assert.equal(crime.statistics.length,25);assert.equal(new Set(crime.statistics.map((r:{district:string})=>r.district)).size,25);
const weatherResponse=await fetch(`${base}/api/weather?lat=37.56&lng=126.98`);assert.equal(weatherResponse.status,200);const weather=await weatherResponse.json();assert.equal(weather.source,"Open-Meteo");assert.equal(typeof weather.snowExpected,"boolean");
assert.equal((await fetch(`${base}/api/weather?lat=90&lng=127`)).status,400);
console.log(JSON.stringify({status:"passed",crimeDistricts:crime.statistics.length,weatherSource:weather.source,multipleCategories:true}));
