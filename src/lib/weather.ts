import { z } from "zod";
const nullableNumber=z.number().finite().nullable();
const forecastSchema=z.object({current:z.object({time:z.string(),temperature_2m:nullableNumber,weather_code:nullableNumber}),daily:z.object({time:z.array(z.string()).min(1),precipitation_probability_max:z.array(z.number().min(0).max(100).nullable()).min(1),snowfall_sum:z.array(z.number().min(0).nullable()).min(1)})});
export function weatherSummary(raw:unknown){
  const data=forecastSchema.parse(raw),snowCm=data.daily.snowfall_sum[0],code=data.current.weather_code;
  if(data.current.temperature_2m===null&&code===null&&snowCm===null)throw new Error("Weather data unavailable");
  return {date:data.daily.time[0],updatedAt:data.current.time,temperature:data.current.temperature_2m,code,precipitationProbability:data.daily.precipitation_probability_max[0],snowCm,snowExpected:(snowCm!==null&&snowCm>0)||[71,73,75,77,85,86].includes(code??-1)};
}
export type WeatherSummary=ReturnType<typeof weatherSummary>;
export function weatherLabel(code:number|null){if(code===null)return "날씨 정보 일부 미제공";if(code===0)return "맑음";if(code<=3)return "구름";if([45,48].includes(code))return "안개";if([71,73,75,77,85,86].includes(code))return "눈";if(code>=95)return "뇌우";if(code>=51)return "비";return "날씨 예보";}
