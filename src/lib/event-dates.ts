export type EventStatus="UPCOMING"|"ONGOING"|"ENDED"|"UNKNOWN";
export function todayKorea(now=new Date()):string{return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit"}).format(now);}
export function eventStatus(start:string|null,end:string|null,today=todayKorea()):EventStatus {
  if(!start||!end)return "UNKNOWN";if(start>today)return "UPCOMING";return end<today?"ENDED":"ONGOING";
}
export function dateRange(period:"current"|"week"|"weekend"|"month"="current",today=todayKorea()){
  const date=new Date(`${today}T00:00:00Z`),day=date.getUTCDay();let start=today,end=today;
  const iso=(d:Date)=>d.toISOString().slice(0,10);
  if(period==="week"){const last=new Date(date);last.setUTCDate(last.getUTCDate()+(7-(day||7)));end=iso(last);}
  if(period==="weekend"){const first=new Date(date);first.setUTCDate(first.getUTCDate()+(day===0?0:6-day));start=iso(first);const last=new Date(first);last.setUTCDate(last.getUTCDate()+(day===0?0:1));end=iso(last);}
  if(period==="month")end=iso(new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)));
  return {start,end};
}
