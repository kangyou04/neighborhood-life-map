import assert from "node:assert/strict";
const base="http://127.0.0.1:3000/api/facilities",bbox="127.06735610961914,37.508227953662114,127.22545623779298,37.626468564368615";
async function load(query:string){const response=await fetch(`${base}?${query}&bbox=${bbox}&limit=100`);assert.equal(response.status,200);const data=await response.json();assert.ok(data.available);return data;}
const multi=await load("categories=free"),single=await load("category=free");
assert.ok(multi.total>0);assert.equal(single.total,multi.total);
assert.ok(multi.facilities.every((f:{fee_status:string})=>f.fee_status==="FREE"));
assert.ok(multi.facilities.some((f:{category:string})=>f.category==="MUSEUM"));
const combined=await load("categories=free,police");assert.ok(combined.facilities.some((f:{category:string})=>f.category==="POLICE"));
assert.ok(combined.facilities.every((f:{category:string;fee_status:string})=>f.category==="POLICE"||f.fee_status==="FREE"));
console.log(JSON.stringify({status:"passed",freeTotal:multi.total,freeMarkers:multi.facilities.length,combinedTotal:combined.total}));
