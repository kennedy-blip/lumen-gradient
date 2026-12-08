export const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
export const srgbToLinear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
export const linearToSrgb=v=>v<=.0031308?12.92*v:1.055*Math.max(0,v)**(1/2.4)-.055;
export function gradePixel(r,g,b,p={}){const ev=2**(p.exposure||0);let c=[r,g,b].map(v=>srgbToLinear(v)*ev);const l=.2126*c[0]+.7152*c[1]+.0722*c[2];c=c.map(v=>Math.max(0,(v-.18)*(p.contrast??1)+.18));const sat=p.saturation??1;return c.map(v=>clamp(linearToSrgb(l+(v-l)*sat)));}
