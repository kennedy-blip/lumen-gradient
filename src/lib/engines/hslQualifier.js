import { clamp } from './colorOps.js';

export function rgbToHsl([r,g,b]) {
  const max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min;
  const l=(max+min)/2;
  if(delta===0)return [0,0,l];
  const s=delta/(1-Math.abs(2*l-1));
  let h;
  if(max===r)h=((g-b)/delta)%6;
  else if(max===g)h=(b-r)/delta+2;
  else h=(r-g)/delta+4;
  return [((h*60)+360)%360,s,l];
}
const smooth=(a,b,x)=>{if(b<=a)return x>=b?1:0;const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
function circularDistance(a,b){const d=Math.abs(a-b)%360;return Math.min(d,360-d);}
export function hslQualifier(rgb,options={}) {
  const [h,s,l]=rgbToHsl(rgb);
  const center=options.hue??0,range=Math.max(0.1,options.hueRange??30),feather=Math.max(0,options.feather??8);
  const distance=circularDistance(h,center);
  const hueMask=distance<=range?1:feather===0?0:1-smooth(range,range+feather,distance);
  const satMin=options.saturationMin??0,satMax=options.saturationMax??1;
  const lumMin=options.lumaMin??0,lumMax=options.lumaMax??1;
  const satMask=smooth(satMin-feather/360,satMin,s)* (1-smooth(satMax,satMax+feather/360,s));
  const lumMask=smooth(lumMin-feather/360,lumMin,l)* (1-smooth(lumMax,lumMax+feather/360,l));
  return clamp(hueMask*satMask*lumMask);
}
export function applyHueShift(rgb,degrees=0,amount=1) {
  const [h,s,l]=rgbToHsl(rgb),shifted=((h+degrees*clamp(amount))+360)%360;
  const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((shifted/60)%2-1)),m=l-c/2;
  let out;
  if(shifted<60)out=[c,x,0];else if(shifted<120)out=[x,c,0];else if(shifted<180)out=[0,c,x];else if(shifted<240)out=[0,x,c];else if(shifted<300)out=[x,0,c];else out=[c,0,x];
  return out.map(v=>clamp(v+m));
}
