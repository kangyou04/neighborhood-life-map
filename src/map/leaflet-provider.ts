import { translate } from "../lib/i18n";
import { groupFacilities } from "./clusters";
import type { MapProvider, Bounds } from "./provider";
import { categoryByValue } from "../lib/categories";
import { crimeGrade,crimeGradeText } from "../lib/crime";
const colors:Record<string,string>={green:"#36805a",blue:"#658db5",red:"#c57768",orange:"#c49958",purple:"#9b80b4",cyan:"#639ba7"};
export const leafletProvider:MapProvider={
  async create(container,onBounds,signal) {
    const L=await import("leaflet");
    signal?.throwIfAborted();
    const map=L.map(container,{preferCanvas:false,scrollWheelZoom:true}).setView([37.5665,126.978],12);
    map.attributionControl.setPrefix(false);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',maxZoom:19}).addTo(map);
    const layer=L.layerGroup().addTo(map);
    const crimeLayer=L.layerGroup().addTo(map);
    const notify=()=>{const b=map.getBounds();onBounds([b.getWest(),b.getSouth(),b.getEast(),b.getNorth()] as Bounds,map.getZoom());};
    map.on("moveend",notify);
    queueMicrotask(notify);
    const observer=new ResizeObserver(()=>map.invalidateSize());observer.observe(container);
    let destroyed=false;
    return {
      setAggregates(rows,onSelect,language="ko"){
        layer.clearLayers();
        for(const row of rows){
          const label=document.createElement("button");label.type="button";label.textContent=String(row.count);label.setAttribute("aria-label",`${/[가-힣]/.test(row.key)?row.key+" ":""}${row.count} ${translate("시설",language)}`);label.title=/[가-힣]/.test(row.key)?row.key:"";label.style.cssText="width:100%;height:100%;border:0;background:none;color:inherit;cursor:pointer";
          const marker=L.marker([row.latitude,row.longitude],{icon:L.divIcon({html:label,className:"facility-cluster",iconSize:[36,36]}),keyboard:false}).addTo(layer);
          if(row.count<=10&&row.members?.length){const preview=document.createElement("div");for(const member of row.members){const name=document.createElement("div");name.textContent=member.name;preview.append(name);}marker.bindTooltip(preview);}
          label.onclick=event=>{event.stopPropagation();if(row.facility_id)onSelect(row.facility_id);else if((row.count<=10||map.getZoom()>=19||(row.west===row.east&&row.south===row.north))&&row.members?.length){const list=document.createElement("div");list.className="cluster-members";for(const member of row.members){const button=document.createElement("button");button.type="button";button.textContent=member.name;button.onclick=()=>{marker.closePopup();onSelect(member.id);};list.append(button);}marker.bindPopup(list,{maxHeight:240,autoPan:false}).openPopup();}else if(row.west!==row.east&&row.south!==row.north){const previousZoom=map.getZoom();map.fitBounds([[row.south,row.west],[row.north,row.east]],{maxZoom:19,padding:[35,35]});if(map.getZoom()<=previousZoom)map.setView([row.latitude,row.longitude],Math.min(19,previousZoom+1));}else map.setView([row.latitude,row.longitude],Math.min(19,map.getZoom()+2));};
          marker.getElement()?.setAttribute("role","presentation");marker.getElement()?.setAttribute("tabindex","-1");
        }
      },
      setFacilities(facilities,onSelect,language="ko") {
        layer.clearLayers();
        // Only bounded API results reach this provider; never render nationwide data.
        const groups=groupFacilities(facilities.slice(0,100),f=>map.project([f.latitude!,f.longitude!]),map.getZoom()<17?48:1);
        for(const group of groups) {
          const f=group[0];
          if(group.length>1){
            const label=document.createElement("button");label.type="button";label.textContent=String(group.length);label.setAttribute("aria-label",`${group.length} ${translate("시설",language)}`);label.style.cssText="width:100%;height:100%;border:0;padding:0;background:none;color:inherit;font:inherit;cursor:pointer";
            const lat=group.reduce((n,f)=>n+f.latitude!,0)/group.length,lng=group.reduce((n,f)=>n+f.longitude!,0)/group.length;
            const marker=L.marker([lat,lng],{icon:L.divIcon({html:label,className:"facility-cluster",iconSize:[36,36]}),keyboard:true,title:`${group.length} ${translate("시설",language)}`}).addTo(layer);
            const open=()=>{if(map.getZoom()<18)map.fitBounds(L.latLngBounds(group.map(f=>[f.latitude!,f.longitude!] as [number,number])),{maxZoom:18,padding:[45,45]});else{const list=document.createElement("div");for(const row of group){const button=document.createElement("button");button.textContent=row.name;button.onclick=()=>onSelect(row);list.append(button,document.createElement("br"));}marker.bindPopup(list).openPopup();}};
            label.onclick=event=>{event.stopPropagation();open();};marker.getElement()?.setAttribute("tabindex","-1");marker.getElement()?.setAttribute("role","presentation");continue;
          }
          if(f.latitude===null||f.longitude===null)continue;
          const color=colors[categoryByValue(f.category)?.color||"green"];
          const marker=L.circleMarker([f.latitude,f.longitude],{radius:8,color:"white",weight:3,fillColor:color,fillOpacity:1}).addTo(layer);
          const label=document.createElement("span"); label.textContent=f.name;
          marker.bindTooltip(label);
          marker.on("click",()=>onSelect(f));
          marker.on("keypress",(e)=>{if((e.originalEvent as KeyboardEvent).key==="Enter")onSelect(f);});
          const element=marker.getElement();element?.addEventListener("keydown",event=>{if((event as KeyboardEvent).key==="Enter"||(event as KeyboardEvent).key===" "){event.preventDefault();onSelect(f);}});
          element?.setAttribute("aria-label",`${f.name} ${translate("시설 정보 보기",language)}`);
          marker.getElement()?.setAttribute("tabindex","0");
          marker.getElement()?.setAttribute("role","button");
        }
      },
      setCrimeStatistics(statistics,onSelect,language="ko"){
        crimeLayer.clearLayers();
        for(const row of statistics){if(row.label_latitude===null||row.label_longitude===null)continue;
          const grade=crimeGrade(row.safety?.grade),gradeText=translate(crimeGradeText(grade),language);
          const label=document.createElement("span"),dot=document.createElement("span");dot.className="crime-grade-dot";dot.setAttribute("aria-hidden","true");label.append(dot,`${row.district} ${gradeText} · ${row.counts.합계.occurred?.toLocaleString()??translate("미제공",language)}`);
          const marker=L.marker([row.label_latitude,row.label_longitude],{icon:L.divIcon({html:label,className:`crime-label crime-grade-${grade??"unknown"}`,iconSize:[190,28]}),title:`${row.district} ${row.year} · ${translate("5대 범죄 지역통계",language)} · ${gradeText}`,keyboard:true}).addTo(crimeLayer);
          marker.on("click",()=>onSelect(row));marker.on("keypress",e=>{if((e.originalEvent as KeyboardEvent).key==="Enter")onSelect(row);});
          const el=marker.getElement();el?.setAttribute("role","button");el?.setAttribute("aria-label",`${row.district} ${row.year} · ${translate("5대 범죄 지역통계",language)} · ${gradeText}`);
          el?.addEventListener("keydown",event=>{if((event as KeyboardEvent).key===" "){event.preventDefault();onSelect(row);}});
        }
      },
      fitBounds(bounds){map.fitBounds(L.latLngBounds([[bounds[1],bounds[0]],[bounds[3],bounds[2]]]).pad(-0.000001));},
      fitFacilities(facilities) {
        const points=facilities.filter(f=>f.latitude!==null&&f.longitude!==null).map(f=>[f.latitude!,f.longitude!] as [number,number]);
        if(points.length)map.fitBounds(L.latLngBounds(points),{padding:[45,45],maxZoom:16});
      },
      moveTo(lat,lng,zoom=15){map.setView([lat,lng],zoom);},
      destroy(){if(destroyed)return;destroyed=true;observer.disconnect();map.off("moveend",notify);map.remove();},
    };
  },
};
