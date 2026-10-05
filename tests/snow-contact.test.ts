import test from "node:test";import assert from "node:assert/strict";import { snowContact } from "../src/lib/snow-contact";
test("snow contact preserves manager, exact matches verified contacts and separates the city fallback",()=>{
  assert.equal(snowContact({category:"POLICE"}),null);
  const direct=snowContact({category:"SNOW_BOX",source_id:"snow",management_agency:"강일동"})!;assert.equal(direct.phone?.href,"tel:0234257400");assert.equal(direct.fallback,false);
  const fallback=snowContact({category:"SNOW_BOX",source_id:"snow",management_agency:"도로과"})!;assert.equal(fallback.agency,"도로과");assert.equal(fallback.fallback,true);assert.equal(fallback.phone?.href,"tel:027312120");
  assert.equal(snowContact({category:"SNOW_BOX",source_id:"unknown",management_agency:"강일동"})?.phone,null);
});
