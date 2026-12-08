import { test } from 'node:test';
import assert from 'node:assert/strict';
import { acesFitted, hable, gradeLinearPixel, gradePixel, srgbToLinear, linearToSrgb } from '../src/lib/engines/colorOps.js';
import { xyToCct, whiteBalanceGains, neutralizeGrey } from '../src/lib/engines/whiteBalance.js';
import { evaluateCurve, applyRgbCurves } from '../src/lib/engines/curves.js';

test('sRGB transfer functions round-trip representative values', () => {
  for (const value of [0, 0.01, 0.18, 0.5, 1]) assert.ok(Math.abs(linearToSrgb(srgbToLinear(value))-value)<1e-8);
});
test('ACES fitted tone map is finite, bounded and monotonic', () => {
  let previous=-1;
  for(let i=0;i<=800;i++){const value=acesFitted(i/100);assert.ok(Number.isFinite(value)&&value>=0&&value<=1&&value>=previous);previous=value;}
  assert.ok(Math.abs(acesFitted(1)-0.8038)<0.01);
});
test('Hable tone map is bounded and monotonic', () => {
  let previous=-1;
  for(let i=0;i<=800;i++){const value=hable(i/100);assert.ok(value>=previous&&value>=0&&value<=1);previous=value;}
});
test('neutral grade preserves neutral channel equality', () => {
  const out=gradeLinearPixel([0.18,0.18,0.18],{toneMap:false});
  assert.ok(Math.abs(out[0]-out[1])<1e-12&&Math.abs(out[1]-out[2])<1e-12);
});
test('gradePixel returns valid display RGB', () => {
  const out=gradePixel(0.4,0.5,0.6,{exposure:0.5,contrast:1.1,saturation:0.9});
  assert.equal(out.length,3);assert.ok(out.every(v=>v>=0&&v<=1&&Number.isFinite(v)));
});
test('McCamy inverse returns approximately D65 daylight temperature', () => {
  assert.ok(Math.abs(xyToCct(0.3127,0.3290)-6500)<150);
});
test('white balance gains are finite positive and neutral grey remains neutral', () => {
  const gains=whiteBalanceGains({temperature:6500,tint:0});
  assert.equal(gains.length,3);assert.ok(gains.every(v=>v>0&&Number.isFinite(v)));
  const corrected=neutralizeGrey([0.7,0.5,0.3]);
  const values=[0.7,0.5,0.3].map((v,i)=>v*corrected[i]);
  assert.ok(Math.max(...values)-Math.min(...values)<1e-8);
});
test('monotonic curve interpolates endpoints and stays bounded', () => {
  const points=[[0,0],[0.25,0.18],[0.7,0.82],[1,1]];
  let previous=-1;
  for(let i=0;i<=100;i++){const y=evaluateCurve(points,i/100);assert.ok(y>=previous&&y>=0&&y<=1);previous=y;}
  assert.equal(evaluateCurve(points,0),0);assert.equal(evaluateCurve(points,1),1);
});
test('RGB curves can use a shared master curve', () => {
  const out=applyRgbCurves([0.2,0.4,0.8],{master:[[0,0],[1,0.5]]});
  assert.ok(out[0]<0.2&&out[1]<0.4&&out[2]<0.8);
});
