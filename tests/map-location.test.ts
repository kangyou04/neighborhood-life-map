import test from "node:test";
import assert from "node:assert/strict";
import { locateMap } from "../src/map/location";
test("allowed device location moves the map; denied and stale requests keep the map",()=>{
  const moves:number[][]=[],messages:string[]=[];
  const map={moveTo:(lat:number,lng:number)=>moves.push([lat,lng])};
  const position={coords:{latitude:37.5,longitude:127}} as GeolocationPosition;
  const allowed:Pick<Geolocation,"getCurrentPosition">={getCurrentPosition:(success,_error,options)=>{assert.equal(options?.timeout,10000);success(position);}};
  locateMap(map,allowed,m=>messages.push(m),()=>true);
  assert.deepEqual(moves,[[37.5,127]]);assert.match(messages[0],/현재 위치/);
  locateMap(map,allowed,m=>messages.push(m),()=>false);assert.equal(moves.length,1);
  const denied:Pick<Geolocation,"getCurrentPosition">={getCurrentPosition:(_success,error)=>error?.({code:1} as GeolocationPositionError)};
  locateMap(map,denied,m=>messages.push(m),()=>true);assert.equal(moves.length,1);assert.match(messages.at(-1)!,/확인하지 못했습니다/);
  locateMap(map,undefined,m=>messages.push(m),()=>true);assert.equal(moves.length,1);assert.match(messages.at(-1)!,/이 브라우저/);
});
