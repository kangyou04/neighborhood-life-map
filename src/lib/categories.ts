import { normalizeSearchLanguage } from "./search-language";
export const categories = [
  {key:"restroom",category:"RESTROOM",label:"화장실",description:"공중·개방화장실",icon:"restroom",color:"blue",aliases:["화장실","공중화장실","개방화장실"]},
  {key:"parking",category:"PARKING",label:"주차장",description:"공영주차장·요금·운영시간",icon:"parking",color:"blue",aliases:["주차장","공영주차장","주차"]},
  {key:"bike",category:"BIKE",label:"따릉이",description:"대여소·대여 가능 자전거",icon:"bike",color:"green",aliases:["따릉이","자전거대여소"]},
  {key:"rental",category:"RENTAL_SPACE",label:"무료 대여공간",description:"무료 회의실·공공 대관공간",icon:"building",color:"green",aliases:["대여공간","대관","회의실"]},
  {key:"performance",category:"PERFORMANCE",label:"공연",description:"서울 공연 일정·공연장",icon:"theater",color:"purple",aliases:["공연","연극","뮤지컬","콘서트"]},
  {key:"subway",category:"SUBWAY_STATION",label:"지하철",description:"역·노선·실시간 도착",icon:"train",color:"blue",aliases:["지하철","지하철역","역"]},
  { key: "free", category: "PUBLIC_FACILITY", label: "무료시설", description: "함께 쓰는 공공 공간", icon: "building", color: "green", aliases: ["무료", "무료시설", "공공시설"] },
  { key: "police", category: "POLICE", label: "경찰", description: "우리 동네를 지키는 곳", icon: "shield", color: "blue", aliases: ["경찰", "경찰서", "지구대", "파출소"] },
  { key: "fire", category: "FIRE_STATION", label: "소방·119", description: "소방서·119안전센터 찾기", icon: "flame", color: "red", aliases: ["소방", "소방서"] },
  { key: "119", category: "FIRE_119", label: "119", description: "119안전센터 위치", icon: "cross", color: "orange", aliases: ["119", "119안전센터", "안전센터"] },
  { key: "shade", category: "SHADE", label: "그늘막", description: "잠시 쉬어가는 그늘", icon: "umbrella", color: "purple", aliases: ["그늘", "그늘막"] },
  { key: "snow-box", category: "SNOW_BOX", label: "제설함", description: "눈 오는 날 필요한 곳", icon: "snow", color: "cyan", aliases: ["제설", "제설함"] },
  { key: "childcare", category: "CHILDCARE", label: "어린이집", description: "아이와 함께하는 동네", icon: "building", color: "orange", aliases: ["어린이집", "보육"] },
  { key: "museum", category: "MUSEUM", label: "박물관", description: "동네에서 만나는 역사", icon: "building", color: "green", aliases: ["박물관"] },
  { key: "art-museum", category: "ART_MUSEUM", label: "미술관", description: "가까이에서 만나는 예술", icon: "painting", color: "purple", aliases: ["미술관"] },
  { key: "culture", category: "CULTURAL_FACILITY", label: "문화", description: "박물관·미술관·전시", icon: "theater", color: "purple", aliases: ["문화", "문화시설"] },
  { key: "community-center", category: "COMMUNITY_CENTER", label: "주민센터", description: "가까운 동 주민센터", icon: "building", color: "blue", aliases: ["주민센터", "동주민센터", "동사무소", "행정복지센터"] },
  { key: "district-office", category: "DISTRICT_OFFICE", label: "구청", description: "우리 지역 구청", icon: "building", color: "green", aliases: ["구청"] },
] as const;
export type Category = typeof categories[number]["category"];
export type CategoryKey = typeof categories[number]["key"];
export const visibleCategories=categories.filter(c=>c.key!=="119");
export function selectedCategories(input:{categories?:string;category?:string}) {return [...new Set((input.categories?.split(",")|| (input.category?[input.category]:[])).filter(key=>!["exhibition","free-exhibition"].includes(key)).map(key=>key==="119"?"fire":key==="free-museum"?"museum":key))];}
export function toggleCategory(input:{categories?:string;category?:string},key:string) {const selected=selectedCategories(input);return selected.includes(key)?selected.filter(k=>k!==key):[...selected,key];}
export const categoryByKey = (key?: string) => categories.find(c => c.key === key);
export const categoryByValue = (value: string) => categories.find(c => c.category === value);
export function parseSearch(query: string, selected?: string) {
  query=normalizeSearchLanguage(query);
  // Separate explicit Korean search intents even when typed without spaces.
  query=query.replace(/(공중화장실|개방화장실|화장실|공영주차장|주차장|따릉이|대여공간|회의실|공연|연극|뮤지컬|콘서트|그늘막|제설함|경찰서|지구대|파출소|어린이집|미술관|박물관|주민센터|구청|무료|전시회|전시)/g," $1 ");
  const tokens = query.trim().split(/\s+/).filter(Boolean);
  const inferred = [...categories.filter(c=>["childcare","museum","art-museum","culture","community-center","district-office","subway"].includes(c.key)),...categories.filter(c=>!["childcare","museum","art-museum","culture","community-center","district-office","subway"].includes(c.key))].find(c => tokens.some(t => (c.aliases as readonly string[]).includes(t)));
  const category = categoryByKey(selected) ?? inferred;
  const freeOnly = tokens.includes("무료") || selected==="free-museum";
  const subtype: "PUBLIC"|"PRIVATE"|"HOME"|"WORKPLACE"|undefined = tokens.includes("국공립")?"PUBLIC":tokens.includes("민간")?"PRIVATE":tokens.includes("가정")?"HOME":tokens.includes("직장")?"WORKPLACE":undefined;
  const terms = tokens.filter(t => (!category || !(category.aliases as readonly string[]).includes(t)) && !["무료","국공립","민간","가정","직장"].includes(t));
  // Preserve subtype-specific searches instead of returning every police facility.
  if (inferred?.key === "police") {
    for (const t of tokens) if (["경찰서", "지구대", "파출소"].includes(t)) terms.push(t);
  }
  const eventSearch = ["exhibition","free-exhibition"].includes(selected||"") || tokens.some(t=>["전시","전시회"].includes(t));
  const period: "weekend"|"week"|"month"|undefined = /이번\s*주말/.test(query)?"weekend":/이번\s*주/.test(query)?"week":/이번\s*달/.test(query)?"month":undefined;
  return { eventSearch, period, category:selected==="free-museum"?categoryByKey("museum"):category, terms, freeOnly, subtype };
}
