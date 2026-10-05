import type { MapHandle } from "./provider";
export function locateMap(map:Pick<MapHandle,"moveTo">,geolocation:Pick<Geolocation,"getCurrentPosition">|undefined,onStatus:(message:string)=>void,isActive:()=>boolean){
  if(!geolocation){onStatus("이 브라우저에서는 위치를 확인할 수 없습니다.");return;}
  geolocation.getCurrentPosition(position=>{
    if(!isActive())return;
    map.moveTo(position.coords.latitude,position.coords.longitude);
    onStatus("현재 위치를 중심으로 지도를 표시합니다.");
  },()=>{if(isActive())onStatus("위치를 확인하지 못했습니다. 동네 검색이나 내 주변 찾기를 이용하세요.");},{timeout:10000,maximumAge:60000});
}
