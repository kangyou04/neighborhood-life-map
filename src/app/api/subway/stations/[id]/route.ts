import {NextResponse} from "next/server";
import {getSubwayStation} from "@/services/subway";
import {securityLimit} from "@/services/security-limit";
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;if(!/^\d{1,8}$/.test(id))return NextResponse.json({error:"Invalid station"},{status:400});
 try{if(!await securityLimit('station-detail',300))return NextResponse.json({error:'Too many requests'},{status:429,headers:{'Retry-After':'60','Cache-Control':'no-store'}});const station=await getSubwayStation(id);return NextResponse.json(station||{error:"Not found"},{status:station?200:404,headers:{"Cache-Control":"public, max-age=3600"}});
 }catch{return NextResponse.json({error:"Station unavailable"},{status:503,headers:{"Cache-Control":"no-store","Retry-After":"60"}});}
}
