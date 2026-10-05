import type { Language } from "../lib/i18n";
import type { Facility } from "../lib/types";
import type { CrimeStatistic } from "../lib/crime";
export type Bounds=[number,number,number,number];
export interface MapAggregate {key:string;count:number;latitude:number;longitude:number;west:number;south:number;east:number;north:number;facility_id:string|null;members?:{id:string;name:string}[]}
export interface MapHandle {
  setAggregates(rows:MapAggregate[],onSelect:(id:string)=>void,language?:Language):void;
  setFacilities(facilities:Facility[],onSelect:(facility:Facility)=>void,language?:Language):void;
  fitFacilities(facilities:Facility[]):void;
  fitBounds(bounds:Bounds):void;
  setCrimeStatistics(statistics:CrimeStatistic[],onSelect:(statistic:CrimeStatistic)=>void,language?:Language):void;
  moveTo(latitude:number,longitude:number,zoom?:number):void;
  destroy():void;
}
export interface MapProvider {
  create(container:HTMLElement,onBounds:(bounds:Bounds,zoom:number)=>void,signal?:AbortSignal):Promise<MapHandle>;
}
