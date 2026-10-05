import test from "node:test";
import assert from "node:assert/strict";
import {parseSearch} from "../src/lib/categories";
import {groupFacilities} from "../src/map/clusters";
import type {Facility} from "../src/lib/types";
test("curated multilingual category and district search",()=>{
 for(const query of ["Mapo community center","麻浦区 居民中心","麻浦区 住民センター"]){const result=parseSearch(query);assert.equal(result.category?.key,"community-center");assert.deepEqual(result.terms,["마포구"]);}
 assert.equal(parseSearch("Gangnam art museum").category?.key,"art-museum");
 assert.equal(parseSearch("free museum").freeOnly,true);
 assert.deepEqual(parseSearch("GangnamTower").terms,["GangnamTower"]);
});
test("clusters retain every located facility and split on zoom",()=>{
 const rows=[{id:"a",latitude:1,longitude:1},{id:"b",latitude:1,longitude:1},{id:"c",latitude:null,longitude:null}] as Facility[];
 assert.equal(groupFacilities(rows,()=>({x:20,y:20})).length,1);
 assert.equal(groupFacilities(rows,f=>({x:f.id==="a"?20:60,y:20})).length,2);
 assert.equal(groupFacilities(rows,()=>({x:20,y:20}))[0].length,2);
});

test("attached Korean category words retain the neighborhood",()=>{
 assert.equal(parseSearch("성수동그늘막").category?.key,"shade");
 assert.deepEqual(parseSearch("잠실제설함").terms,["잠실"]);
 assert.equal(parseSearch("강동경찰서").category?.key,"police");
 assert.equal(parseSearch("성수무료전시").eventSearch,true);
 assert.equal(parseSearch("성수무료전시").freeOnly,true);
});
