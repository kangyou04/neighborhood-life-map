import test from "node:test";
import assert from "node:assert/strict";
import { weatherSummary } from "../src/lib/weather";
const forecast={current:{time:"2026-10-05T13:00",temperature_2m:18,weather_code:1},daily:{time:["2026-10-05"],precipitation_probability_max:[90],snowfall_sum:[0]}};
test("rain probability alone does not create a snow alert; missing values are not zero",()=>{
  assert.equal(weatherSummary(forecast).snowExpected,false);
  assert.equal(weatherSummary({...forecast,daily:{...forecast.daily,snowfall_sum:[1.2]}}).snowExpected,true);
  assert.equal(weatherSummary({...forecast,current:{...forecast.current,weather_code:73}}).snowExpected,true);
  assert.equal(weatherSummary({...forecast,daily:{...forecast.daily,precipitation_probability_max:[null]}}).precipitationProbability,null);
  assert.throws(()=>weatherSummary({...forecast,daily:{...forecast.daily,precipitation_probability_max:[101]}}));
});
