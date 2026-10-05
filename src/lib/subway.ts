import {z} from "zod";
const scalar=z.union([z.string(),z.number()]).transform(String);
export const arrivalSchema=z.object({subwayId:scalar,updnLine:scalar,trainLineNm:scalar,statnId:scalar,statnNm:scalar,barvlDt:scalar,recptnDt:scalar,arvlCd:scalar,arvlMsg2:scalar.optional(),bstatnNm:scalar.optional(),btrainNo:scalar.optional(),lstcarAt:scalar.optional(),statnTid:scalar.optional()});
export const positionSchema=z.object({subwayId:scalar,subwayNm:scalar,statnId:scalar,statnNm:scalar,trainNo:scalar,recptnDt:scalar,updnLine:scalar,statnTnm:scalar,trainSttus:scalar,lstcarAt:scalar.optional()});
export type SubwayArrival=z.infer<typeof arrivalSchema>;
export type SubwayPosition=z.infer<typeof positionSchema>;
export function subwayReceivedTime(value:string){return /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value)?Date.parse(value.replace(' ','T')+'+09:00'):NaN;}
export function subwayReceivedAge(value:string,now=Date.now()){
 const age=(now-subwayReceivedTime(value))/1000;
 return Number.isFinite(age)&&age>=-30?Math.max(0,age):null;
}
export function groupArrivals(rows:SubwayArrival[]){
 const groups=new Map<string,{lineId:string;directions:Map<string,SubwayArrival[]>}>();
 for(const row of rows){let group=groups.get(row.subwayId);if(!group){group={lineId:row.subwayId,directions:new Map()};groups.set(row.subwayId,group);}const list=group.directions.get(row.updnLine)||[];list.push(row);group.directions.set(row.updnLine,list);}
 return [...groups.values()];
}
export function arrivalEstimate(row:SubwayArrival,now=Date.now()){
 const age=subwayReceivedAge(row.recptnDt,now);
 const seconds=Number(row.barvlDt),status=({"0":"subway.entering","1":"subway.arrived","2":"subway.departed","3":"subway.previousDeparted","4":"subway.previousEntering","5":"subway.previousArrived"} as Record<string,string>)[row.arvlCd]||'subway.timeUnknown';
 return {age,stale:age===null||age>120,status,minutes:age!==null&&age<=120&&seconds>0&&Number.isFinite(seconds)&&seconds>age?Math.ceil((seconds-age)/60):null};
}
export const lineColors:Record<string,string>={"1":"#0052A4","2":"#00A84D","3":"#EF7C1C","4":"#00A5DE","5":"#996CAC","6":"#CD7C2F","7":"#747F00","8":"#E6186C","9":"#BDB092","신분당":"#D4003B","신분당선":"#D4003B","1077":"#D4003B","수인분당":"#F5A200","경의중앙":"#77C4A3","공항":"#0090D2","경춘":"#0C8E72","경강":"#003DA5","우이신설":"#B7C452","서해":"#8FC31F","신림":"#6789CA"};

export function subwayLineColor(name:string){return lineColors[name.replace(/호선$/,"")]||lineColors[name]||"#69757c";}

export function validLocalizedStationName(value:unknown){return typeof value==='string'&&value.trim()&&!/[?\uFFFD\uAC00-\uD7AF]/u.test(value)?value:null;}
