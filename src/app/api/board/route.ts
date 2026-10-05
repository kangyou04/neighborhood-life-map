import {siteUrl} from "@/lib/site-url";
import { NextResponse,type NextRequest } from "next/server";
import {boundedText,BodyLimitError,sameOriginMutation} from "@/lib/http-security";
import {securityLimit} from "@/services/security-limit";
import { randomUUID } from "node:crypto";
import { boardSchema,boardPage,boardAuthorSchema,boardEditSchema } from "@/lib/board";
import { createBoard,listBoard,changeBoard } from "@/services/board";
export async function GET(request:NextRequest){try{if(!await securityLimit("board-read",300))return NextResponse.json({error:"Too many requests"},{status:429,headers:{"Retry-After":"60","Cache-Control":"no-store"}});return NextResponse.json(await listBoard(boardPage(request.nextUrl.searchParams.get("page"))),{headers:{"Cache-Control":"no-store"}});}catch{return NextResponse.json({error:"게시글을 불러오지 못했습니다."},{status:503});}}
export async function POST(request:NextRequest){
  // Next's dev server normalizes nextUrl's hostname; compare the browser origin against the actual request host.
  if(!sameOriginMutation(request.headers,request.nextUrl.protocol))return NextResponse.json({error:"허용되지 않은 요청입니다."},{status:403});
  if(!request.headers.get("content-type")?.startsWith("application/json"))return NextResponse.json({error:"올바른 형식으로 작성해 주세요."},{status:415});
  let input;try{const raw=await boundedText(request,16000);input=boardSchema.safeParse(JSON.parse(raw));}catch(error){return NextResponse.json({error:"작성 내용을 확인해 주세요."},{status:error instanceof BodyLimitError?413:400});}
  if(!input.success)return NextResponse.json({error:"제목은 3~100자, 내용은 10~3000자, 닉네임은 30자 이하로 작성해 주세요."},{status:400});
  const cookie=request.cookies.get("board-visitor")?.value;
  const visitor=cookie&&/^[a-f0-9-]{36}$/.test(cookie)?cookie:randomUUID();
  try{
    const post=await createBoard(input.data,visitor);
    if(!post)return NextResponse.json({error:"잠시 후 다시 등록해 주세요."},{status:429,headers:{"Retry-After":"60"}});
    const response=NextResponse.json({post},{status:201,headers:{"Cache-Control":"no-store"}});
    response.cookies.set("board-visitor",visitor,{httpOnly:true,sameSite:"strict",secure:process.env.NODE_ENV==="production"?siteUrl().startsWith("https://"):request.nextUrl.protocol==="https:",path:"/api/board",maxAge:86400});return response;
  }catch{return NextResponse.json({error:"등록하지 못했습니다. 작성한 내용은 유지됩니다."},{status:503});}
}

async function authorChange(request:NextRequest,editing:boolean){
 if(!sameOriginMutation(request.headers,request.nextUrl.protocol))return NextResponse.json({error:'허용되지 않은 요청입니다.'},{status:403});
 if(!request.headers.get('content-type')?.startsWith('application/json'))return NextResponse.json({error:'올바른 형식으로 작성해 주세요.'},{status:415});
 let input;try{const raw=await boundedText(request,16000);input=(editing?boardEditSchema:boardAuthorSchema).safeParse(JSON.parse(raw));}catch(error){return NextResponse.json({error:'작성 내용을 확인해 주세요.'},{status:error instanceof BodyLimitError?413:400});}
 if(!input.success)return NextResponse.json({error:'비밀번호는 8~128자로 입력해 주세요. 제목과 내용을 확인해 주세요.'},{status:400});
 const cookie=request.cookies.get('board-visitor')?.value,visitor=cookie&&/^[a-f0-9-]{36}$/.test(cookie)?cookie:randomUUID();
 try{const data=input.data,result=await changeBoard(data.id,data.password,visitor,editing&&'title' in data&&'content' in data?{title:data.title as string,content:data.content as string}:null);const response=NextResponse.json(result,{status:result.status,headers:{'Cache-Control':'no-store',...(result.status===429?{'Retry-After':'60'}:{})}});response.cookies.set('board-visitor',visitor,{httpOnly:true,sameSite:'strict',secure:process.env.NODE_ENV==='production'?siteUrl().startsWith('https://'):request.nextUrl.protocol==='https:',path:'/api/board',maxAge:86400});return response;}catch{return NextResponse.json({error:'처리하지 못했습니다. 잠시 후 다시 시도해 주세요.'},{status:503});}
}
export async function PATCH(request:NextRequest){return authorChange(request,true);}
export async function DELETE(request:NextRequest){return authorChange(request,false);}
