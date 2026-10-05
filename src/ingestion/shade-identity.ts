import { createHash } from "node:crypto";
import { field,normalizedText } from "./normalize";
import type { RawRecord } from "./files";
export function shadeIdentity(raw:RawRecord){
  const management=[field(raw,"시군구"),field(raw,"읍면동(행정동)"),field(raw,"관리번호")].filter(Boolean).join("|");
  const location=[field(raw,"도로명주소")||field(raw,"지번주소")||field(raw,"설치장소명"),field(raw,"위도"),field(raw,"경도")].map(v=>normalizedText(v||"")).join("|");
  return `${management}|location:${createHash("sha256").update(location).digest("hex").slice(0,24)}`;
}
