import "./env";
import assert from "node:assert/strict";
import {getPool} from "../src/db/connection";
const base="http://127.0.0.1:3000",pool=getPool();
try{
 const expected=(await pool.query("SELECT count(*)::int AS n FROM facilities WHERE category='CHILDCARE' AND COALESCE(attributes->>'운영상태','')<>'폐지'")).rows[0].n;
 const childcare=await (await fetch(`${base}/api/facilities?category=childcare&limit=100`)).json();
 assert.equal(childcare.available,true);assert.equal(childcare.total,expected);assert.equal(childcare.facilities.some((f:{attributes:Record<string,string>})=>f.attributes.운영상태==="폐지"),false);
 for(const q of ["Mapo community center","麻浦区 居民中心","麻浦区 住民センター"]){const result=await (await fetch(`${base}/api/facilities?q=${encodeURIComponent(q)}&limit=100`)).json();assert.equal(result.total,16);for(const f of result.facilities){assert.match(f.phone,/^02-3153-\d{4}$/);assert.equal(f.weekday_hours,"09:00-18:00");assert.match(f.homepage_url,/^https:\/\/www\.mapo\.go\.kr\/site\//);}}
 const status=await (await fetch(`${base}/api/data-status`)).json();assert.ok(status.coverage.length>0);assert.equal(status.coverage.some((r:{category:string})=>r.category==="FIRE_119"),false);assert.ok(status.refresh.length>0);
 console.log(JSON.stringify({status:"passed",multilingualSearches:3,mapoVerifiedContacts:16,operatingChildcare:expected,dataStatus:true}));
}finally{await pool.end();}
