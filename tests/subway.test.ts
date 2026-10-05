import test from "node:test";
import assert from "node:assert/strict";
import {arrivalSchema,positionSchema,arrivalEstimate,subwayReceivedTime,groupArrivals,validLocalizedStationName} from "../src/lib/subway";
const row=arrivalSchema.parse({subwayId:1002,updnLine:"상행",trainLineNm:"성수 - 다음역",statnId:1002000222,statnNm:"강남",barvlDt:180,recptnDt:"2026-10-05 18:00:00",arvlCd:99});
test("official seconds use KST receive time and elapsed time",()=>{
 const received=Date.parse("2026-10-05T09:00:00Z");assert.equal(subwayReceivedTime(row.recptnDt),received);
 assert.equal(arrivalEstimate(row,received+61000).minutes,2);
});
test("zero, expired, missing and stale arrival times never invent minutes",()=>{
 const now=subwayReceivedTime(row.recptnDt);
 assert.equal(arrivalEstimate({...row,barvlDt:"0",arvlCd:"1"},now).minutes,null);
 assert.equal(arrivalEstimate({...row,barvlDt:"0",arvlCd:"1"},now).status,"subway.arrived");
 assert.equal(arrivalEstimate({...row,barvlDt:"10"},now+11000).minutes,null);
 assert.equal(arrivalEstimate(row,now+121000).stale,true);
 assert.equal(arrivalEstimate(row,now+121000).minutes,null);
 assert.equal(arrivalEstimate({...row,recptnDt:"invalid"},now).minutes,null);
});
test("official position status accepts numeric fields but rejects absent station",()=>{
 const parsed=positionSchema.parse({subwayId:1002,subwayNm:"2호선",statnId:123,statnNm:"강남",trainNo:234,recptnDt:row.recptnDt,updnLine:0,statnTnm:"성수",trainSttus:2});
 assert.equal(parsed.trainSttus,"2");assert.equal(positionSchema.safeParse({...parsed,statnNm:undefined}).success,false);
});

test("future provider timestamps do not invent fresh arrivals",()=>{
 const received=subwayReceivedTime(row.recptnDt);
 assert.equal(arrivalEstimate(row,received-240000).age,null);
 assert.equal(arrivalEstimate(row,received-240000).minutes,null);
 assert.equal(arrivalEstimate(row,received-20000).age,0);
});
test("directions retain every train separately within each line",()=>{
 const rows=[row,{...row,updnLine:"하행"},{...row,subwayId:"1077"},{...row,barvlDt:"300"}];
 const groups=groupArrivals(rows);assert.equal(groups.length,2);assert.equal(groups[0].directions.size,2);assert.equal(groups.flatMap(g=>[...g.directions.values()].flat()).length,4);
});

import {subwayText,subwayDirection,subwayLineName} from '../src/lib/subway-i18n';
test('all four subway languages render copy, direction and line labels',()=>{
 assert.equal(subwayText('zh-CN','minutes',{minutes:2}),'2分钟');assert.equal(subwayText('ja','arrivals'),'リアルタイム到着');
 assert.equal(subwayDirection('en','내선'),'Inner loop');assert.equal(subwayDirection('ja','상행'),'上り');
 assert.equal(subwayLineName('zh-CN','2호선','Line 2'),'2号线');assert.equal(subwayLineName('en','신분당선',null),'Shinbundang Line');
});

test('corrupt official localized names fall back without printing broken letters',()=>{
 assert.equal(validLocalizedStationName('쒧室渡口'),null);assert.equal(validLocalizedStationName('?水'),null);assert.equal(validLocalizedStationName('新沙'),'新沙');assert.equal(validLocalizedStationName('ソンス'),'ソンス');
});
