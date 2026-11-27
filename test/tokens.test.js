import test from "node:test";
import assert from "node:assert/strict";
import {buildTokens, fluidValue, formatCss,formatFlutter,typographyAdvice} from "../src/tokens.js";

test("default tokens ordered, bounded and stable",()=>{
  const a=buildTokens(),b=buildTokens();
  assert.deepEqual(a,b);
  const sizes=Object.values(a.fonts).map(x=>x.minPx);
  assert.deepEqual(sizes,[...sizes].sort((x,y)=>x-y));
  for(const f of Object.values(a.fonts)) assert.ok(f.maxPx>=f.minPx && f.minPx>=12);
  assert.equal(a.fonts.body.maxPx,18);
});
test("fluid clamp math and constant",()=>{
  assert.equal(fluidValue(16,32,320,960),"clamp(1rem, calc(0.5rem + 2.5vw), 2rem)");
  assert.equal(fluidValue(16,16,320,960),"1rem");
  assert.throws(()=>fluidValue(16,24,960,320),RangeError);
});
test("invalid relationships rejected",()=>{
  assert.throws(()=>buildTokens({viewportMin:800,viewportMax:600}),/viewportMax/);
  assert.throws(()=>buildTokens({baseMin:20,baseMax:16}),/baseMax/);
  assert.throws(()=>buildTokens({ratioMin:1.3,ratioMax:1.1}),/ratioMax/);
});
test("Arabic advice includes RTL and preserves letter spacing",()=>{
  const a=typographyAdvice("ar");
  assert.equal(a.direction,"rtl"); assert.equal(a.letterSpacing,"normal");
  assert.ok(a.bodyLineHeight>typographyAdvice("en").bodyLineHeight);
});
test("compact density does not reduce minimum touch target",()=>{
  const a=buildTokens({density:"compact"}),b=buildTokens();
  assert.equal(a.touch.minimum,44); assert.deepEqual(a.touch,b.touch);
  assert.ok(a.layout.controlPaddingBlock<b.layout.controlPaddingBlock);
});
test("outputs stable mapping and correct units",()=>{
  const t=buildTokens({locale:"ar"});
  assert.match(formatCss(t),/--touch-minimum: 44px/);
  assert.match(formatCss(t),/--space-4: 1rem/);
  assert.equal(formatFlutter(t).textDirection,"rtl");
  assert.equal(formatFlutter(t).textStyles.body.minFontSize,16);
});
