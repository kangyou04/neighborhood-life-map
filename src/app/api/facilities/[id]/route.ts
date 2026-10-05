import { NextResponse } from "next/server";
import {getFacility} from "@/services/facilities";
import {securityLimit} from "@/services/security-limit";
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id))return NextResponse.json({error:"Invalid facility"},{status:400});
 try{
 if(!await securityLimit('facility-detail',600))return NextResponse.json({error:'Too many requests'},{status:429,headers:{'Retry-After':'60','Cache-Control':'no-store'}});
 const facility=await getFacility(id,true);
 return NextResponse.json(facility||{error:"Not found"},{status:facility?200:404,headers:{"Cache-Control":"public, max-age=60"}});
 }catch{return NextResponse.json({error:'Facility unavailable'},{status:503,headers:{'Cache-Control':'no-store','Retry-After':'60'}});}
}
