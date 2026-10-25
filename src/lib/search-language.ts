// Curated aliases leave official names and addresses unchanged.
const aliases:Record<string,string>={subway:"지하철",exhibition:"전시",
 "public restroom":"화장실",restroom:"화장실",toilet:"화장실",parking:"주차장","seoul bike":"따릉이","rental space":"대여공간",performance:"공연",
 "卫生间":"화장실","停车场":"주차장","公共自行车":"따릉이","演出":"공연","トイレ":"화장실","駐車場":"주차장","タルンイ":"따릉이","公演":"공연",
 "community center":"주민센터","district office":"구청","police station":"경찰","fire station":"소방","snow box":"제설함","shade shelter":"그늘막","art museum":"미술관",childcare:"어린이집",nursery:"어린이집",museum:"박물관",police:"경찰",fire:"소방",shade:"그늘막",free:"무료",
 "居民中心":"주민센터","区政府":"구청","警察局":"경찰","消防站":"소방","除雪箱":"제설함","遮阳棚":"그늘막","幼儿园":"어린이집","博物馆":"박물관","美术馆":"미술관","免费":"무료",
 "住民センター":"주민센터","区役所":"구청","警察署":"경찰","消防署":"소방","日よけ":"그늘막","保育園":"어린이집","博物館":"박물관","美術館":"미술관","無料":"무료",
 seoul:"서울",首尔:"서울",ソウル:"서울",gangnam:"강남구",江南区:"강남구",songpa:"송파구",松坡区:"송파구",mapo:"마포구",麻浦区:"마포구",geumcheon:"금천구",金川区:"금천구",衿川区:"금천구",
 钟路区:"종로구",鍾路区:"종로구",中区:"중구",龙山区:"용산구",龍山区:"용산구",城东区:"성동구",城東区:"성동구",广津区:"광진구",廣津区:"광진구",东大门区:"동대문구",東大門区:"동대문구",中浪区:"중랑구",城北区:"성북구",江北区:"강북구",道峰区:"도봉구",芦原区:"노원구",蘆原区:"노원구",恩平区:"은평구",西大门区:"서대문구",西大門区:"서대문구",阳川区:"양천구",陽川区:"양천구",江西区:"강서구",九老区:"구로구",永登浦区:"영등포구",铜雀区:"동작구",銅雀区:"동작구",冠岳区:"관악구",瑞草区:"서초구",江东区:"강동구",江東区:"강동구",
 jongno:"종로구",jung:"중구",yongsan:"용산구",seongdong:"성동구",gwangjin:"광진구",dongdaemun:"동대문구",jungnang:"중랑구",seongbuk:"성북구",gangbuk:"강북구",dobong:"도봉구",nowon:"노원구",eunpyeong:"은평구",seodaemun:"서대문구",yangcheon:"양천구",gangseo:"강서구",guro:"구로구",yeongdeungpo:"영등포구",dongjak:"동작구",gwanak:"관악구",seocho:"서초구",gangdong:"강동구",
};
export function normalizeSearchLanguage(query:string){
 let value=query.normalize("NFKC");
 for(const [alias,korean] of Object.entries(aliases).sort((a,b)=>b[0].length-a[0].length)){
  const escaped=alias.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  value=value.replace(new RegExp(/^[a-z ]+$/.test(alias)?`\\b${escaped}\\b`:escaped,"gi"),korean);
 }
 return value;
}
