import { test } from 'node:test';
import assert from 'node:assert/strict';
import { acesFitted, hable, gradeLinearPixel, gradePixel, srgbToLinear, linearToSrgb } from '../src/lib/engines/colorOps.js';
import { xyToCct, whiteBalanceGains, neutralizeGrey } from '../src/lib/engines/whiteBalance.js';
import { evaluateCurve, applyRgbCurves } from '../src/lib/engines/curves.js';
import { bakeCube, parseCube, writeCube, sampleCube, computeVectorscope, computeWaveform, computeRgbParade } from '../src/lib/engines/lutScopesMirror.js';
import { processPixel } from '../src/lib/engines/hdrPipeline.js';
import { rgbToHsl, hslQualifier, applyHueShift } from '../src/lib/engines/hslQualifier.js';
import { filmResponse, lookRecipe } from '../src/lib/engines/filmEmulationMirror.js';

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
 
test('33-grid identity LUT bake and parse round-trip stays within one 8-bit code value', () => {
  const baked=bakeCube(rgb=>rgb,33,'Identity');
  const parsed=parseCube(writeCube(baked));
  for(const rgb of [[0.13,0.52,0.91],[0.5,0.5,0.5],[1,0,0]]) {
    const sampled=sampleCube(parsed,...rgb);
    assert.ok(sampled.every((v,i)=>Math.abs(v-rgb[i])<=1/255));
  }
});
test('cube parser respects declared domain and rejects malformed rows', () => {
  const data=Array.from({length:8},(_,i)=>[(i&1),((i>>1)&1),((i>>2)&1)]);
  const parsed=parseCube(writeCube({size:2,data,domainMin:[-1,-1,-1],domainMax:[1,1,1]}));
  assert.deepEqual(parsed.domainMin,[-1,-1,-1]);
  assert.throws(()=>parseCube('LUT_3D_SIZE 2\n0 0 0\n'),/exactly size cubed/);
});
test('vectorscope maps neutral pixels to the chroma centre', () => {
  const frame={data:new Uint8ClampedArray([128,128,128,255])};
  const [point]=computeVectorscope(frame);
  assert.ok(Math.abs(point[0]-0.5)<0.002&&Math.abs(point[1]-0.5)<0.002);
});

test('unified pipeline returns bounded display RGB and applies curves', () => {
  const neutral=processPixel([0.4,0.4,0.4],{toneMap:false});
  const curved=processPixel([0.4,0.4,0.4],{toneMap:false,curves:{master:[[0,0],[1,0.5]]}});
  assert.ok(neutral.every(v=>v>=0&&v<=1));
  assert.ok(curved.every(v=>v<neutral[0]));
});

test('HSL conversion and feathered qualifier behave on primary colors', () => {
  const [redHue,redSat,redLum]=rgbToHsl([1,0,0]);
  assert.ok(Math.abs(redHue)<1e-8&&redSat===1&&redLum===0.5);
  assert.ok(hslQualifier([1,0,0],{hue:0,hueRange:25})>0.99);
  assert.ok(hslQualifier([0,1,0],{hue:0,hueRange:25})<0.01);
});
test('hue shift preserves lightness and saturation', () => {
  const before=rgbToHsl([0.8,0.2,0.1]),after=rgbToHsl(applyHueShift([0.8,0.2,0.1],35));
  assert.ok(Math.abs(before[1]-after[1])<1e-8&&Math.abs(before[2]-after[2])<1e-8);
});
test('film response and named recipes are bounded and labelled', () => {
  let previous=-1;
  for(let i=0;i<=100;i++){const v=filmResponse(i/100);assert.ok(v>=previous&&v>=0&&v<=1);previous=v;}
  assert.match(lookRecipe('amber-hour').provenance,/inspired/);
});

test('HSL qualifier only shifts selected color zone in the full pipeline', () => {
  const original=[1,0,0];
  const selected=processPixel(original,{toneMap:false,hsl:{hue:0,hueRange:25,feather:8,hueShift:30}});
  const otherBase=processPixel([0,1,0],{toneMap:false});
  const other=processPixel([0,1,0],{toneMap:false,hsl:{hue:0,hueRange:25,feather:8,hueShift:30}});
  assert.notDeepEqual(selected,processPixel(original,{toneMap:false}));
  assert.deepEqual(other,otherBase);
});

test('waveform and RGB parade are computed from source pixels', () => {
  const frame={width:2,height:1,data:new Uint8ClampedArray([255,0,0,255,0,255,0,255])};
  const waveform=computeWaveform(frame,{columns:2,rows:8});
  const parade=computeRgbParade(frame,{bins:8});
  assert.equal(waveform.data.length,16);
  assert.equal(parade.length,3);
  assert.ok(parade.every(channel=>channel.length===8&&channel.some(v=>v>0)));
});
