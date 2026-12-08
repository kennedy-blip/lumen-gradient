import { clamp } from './colorOps.js';

export function normalizeCurvePoints(points) {
  const sorted=[...points].map(([x,y])=>[clamp(x),clamp(y)]).sort((a,b)=>a[0]-b[0]);
  const unique=[];
  for(const point of sorted){if(unique.length&&Math.abs(point[0]-unique.at(-1)[0])<1e-6)unique[unique.length-1]=point;else unique.push(point);}
  if(!unique.length||unique[0][0]>0)unique.unshift([0,0]);
  if(unique.at(-1)[0]<1)unique.push([1,1]);
  return unique;
}
export function evaluateCurve(points, value) {
  const p=normalizeCurvePoints(points), x=clamp(value);
  let i=0;while(i<p.length-2&&x>p[i+1][0])i++;
  const [x0,y0]=p[i], [x1,y1]=p[i+1], dx=x1-x0;
  if(dx<=0)return y0;
  const sec=(y1-y0)/dx;
  const slope=(index)=>{
    if(index===0||index===p.length-1)return sec;
    const d0=(p[index][1]-p[index-1][1])/(p[index][0]-p[index-1][0]);
    const d1=(p[index+1][1]-p[index][1])/(p[index+1][0]-p[index][0]);
    if(d0*d1<=0)return 0;
    const h0=p[index][0]-p[index-1][0],h1=p[index+1][0]-p[index][0];
    return (2*h1+h0+ h1+2*h0)/((2*h1+h0)/d0+(h1+2*h0)/d1);
  };
  const t=(x-x0)/dx,t2=t*t,t3=t2*t;
  const result=(2*t3-3*t2+1)*y0+(t3-2*t2+t)*dx*slope(i)+(-2*t3+3*t2)*y1+(t3-t2)*dx*slope(i+1);
  return clamp(result);
}
export function applyRgbCurves(rgb, curves={}) {
  return rgb.map((value,index)=>evaluateCurve(curves[['red','green','blue'][index]]??curves.master??[[0,0],[1,1]],value));
}
