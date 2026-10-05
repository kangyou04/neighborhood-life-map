import { shadeIdentity } from "../src/ingestion/shade-identity";
import { standardPages } from "../src/ingestion/standard-api";
import test from "node:test";
import assert from "node:assert/strict";
import { classifyFees } from "../src/lib/fees";
import { eventStatus,dateRange,todayKorea } from "../src/lib/event-dates";
import { normalizePhone,facilityActions } from "../src/lib/actions";
import { safeWebUrl,searchSchema } from "../src/lib/validation";
import { parseSearch } from "../src/lib/categories";
import { parseCsv } from "../src/ingestion/files";
import { parseXmlItems } from "../src/ingestion/xml";
import { ChildcareAdapter } from "../src/ingestion/childcare-adapter";
import { MuseumArtAdapter } from "../src/ingestion/museum-adapter";
import { ExhibitionAdapter } from "../src/ingestion/exhibition-adapter";
import { PublicFacilityAdapter,SeoulSnowBoxAdapter,seoulPages } from "../src/ingestion/adapters";
import { KakaoGeocodingProvider } from "../src/ingestion/geocoding";
import { coordinates,referenceDate } from "../src/ingestion/normalize";
// Synthetic fixtures are parser tests only; never loaded into the public database.
test("fees: blank/null/discount ambiguity never becomes free",()=>{
  for(const value of [null,"",undefined,"문의","만 65세 무료"])assert.equal(classifyFees([value]),"UNKNOWN");
  assert.equal(classifyFees(["무료","0","0원"]),"FREE");assert.equal(classifyFees(["1000","500","0"]),"PARTIALLY_FREE");assert.equal(classifyFees(["1000","500","200"]),"PAID");assert.equal(classifyFees(["0","0","0"],"특별전 별도 요금"),"UNKNOWN");
});
test("event dates include both boundaries and use Korean midnight",()=>{
  assert.equal(todayKorea(new Date("2026-10-04T16:00:00Z")),"2026-10-05");
  assert.equal(eventStatus("2026-10-05","2026-10-05","2026-10-05"),"ONGOING");assert.equal(eventStatus("2026-10-06","2026-10-07","2026-10-05"),"UPCOMING");assert.equal(eventStatus("2026-10-01","2026-10-04","2026-10-05"),"ENDED");assert.equal(eventStatus(null,null),"UNKNOWN");
  assert.deepEqual(dateRange("week","2026-10-05"),{start:"2026-10-05",end:"2026-10-11"});assert.deepEqual(dateRange("weekend","2026-10-05"),{start:"2026-10-10",end:"2026-10-11"});assert.deepEqual(dateRange("weekend","2026-10-11"),{start:"2026-10-11",end:"2026-10-11"});assert.equal(dateRange("month","2026-02-01").end,"2026-02-28");
});
test("calls never use emergency numbers or injected protocols",()=>{
  for(const value of [null,"112","119","javascript:alert(1)","02-123-4567;911","021234567+1"])assert.equal(normalizePhone(value),null);
  assert.deepEqual(normalizePhone("+82 (2) 123-4567"),{display:"02-123-4567",href:"tel:021234567",value:"021234567"});assert.equal(normalizePhone("01012345678")?.display,"010-1234-5678");
});
test("actions hide absent contact/directions/booking and keep website separate",()=>{
  const f={id:"id",slug:"place",name:"테스트 시설",latitude:null,longitude:null,road_address:null,jibun_address:null,address_detail:null,phone:null,homepage_url:"https://openapi.seoul.go.kr",reservation_url:null};
  assert.deepEqual(facilityActions(f).map(a=>a.kind),["homepage","detail"]);assert.equal(facilityActions({...f,road_address:"서울특별시 종로구 테스트로 1"}).find(a=>a.kind==="directions")?.href.includes(encodeURIComponent("서울특별시")),true);
  assert.equal(facilityActions({...f,reservation_url:"javascript:alert(1)"}).some(a=>a.kind==="reservation"),false);
});
test("URL and search validation reject unsafe and incomplete inputs",()=>{
  for(const url of ["javascript:alert(1)","https://user:secret@example.org","file:///c:/test","https://홈페이지 없음"])assert.equal(safeWebUrl(url),null);
  assert.equal(searchSchema.safeParse({lat:37}).success,false);assert.equal(searchSchema.safeParse({lat:37,lng:127,radius:2000}).success,false);assert.equal(searchSchema.safeParse({bbox:"128,38,127,37"}).success,false);assert.equal(searchSchema.safeParse({lat:37,lng:127,radius:500}).success,true);
});
test("Korean searches distinguish culture, childcare subtype and exhibitions",()=>{
  assert.equal(parseSearch("잠실 무료 박물관").category?.key,"museum");assert.equal(parseSearch("종로 무료 미술관").freeOnly,true);assert.equal(parseSearch("성수동 국공립 어린이집").subtype,"PUBLIC");assert.equal(parseSearch("이번 주 무료 전시").eventSearch,true);assert.equal(parseSearch("이번 주말 전시").period,"weekend");assert.deepEqual(parseSearch("성수동 그늘막").terms,["성수동"]);
});
test("CSV parser preserves quoted multiline fields and rejects broken schema",()=>{
  assert.deepEqual(parseCsv('이름,주소\r\n"가,나","첫줄\n둘째줄"'),[{이름:"가,나",주소:"첫줄\n둘째줄"}]);assert.throws(()=>parseCsv('a,a\n1,2'));assert.throws(()=>parseCsv('a,b\n1'));assert.throws(()=>parseCsv('a\n"unterminated'));
});
test("XML parser supports a singleton item, preserves IDs and rejects entities",()=>{
  const result=parseXmlItems('<response><header><resultCode>00</resultCode></header><body><totalCount>1</totalCount><items><item><stcode>00123</stcode><TITLE>A &amp; B</TITLE></item></items></body></response>');assert.equal(result.rows[0].stcode,"00123");assert.equal(result.rows[0].TITLE,"A & B");assert.equal(result.total,1);assert.throws(()=>parseXmlItems('<!DOCTYPE test [<!ENTITY x SYSTEM "file:///secret">]><item>&x;</item>'));
});
test("childcare normalizes actual provider fields, subtype and original payload",()=>{
  const raw={stcode:"fixture-child",crname:"검증 어린이집",craddr:"서울특별시 종로구 테스트로 1",crtypename:"국공립",crstatusname:"정상",crcapat:"20",crchcnt:"10",crfaxno:"02-123-4567",la:"37.5",lo:"127",datastdrdt:"20261005"};const f=new ChildcareAdapter().normalize(raw,{});assert.equal(f.subcategory,"PUBLIC");assert.equal(f.attributes["정원"],"20");assert.equal(f.attributes["운영상태"],"정상");assert.equal(f.source_reference_date,"2026-10-05");assert.deepEqual(f.raw_data,raw);
});
test("museum ownership is preserved; missing fees remain unknown",()=>{
  const raw={시설명:"검증 미술관",박물관미술관구분:"공립",소재지도로명주소:"서울특별시 종로구 테스트로 1",어른관람료:"0",청소년관람료:"0",어린이관람료:"0"};const adapter=new MuseumArtAdapter(),f=adapter.normalize(raw,{});assert.equal(f.category,"ART_MUSEUM");assert.equal(f.attributes.ownership,"공립");assert.equal(f.fee_status,"FREE");assert.equal(adapter.normalize({...raw,어른관람료:""},{}).fee_status,"UNKNOWN");assert.equal(adapter.normalize({...raw,시설명:"이름만 있는 문화관"},{}).category,"CULTURAL_FACILITY");
});
test("exhibition has its own identity, dates, no invented facility or booking URL",()=>{
  const e=new ExhibitionAdapter().normalize({TITLE:"검증전시",LOCAL_ID:"001",CNTC_INSTT_NM:"공식기관",PERIOD:"2026-10-01 ~ 2026-10-31",CHARGE:"무료",URL:"https://openapi.seoul.go.kr",SPATIAL_COVERAGE:"예약은 전화 문의"},{});assert.equal(e.event_type,"EXHIBITION");assert.equal(e.facility_id,null);assert.equal(e.reservation_url,null);assert.equal(e.start_date,"2026-10-01");assert.equal(e.fee_status,"FREE");assert.throws(()=>new ExhibitionAdapter().normalize({TITLE:"missing identity"},{}));
});
test("public facility free requires explicit N; projected snow coordinates are not WGS84",()=>{
  const a=new PublicFacilityAdapter(),raw={개방시설명:"검증 공간",주소:"서울특별시 종로구 테스트로 1"};assert.equal(a.normalize(raw,{}).is_free,null);assert.equal(a.normalize({...raw,유료사용여부:"N"},{}).is_free,true);
  const snow=new SeoulSnowBoxAdapter().normalize({SBOX_NUM:"fixture",MGC_NM:"종로구",G2_XMIN:"200000",G2_YMIN:"400000"},{});assert.equal(snow.latitude,null);assert.equal(snow.coordinate_status,"pending");assert.equal(coordinates({위도:"999",경도:"127"}).coordinate_status,"failed");assert.throws(()=>referenceDate("2026-02-30"));
});
test("Seoul pagination fetches past 1000 and fails safely on provider errors",async()=>{
  const calls:string[]=[];const fake:typeof fetch=async input=>{calls.push(String(input));const first=calls.length===1;return Response.json({viAdvBase:{list_total_count:1001,RESULT:{CODE:"INFO-000"},row:Array.from({length:first?1000:1},(_,i)=>({SBOX_NUM:String(i)}))}});};const batches=[];for await(const rows of seoulPages("https://openapi.seoul.go.kr","fixture-key","viAdvBase",fake))batches.push(rows);assert.equal(batches.flat().length,1001);assert.equal(calls.length,2);assert.ok(calls[1].endsWith('/1001/2000/'));
  await assert.rejects(async()=>{for await(const unused of seoulPages("https://openapi.seoul.go.kr","fixture-key","viAdvBase",async()=>Response.json({RESULT:{CODE:"ERROR-300"}})))void unused;});
});
test("geocoder rejects ambiguous and region-only results",async()=>{
  const provider=new KakaoGeocodingProvider("fixture",async()=>Response.json({meta:{total_count:2},documents:[{x:"127",y:"37",address_type:"ROAD_ADDR"}]}));assert.equal(await provider.geocode("테스트 주소"),null);
  const one=new KakaoGeocodingProvider("fixture",async()=>Response.json({meta:{total_count:1},documents:[{x:"127",y:"37",address_type:"ROAD_ADDR"}]}));assert.deepEqual(await one.geocode("테스트 주소"),{latitude:37,longitude:127});
});

test("reused shade management number must not collapse different locations",()=>{const base={시군구:"중랑구",관리번호:"중화2동-6",위도:"37.59",경도:"127.07"};assert.notEqual(shadeIdentity({...base,지번주소:"중화동 302-57"}),shadeIdentity({...base,지번주소:"중화동 301-1"}));});
test("childcare official contract partitions by area, not invented page numbers",async()=>{
  const prior={key:process.env.CHILDCARE_API_KEY,url:process.env.CHILDCARE_API_URL,areas:process.env.CHILDCARE_AREA_CODES};
  process.env.CHILDCARE_API_KEY="fixture";process.env.CHILDCARE_API_URL="https://api.childcare.go.kr/mediate/rest/cpmsapi030/cpmsapi030/request";process.env.CHILDCARE_AREA_CODES="11110,11200";
  try{const requests:URL[]=[];const adapter=new ChildcareAdapter();const records=[];for await(const rows of adapter.fetch({fetchFn:async input=>{requests.push(new URL(String(input)));return new Response('<response><CODE>00</CODE><item><stcode>00123</stcode><crname>검증 어린이집</crname></item></response>');}}))records.push(...rows);assert.equal(records.length,2);assert.deepEqual(requests.map(u=>u.searchParams.get("arcode")),["11110","11200"]);assert.ok(requests.every(u=>!u.searchParams.has("pageNo")));}finally{for(const [key,value] of [["CHILDCARE_API_KEY",prior.key],["CHILDCARE_API_URL",prior.url],["CHILDCARE_AREA_CODES",prior.areas]]){if(value===undefined)delete process.env[key!];else process.env[key!]=value;}}
});
test("standard API singleton schema maps documented fields and retains original",async()=>{
  const prior=process.env.DATA_GO_KR_API_KEY;process.env.DATA_GO_KR_API_KEY="fixture";
  try{const batches=[];for await(const rows of standardPages("https://api.data.go.kr/openapi/tn_pubr_public_museum_artgr_info_api","schemas/museum.json",async()=>Response.json({response:{header:{resultCode:"00"},body:{totalCount:1,items:{item:{fcltyNm:"검증 박물관",fcltyType:"공립"}}}}})))batches.push(...rows);assert.equal(batches.length,1);assert.equal(batches[0]["시설명"],"검증 박물관");assert.deepEqual(batches[0].__original,{fcltyNm:"검증 박물관",fcltyType:"공립"});}finally{if(prior===undefined)delete process.env.DATA_GO_KR_API_KEY;else process.env.DATA_GO_KR_API_KEY=prior;}
});
test("exhibition XML pagination reaches the second page",async()=>{
  const prior=process.env.CULTURE_API_KEY;process.env.CULTURE_API_KEY="fixture";
  try{let calls=0,total=0;const adapter=new ExhibitionAdapter();for await(const rows of adapter.fetch({fetchFn:async input=>{calls++;assert.equal(new URL(String(input)).searchParams.get("pageNo"),String(calls));const items=Array.from({length:calls===1?100:1},(_,i)=>`<item><TITLE>검증 전시</TITLE><LOCAL_ID>${calls}-${i}</LOCAL_ID></item>`).join("");return new Response(`<response><header><resultCode>00</resultCode></header><body><totalCount>101</totalCount><items>${items}</items></body></response>`);}}))total+=rows.length;assert.equal(total,101);assert.equal(calls,2);}finally{if(prior===undefined)delete process.env.CULTURE_API_KEY;else process.env.CULTURE_API_KEY=prior;}
});
