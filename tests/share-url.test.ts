import test from "node:test";
import assert from "node:assert/strict";
import {buildShareUrl} from "../src/lib/share-url";

test("sharing retains selected map layers and viewport while excluding unrelated parameters",()=>{
  const url=new URL(buildShareUrl("https://local.example/map?categories=restroom,parking&viewport=126.95,37.54,127.01,37.59&token=secret#private","https://map.example"));
  assert.equal(url.origin,"https://map.example");
  assert.equal(url.searchParams.get("categories"),"restroom,parking");
  assert.equal(url.searchParams.get("viewport"),"126.95,37.54,127.01,37.59");
  assert.equal(url.searchParams.has("token"),false);assert.equal(url.hash,"");
});
test("sharing preserves region pagination and rejects invalid map state",()=>{
  assert.equal(buildShareUrl("/region/r-0018099257856072?page=2","https://map.example"),"https://map.example/region/r-0018099257856072?page=2");
  assert.equal(buildShareUrl("/map?categories=unknown&token=secret","https://map.example"),"https://map.example/map");
});
