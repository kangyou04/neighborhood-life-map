import {securityLimit} from "@/services/security-limit";
import {NextResponse} from "next/server";
import {subwayRealtime} from "@/services/subway-realtime";
export async function GET(request:Request){
 const q=new URL(request.url).searchParams,kind=q.get('kind'),id=q.get('id');
 if(!['arrival','position'].includes(kind||'')||!id||id.length>40||!/^[-가-힣A-Za-z0-9]+$/.test(id))return NextResponse.json({error:'Invalid subway request'},{status:400});
 try{if(!await securityLimit("subway-realtime",300))return NextResponse.json({error:"Too many requests"},{status:429,headers:{"Retry-After":"60","Cache-Control":"no-store"}});return NextResponse.json(await subwayRealtime(kind as 'arrival'|'position',id),{headers:{'Cache-Control':'public, max-age=15, stale-while-revalidate=45'}});}
 catch{return NextResponse.json({error:'subway.unavailable'},{status:503,headers:{'Retry-After':'60','Cache-Control':'no-store'}});}
}
