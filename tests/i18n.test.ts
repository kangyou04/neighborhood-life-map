import test from "node:test";
import assert from "node:assert/strict";
import { translate,translations,validLanguage } from "../src/lib/i18n";
test("curated translations preserve placeholders for all three languages",()=>{
  for(const [key,values] of Object.entries(translations)){
    const placeholders=[...key.matchAll(/\{\w+\}/g)].map(m=>m[0]).sort();
    assert.equal(values.length,3);
    for(const value of values){assert.ok(value.trim());assert.deepEqual([...value.matchAll(/\{\w+\}/g)].map(m=>m[0]).sort(),placeholders,key);}
  }
});
test("language selection and dynamic counts preserve original official names",()=>{
  assert.equal(validLanguage("fr"),"ko");assert.equal(validLanguage("zh-CN"),"zh-CN");
  assert.equal(translate("시설 4,968곳","en"),"4,968 facilities");
  assert.equal(translate("3등급","en"),"Grade 3");
  assert.equal(translate("테헤란로108길29","ja"),"테헤란로108길29");
  assert.equal(translate("검색","zh-CN"),"搜索");
  assert.equal(translate("시설 {count}곳","ko",{count:10}),"시설 10곳");
});
