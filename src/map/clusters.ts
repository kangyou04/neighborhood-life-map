import type { Facility } from "../lib/types";
export function groupFacilities(rows:Facility[],project:(f:Facility)=>{x:number;y:number},size=48){
 const groups=new Map<string,Facility[]>();
 for(const row of rows){if(row.latitude===null||row.longitude===null||row.coordinate_quality==="INVALID"||row.coordinate_quality==="SUSPECT")continue;const p=project(row),key=`${Math.floor(p.x/size)},${Math.floor(p.y/size)}`;const group=groups.get(key)||[];group.push(row);groups.set(key,group);}
 return [...groups.values()];
}
