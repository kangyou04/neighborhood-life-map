import test from "node:test";
import assert from "node:assert/strict";
import {readRecords} from "../src/ingestion/files";
import {adapterFor} from "../src/ingestion/adapters";
import {visibleCategories,parseSearch} from "../src/lib/categories";
import {searchSchema} from "../src/lib/validation";
test("administrative snapshots have 25 district offices and 53 correctly located centers",async()=>{
  for(const [source,file,count] of [["seoul-district-office","seoul-district-offices.json",25],["mapo-community-center","mapo-community-centers.json",16],["geumcheon-community-center","geumcheon-community-centers.json",10],["songpa-community-center","songpa-community-centers.json",27]] as const){
    const adapter=adapterFor(source),rows=await readRecords(`data/official/${file}`);assert.equal(rows.length,count);
    const normalized=rows.map(row=>adapter.normalize(row,{}));
    assert.equal(new Set(normalized.map(f=>f.id)).size,count);
    for(const f of normalized){assert.ok(f.latitude!>37&&f.latitude!<38);assert.ok(f.longitude!>126&&f.longitude!<128);assert.ok(f.source_reference_date);assert.ok(f.road_address?.startsWith("서울특별시"));assert.equal(f.category,source==="seoul-district-office"?"DISTRICT_OFFICE":"COMMUNITY_CENTER");}
    if(source==="seoul-district-office"){
      const dongjak=normalized.find(f=>f.name==="동작구청")!;assert.equal(dongjak.road_address,"서울특별시 동작구 장승배기로 70");assert.ok(dongjak.latitude!<37.51);
      assert.equal(normalized.find(f=>f.name==="광진구청")!.road_address,"서울특별시 광진구 아차산로 400");
      assert.throws(()=>adapter.normalize({시설명:"강남구청역",주소:"서울특별시 강남구",latitude:37.5,longitude:127},{}));
    }
    if(source==="mapo-community-center")for(const f of normalized){assert.match(f.phone!,/^02-3153-\d{4}$/);assert.equal(f.weekday_hours,"09:00-18:00");assert.equal(f.closed_days,"토·일·공휴일");assert.ok(f.attributes["연락처 확인 출처"]);assert.deepEqual(f.raw_data,rows[normalized.indexOf(f)]);}
    if(source==="songpa-community-center"){assert.equal(normalized[0].latitude,37.4965037);assert.equal(normalized[0].longitude,127.1098575);assert.equal(normalized[0].raw_data.위도,"127.1098575");}
  }
});
test("all category chips including administrative facilities can be combined",()=>{
  assert.equal(searchSchema.safeParse({categories:visibleCategories.map(c=>c.key).join(",")}).success,true);
  assert.equal(parseSearch("주민센터").category?.key,"community-center");
  assert.equal(parseSearch("구청").category?.key,"district-office");
});
