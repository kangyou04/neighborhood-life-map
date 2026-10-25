import test from "node:test";
import assert from "node:assert/strict";
import {bikeFacility,coordinates,discoveryFacility,filterDiscovery,parkingFacility,performanceFacility,rentalFacility,restroomFacility,discoverySelection} from "../src/lib/discovery";
import {searchSchema} from "../src/lib/validation";
import {placePath} from "../src/lib/types";
const at="2026-10-25T12:00:00.000Z";
test("five discovery layers accept single and mixed filters and infer Korean intents",()=>{
  for(const key of ["restroom","parking","bike","rental","performance"]){assert.equal(searchSchema.safeParse({category:key}).success,true);assert.deepEqual(discoverySelection(searchSchema.parse({category:key})),[key]);}
  assert.equal(searchSchema.safeParse({categories:"restroom,parking,bike,rental,performance,subway"}).success,true);
  assert.deepEqual(discoverySelection(searchSchema.parse({q:"종로구 화장실"})),["restroom"]);
});
test("missing, swapped and non-Korean coordinates never become map markers",()=>{
  for(const [lat,lng]of [[null,127],["",127],[0,0],[127,37.5],["x",127]])assert.equal(coordinates(lat,lng),null);
  assert.equal(restroomFacility({objectid:1,conts_name:"화장실",coord_y:0,coord_x:0},at),null);
});
test("only explicitly free rental spaces qualify, including a real official deep link",()=>{
  const row={freeYnNm:"Y",rsrcNo:"CK23Q3200332",rsrcDcd:"CPS001.002",rsrcClsCd:"010101",rsrcNm:"회의실",laVal:37.5665,loVal:126.978};
  assert.equal(rentalFacility({...row,freeYnNm:"N"},at),null);
  assert.equal(rentalFacility({...row,freeYnNm:null},at),null);
  assert.equal(rentalFacility({...row,rsrcClsCd:"020000"},at),null);
  const f=rentalFacility(row,at)!;assert.equal(f.fee_status,"FREE");assert.match(f.reservation_url!,/rsrc_no=CK23Q3200332/);assert.match(placePath(f),/^\/discover\/discovery-/);
});
test("parking zero price does not imply free, bikes retain zero availability",()=>{
  const p=parkingFacility({id:"101",name:"공영주차장",latitude:37.5665,longitude:126.978,feeInfo:"유료",basicCharge:0,basicTime:5},at)!;
  assert.equal(p.is_free,false);assert.equal(p.fee_status,"PAID");assert.equal(p.attributes["빈자리"],"실시간 잔여면 정보 미제공");
  const b=bikeFacility({station_id:"ST-1",station_name:"청계광장",latitude:37.5665,longitude:126.978,available_bikes:0,empty_docks:3},at)!;
  assert.equal(b.attributes["대여 가능 자전거"],"0대");assert.equal(bikeFacility({available_bikes:-1,empty_docks:0},at),null);
});
test("viewport, radius and free-only filters exclude unrelated facilities",()=>{
  const near=discoveryFacility("rental","near","무료 회의실",37.5665,126.978,{fee_status:"FREE",road_address:"서울 종로구"})!;
  const far=discoveryFacility("rental","far","무료 회의실",37.6,127.1,{fee_status:"FREE"})!;
  assert.deepEqual(filterDiscovery([near,far],searchSchema.parse({category:"rental",lat:37.5665,lng:126.978,radius:500})).map(f=>f.slug),["near"]);
  assert.deepEqual(filterDiscovery([near,far],searchSchema.parse({bbox:"126.97,37.56,126.99,37.57"})).map(f=>f.slug),["near"]);
  assert.equal(filterDiscovery([near,{...near,fee_status:"UNKNOWN"}],searchSchema.parse({free:"1"})).length,1);
});
test("performance pricing and booking use the official detail instead of guessed free status",()=>{
  const show={mt20id:"PF123",prfnm:"공연",pcseguidance:"전석 25,000원",prfpdfrom:"2026.10.25",prfpdto:"2026.11.01",relates:{relate:{relateurl:"javascript:alert(1)"}}};
  const venue={la:37.5665,lo:126.978,adres:"서울 중구"};
  const paid=performanceFacility(show,venue,at)!;assert.equal(paid.fee_status,"PAID");assert.equal(paid.reservation_url,null);
  assert.equal(performanceFacility({...show,pcseguidance:"전석무료"},venue,at)!.fee_status,"FREE");
  assert.equal(paid.attributes["종료일"],"2026-11-01");
});
