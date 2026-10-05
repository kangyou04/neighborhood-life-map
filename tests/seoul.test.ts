import test from "node:test";
import assert from "node:assert/strict";
import { SeoulChildcareAdapter,SeoulCultureAdapter,SeoulExhibitionAdapter } from "../src/ingestion/seoul-adapters";
test("Seoul childcare keeps original status, identity, phones and provenance",()=>{
  const raw={STCODE:"11110000100",CRNAME:"테스트",CRADDR:"서울특별시 종로구 테스트로 1",SIGUNNAME:"종로구",CRTYPENAME:"국공립",CRSTATUSNAME:"폐지",CRTELNO:"119",LA:"37.57",LO:"126.98",DATASTDRDT:"2026-10-05"};
  const f=new SeoulChildcareAdapter().normalize(raw,{});
  assert.equal(f.source_id,"seoul-childcare");assert.equal(f.subcategory,"PUBLIC");assert.equal(f.attributes.운영상태,"폐지");assert.equal(f.phone,null);assert.equal(f.raw_data,raw);assert.equal(f.sigungu,"종로구");
});
test("Seoul cultural coordinates follow documented axes and do not invent reservations",()=>{
  const f=new SeoulCultureAdapter().normalize({NUM:1,FAC_NAME:"미술관",SUBJCODE:"미술관/갤러리",ADDR:"서울특별시 중구 예술로 1",X_COORD:37.57,Y_COORD:126.98,HOMEPAGE:"https://example.com",ENTRFREE:"무료",ENTR_FEE:"특별전 유료"},{});
  assert.equal(f.category,"ART_MUSEUM");assert.equal(f.latitude,37.57);assert.equal(f.longitude,126.98);assert.equal(f.reservation_url,null);assert.notEqual(f.fee_status,"FREE");
});
test("Seoul exhibitions keep official event identity and correct date-only period",()=>{
  const f=new SeoulExhibitionAdapter().normalize({TITLE:"전시",DATE:"2026-10-01~2026-10-31",HMPG_ADDR:"https://culture.seoul.go.kr/view.do?cultcode=42",PLACE:"문화관",LAT:37.57,LOT:126.98,IS_FREE:"유료"},{});
  assert.equal(f.start_date,"2026-10-01");assert.equal(f.end_date,"2026-10-31");assert.equal(f.event_type,"EXHIBITION");assert.equal(f.latitude,37.57);assert.equal(f.reservation_url,null);assert.ok(!("coordinate_status" in f));
  const ambiguous=new SeoulExhibitionAdapter().normalize({TITLE:"전시",DATE:"2026-10-01~2026-10-31",IS_FREE:"무료",USE_FEE:"특별전 5000원"},{});
  assert.notEqual(ambiguous.is_free,true);
});
