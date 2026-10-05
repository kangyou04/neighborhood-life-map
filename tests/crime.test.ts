import test from "node:test";
import assert from "node:assert/strict";
import { parseCrimeRow,parseCrimeNumber,crimeGrade,crimeGradeText } from "../src/lib/crime";
import { readFileSync } from "node:fs";
test("official crime safety grades preserve source grades and separate reference years",()=>{
  const raw=JSON.parse(readFileSync(new URL("../data/official/seoul-crime-safety-grades.json",import.meta.url),"utf8"));
  assert.equal(Object.keys(raw.grades).length,25);assert.equal(raw.publication_year,2025);assert.equal(raw.statistics_year,2024);
  assert.equal(raw.grades.종로구,5);assert.equal(raw.grades.도봉구,1);assert.equal(raw.grades.강동구,2);
  assert.ok(Object.values(raw.grades).every(grade=>crimeGrade(grade)!==null));
  for(const grade of [null,undefined,0,6,2.5,"1"])assert.equal(crimeGrade(grade),null);
  assert.equal(crimeGradeText(null),"등급 미확인");
});
test("crime statistics preserve missing counts and allow arrests from other reporting periods",()=>{
  const row=["","테스트구","15","20","1","2","2","3","3","4","4","5","5","6"];
  assert.equal(parseCrimeRow(row).counts.합계.arrested,20);
  assert.equal(parseCrimeNumber("-"),null);assert.equal(parseCrimeNumber("0"),0);
  assert.throws(()=>parseCrimeRow([...row.slice(0,2),"16",...row.slice(3)]));
  assert.throws(()=>parseCrimeRow(["","소계",...row.slice(2)]));
});
