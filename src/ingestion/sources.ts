export const sources = {
  "seoul-subway": {id:"seoul-subway",name:"서울시 역사마스터 정보",provider:"서울특별시 TOPIS",url:"https://data.seoul.go.kr/dataList/OA-21232/S/1/datasetView.do",license:"공공누리 제1유형: 출처표시",adapter:"SubwayStaticAdapter"},
  "seoul-district-office": {id:"seoul-district-office",name:"서울시 시설물 정보(구청)",provider:"서울특별시",url:"https://data.seoul.go.kr/dataList/OA-21698/A/1/datasetView.do",license:"공공누리 제1유형: 출처표시",adapter:"AdministrativeFacilityAdapter"},
  "mapo-community-center": {id:"mapo-community-center",name:"마포구 동주민센터 공간정보데이터 현황",provider:"서울특별시 마포구",url:"https://www.data.go.kr/data/15116534/fileData.do",license:"이용허락범위 제한 없음",adapter:"AdministrativeFacilityAdapter"},
  "geumcheon-community-center": {id:"geumcheon-community-center",name:"금천구 주민센터 현황",provider:"서울특별시 금천구",url:"https://www.data.go.kr/data/15116643/fileData.do",license:"이용허락범위 제한 없음",adapter:"AdministrativeFacilityAdapter"},
  "songpa-community-center": {id:"songpa-community-center",name:"송파구 동주민센터 현황",provider:"서울특별시 송파구",url:"https://www.data.go.kr/data/15116616/fileData.do",license:"이용허락범위 제한 없음",adapter:"AdministrativeFacilityAdapter"},
  "seoul-childcare": {id:"seoul-childcare",name:"서울시 어린이집 정보(표준 데이터)",provider:"서울특별시·어린이집정보공개포털",url:"https://data.seoul.go.kr/dataList/OA-20300/S/1/datasetView.do",license:"공공누리 제4유형: 출처표시·상업적 이용금지·변경금지",adapter:"SeoulChildcareAdapter"},
  "seoul-culture": {id:"seoul-culture",name:"서울시 문화공간 정보",provider:"서울특별시",url:"https://data.seoul.go.kr/dataList/OA-15487/S/1/datasetView.do",license:"공공누리 제1유형: 출처표시",adapter:"SeoulCultureAdapter"},
  "seoul-exhibition": {id:"seoul-exhibition",name:"서울시 문화행사 정보(전시/미술)",provider:"서울특별시",url:"https://data.seoul.go.kr/dataList/OA-15486/S/1/datasetView.do",license:"공공누리 제1유형: 출처표시",adapter:"SeoulExhibitionAdapter"},
  public: { id: "public", name: "전국공공시설개방정보표준데이터", provider: "행정안전부·지방자치단체", url: "https://www.data.go.kr/data/15013117/standard.do", license: null, adapter: "PublicFacilityAdapter" },
  police: { id: "police", name: "공통POI(경찰)", provider: "행정안전부", url: "https://www.data.go.kr/data/15150669/openapi.do", license: "이용허락범위 제한 없음", adapter: "PolicePoiAdapter" },
  "police-file": { id: "police-file", name: "경찰청 전국 지구대·파출소", provider: "경찰청", url: "https://www.data.go.kr/data/15077036/fileData.do", license: "이용허락범위 제한 없음", adapter: "PolicePoiAdapter" },
  fire: { id: "fire", name: "소방청 시도 소방서 현황", provider: "소방청", url: "https://www.data.go.kr/data/15048243/fileData.do", license: "이용허락범위 제한 없음", adapter: "FireStationAdapter" },
  "119": { id: "119", name: "소방청 119안전센터 현황", provider: "소방청", url: "https://www.data.go.kr/data/15065056/fileData.do", license: "이용허락범위 제한 없음", adapter: "Fire119Adapter" },
  shade: { id: "shade", name: "서울시 그늘막 현황", provider: "서울특별시", url: "https://data.seoul.go.kr/dataList/OA-22309/F/1/datasetView.do", license: "공공누리 제1유형: 출처표시", adapter: "SeoulShadeAdapter" },
  snow: { id: "snow", name: "서울시 제설함 위치정보", provider: "서울특별시", url: "https://data.seoul.go.kr/dataList/OA-22648/S/1/datasetView.do", license: "공공누리 제1유형: 출처표시", adapter: "SeoulSnowBoxAdapter" },
  childcare: {id:"childcare",name:"전국 어린이집 정보",provider:"교육부·한국사회보장정보원",url:"https://www.data.go.kr/data/3065251/openapi.do",license:"공공누리 제1유형: 출처표시",adapter:"ChildcareAdapter"},
  museum: {id:"museum",name:"전국박물관미술관정보표준데이터",provider:"문화체육관광부·지방자치단체",url:"https://www.data.go.kr/data/15017323/standard.do",license:null,adapter:"MuseumArtAdapter"},
  exhibition: {id:"exhibition",name:"전시정보(통합)",provider:"문화체육관광부·한국문화정보원",url:"https://www.culture.go.kr/data/openapi/openapiView.do?id=598",license:null,adapter:"ExhibitionAdapter"},
} as const;
export type SourceKey = keyof typeof sources;
export type Source = typeof sources[SourceKey];
