import { clamp } from './colorOps.js';

export function xyToCct(x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y) || y <= 0) throw new RangeError('Valid chromaticity coordinates are required');
  const n = (x - 0.3320) / (0.1858 - y);
  return clamp(449*n**3 + 3525*n**2 + 6823.3*n + 5520.33, 1000, 25000);
}
export function cctToXy(kelvin) {
  const t = clamp(kelvin, 1000, 25000);
  const t2 = t*t, t3 = t2*t;
  let x;
  if (t <= 4000) x = -0.2661239e9/t3 - 0.2343580e6/t2 + 0.8776956e3/t + 0.179910;
  else x = -3.0258469e9/t3 + 2.1070379e6/t2 + 0.2226347e3/t + 0.240390;
  let y;
  if (t <= 2222) y = -1.1063814*x**3 - 1.34811020*x**2 + 2.18555832*x - 0.20219683;
  else if (t <= 4000) y = -0.9549476*x**3 - 1.37418593*x**2 + 2.09137015*x - 0.16748867;
  else y = 3.0817580*x**3 - 5.87338670*x**2 + 3.75112997*x - 0.37001483;
  return [x,y];
}
const XYZ_TO_RGB = [[3.2406,-1.5372,-0.4986],[-0.9689,1.8758,0.0415],[0.0557,-0.2040,1.0570]];
const RGB_TO_XYZ = [[0.4124,0.3576,0.1805],[0.2126,0.7152,0.0722],[0.0193,0.1192,0.9505]];
const BRADFORD = [[0.8951,0.2664,-0.1614],[-0.7502,1.7135,0.0367],[0.0389,-0.0685,1.0296]];
const INV_BRADFORD = [[0.9869929,-0.1470543,0.1599627],[0.4323053,0.5183603,0.0492912],[-0.0085287,0.0400428,0.9684867]];
const mul=(m,v)=>m.map(row=>row.reduce((s,a,i)=>s+a*v[i],0));
export function whiteBalanceGains({temperature=6500,tint=0}={}) {
  const [x,y]=cctToXy(temperature);
  const source=[x/y,1,(1-x-y)/y];
  const target=[0.95047,1,1.08883];
  const srcL=mul(BRADFORD,source), dstL=mul(BRADFORD,target);
  const scale=srcL.map((v,i)=>dstL[i]/Math.max(1e-6,v));
  const adapt=(v)=>mul(INV_BRADFORD,mul(BRADFORD,v).map((n,i)=>n*scale[i]));
  const matrix=XYZ_TO_RGB.map((_,row)=>[0,1,2].map(col=>0));
  for(let col=0;col<3;col++){const basis=RGB_TO_XYZ.map(r=>r[col]);const out=mul(XYZ_TO_RGB,adapt(basis));for(let row=0;row<3;row++)matrix[row][col]=out[row];}
  const gains=[0,1,2].map(i=>matrix[i][i]);
  const neutral=Math.max(...gains);
  const t=tint/100;
  return gains.map((v,i)=>clamp((v/neutral)*(i===1?1-t:1+t*0.5),0.25,4));
}
export function neutralizeGrey(rgb) {
  const mean=Math.max(1e-5,(rgb[0]+rgb[1]+rgb[2])/3);
  return rgb.map(v=>clamp(mean/Math.max(v,1e-5),0.25,4));
}
