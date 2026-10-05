export type FeeStatus="FREE"|"PAID"|"PARTIALLY_FREE"|"UNKNOWN";
function singleFee(value:unknown):"free"|"paid"|"unknown" {
  if(value===null||value===undefined||String(value).trim()==="")return "unknown";
  const text=String(value).trim();
  if(/^(무료|무료관람|무료입장|0(?:\.0+)?\s*원?)$/.test(text))return "free";
  if(/^\d[\d,]*(?:\.\d+)?\s*원?$/.test(text)&&Number(text.replace(/[,\s원]/g,""))>0)return "paid";
  if(/유료/.test(text)&&!/무료/.test(text))return "paid";
  return "unknown";
}
export function classifyFees(values:unknown[],additional?:unknown):FeeStatus {
  const fees=values.map(singleFee);const extra=String(additional??"").trim();
  if(extra&&singleFee(extra)==="unknown") {
    if(/무료/.test(extra)&&(/유료|\d[\d,]*\s*원/.test(extra)||fees.includes("paid")))return "PARTIALLY_FREE";
    // Conditional discounts and special-exhibition charges prevent a blanket FREE claim.
    return "UNKNOWN";
  }
  if(extra)fees.push(singleFee(extra));
  if(fees.includes("paid")&&fees.includes("free"))return "PARTIALLY_FREE";
  if(fees.every(f=>f==="free")&&fees.length)return "FREE";
  if(fees.includes("unknown"))return "UNKNOWN";
  return fees.includes("paid")?"PAID":"UNKNOWN";
}
export const feeLabel=(status:FeeStatus)=>({FREE:"무료",PAID:"유료",PARTIALLY_FREE:"일부 무료",UNKNOWN:"요금 확인 필요"}[status]);
