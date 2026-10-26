import {searchSchema} from "./validation";

// Sharing preserves user-selected map state; analytics continues to strip it.
export function buildShareUrl(value:string,origin:string):string {
  const current=new URL(value,origin),shared=new URL(current.pathname,origin);
  const parsed=searchSchema.safeParse(Object.fromEntries(current.searchParams));
  if(parsed.success)for(const [key,value] of Object.entries(parsed.data)){
    if(value!==undefined&&value!==""&&!(key==="page"&&value===1))shared.searchParams.set(key,String(value));
  }
  return shared.href;
}
