import test from "node:test";
import assert from "node:assert/strict";
import { selectedCategories, toggleCategory, visibleCategories } from "../src/lib/categories";
import { searchSchema } from "../src/lib/validation";

test("multiple map layers toggle independently and legacy 119 shares the fire layer", () => {
  assert.deepEqual(toggleCategory({categories:"police,shade"},"snow-box"),["police","shade","snow-box"]);
  assert.deepEqual(toggleCategory({categories:"police,shade"},"police"),["shade"]);
  assert.deepEqual(selectedCategories({categories:"119,fire,police"}),["fire","police"]);
  assert.equal(visibleCategories.filter(c=>c.key==="fire").length,1);
  assert.equal(visibleCategories.some(c=>String(c.key)==="119"),false);
});

test("map inputs reject invalid categories and reversed viewport boundaries", () => {
  assert.equal(searchSchema.safeParse({categories:"police,shade",crime:"1",viewport:"126.8,37.4,127.2,37.8"}).success,true);
  for(const categories of ["", "police,police", "police,unknown"])
    assert.equal(searchSchema.safeParse({categories}).success,false);
  assert.equal(searchSchema.safeParse({viewport:"127.2,37.4,126.8,37.8"}).success,false);
});
