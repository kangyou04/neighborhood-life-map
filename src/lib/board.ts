import { z } from "zod";
export const boardSchema=z.object({
  password:z.string().min(8).max(128),
  facility_id:z.string().uuid().optional(),
  error_type:z.enum(["location","phone","hours","closed","other"]).optional(),
  kind:z.enum(["suggestion","error"]),
  title:z.string().trim().min(3).max(100),
  content:z.string().trim().min(10).max(3000),
  nickname:z.string().trim().max(30).transform(value=>value||"익명"),
}).strict().refine(v=>!v.facility_id||v.kind==="error"&&!!v.error_type,{message:"Facility reports need an error type"});
export type BoardInput=z.infer<typeof boardSchema>;
export interface BoardPost extends Omit<BoardInput,"password"> {id:string;created_at:string;status?:keyof typeof boardStatuses;operator_reply?:string;processed_at?:string|null;author_editable?:boolean}
export const boardStatuses={received:"접수",reviewing:"확인중",resolved:"해결"} as const;
export const boardKinds={suggestion:"건의사항",error:"오류 신고"} as const;
export function boardPage(value:string|null){const page=Number(value||1);return Number.isSafeInteger(page)&&page>=1&&page<=10000?page:1;}
// Numeric Korean standard time is identical in Node and browser ICU implementations.
export function boardTimestamp(value:string){return `${new Date(new Date(value).getTime()+9*60*60*1000).toISOString().slice(0,16).replace("T"," ")} (KST)`;}

export const boardAuthorSchema=z.object({id:z.string().uuid(),password:z.string().min(8).max(128)}).strict();
export const boardEditSchema=boardAuthorSchema.extend({title:z.string().trim().min(3).max(100),content:z.string().trim().min(10).max(3000)});
