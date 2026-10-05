import { normalizePhone } from "./actions";
const gangdongSource="https://www.gangdong.go.kr/web/newportal/contents/gdp_004_001_001_001";
const localNumbers:Record<string,string>={강일동:"02-3425-7400",천호1동:"02-3425-7670",천호2동:"02-3425-7700",천호3동:"02-3425-7730",명일1동:"02-3425-7460",명일2동:"02-3425-7490",고덕1동:"02-3425-7520",고덕2동:"02-3425-7550",길동:"02-3425-7850",암사1동:"02-3425-7580",암사2동:"02-3425-7610",암사3동:"02-3425-7640",둔촌1동:"02-3425-7880",둔촌2동:"02-3425-7910",성내1동:"02-3425-7760",성내2동:"02-3425-7790",성내3동:"02-3425-7820"};
export function snowContact(f:{category?:string;source_id?:string;management_agency?:string|null;sigungu?:string|null}){
  if(f.category!=="SNOW_BOX")return null;
  const agency=f.management_agency?.trim()||"관리기관 미제공";
  if(f.source_id==="snow"&&localNumbers[agency])return {agency,department:`${agency} 주민센터`,phone:normalizePhone(localNumbers[agency])!,sourceUrl:gangdongSource,fallback:false};
  if(f.source_id==="snow"&&agency==="강남구")return {agency,department:"강남구 도로관리과 도로관리팀",phone:normalizePhone("02-3423-6562")!,sourceUrl:"https://www.law.go.kr/LSW/ordinInfoP.do?ordinSeq=1542865",fallback:false};
  if(f.source_id==="snow"&&agency==="도로과"&&f.sigungu==="강동구")return {agency,department:"강동구 도로과",phone:normalizePhone("02-3425-6340")!,sourceUrl:gangdongSource,fallback:false};
  if(f.source_id!=="snow")return {agency,department:null,phone:null,sourceUrl:null,fallback:false};
  return {agency,department:"서울시 120 다산콜센터",phone:normalizePhone("02-731-2120")!,sourceUrl:"https://www.seoul.go.kr/seoul/seoul.do",fallback:true};
}
