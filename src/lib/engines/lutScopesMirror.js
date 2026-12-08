import { clamp } from './colorOps.js';

export function parseCube(source) {
  let size=0,title='Untitled';
  let domainMin=[0,0,0],domainMax=[1,1,1];
  const data=[];
  for(const raw of String(source).split(/\r?\n/)) {
    const line=raw.trim();
    if(!line||line.startsWith('#'))continue;
    let match;
    if((match=line.match(/^TITLE\s+"(.*)"$/))) { title=match[1]; continue; }
    if((match=line.match(/^LUT_3D_SIZE\s+(\d+)$/))) { size=Number(match[1]); continue; }
    if((match=line.match(/^DOMAIN_MIN\s+(.+)$/))) { domainMin=match[1].trim().split(/\s+/).map(Number); continue; }
    if((match=line.match(/^DOMAIN_MAX\s+(.+)$/))) { domainMax=match[1].trim().split(/\s+/).map(Number); continue; }
    if(/^(LUT_1D_SIZE|LUT_3D_INPUT_RANGE|#)/.test(line))continue;
    const values=line.split(/\s+/).map(Number);
    if(values.length!==3||!values.every(Number.isFinite))throw new Error('Invalid .cube: each LUT row must contain three finite numbers');
    data.push(values);
  }
  if(!Number.isInteger(size)||size<2||size>65||data.length!==size**3)throw new Error('Invalid .cube: expected exactly size cubed RGB rows (size 2–65)');
  if(domainMin.length!==3||domainMax.length!==3||!domainMin.every(Number.isFinite)||!domainMax.every(Number.isFinite)||domainMin.some((v,i)=>domainMax[i]<=v))throw new Error('Invalid .cube: DOMAIN_MAX must exceed DOMAIN_MIN for all channels');
  return {size,title,data,domainMin,domainMax};
}
export function writeCube(lut) {
  if(!Number.isInteger(lut.size)||lut.size<2||lut.size>65||lut.data?.length!==lut.size**3)throw new Error('Cannot write invalid LUT dimensions');
  const min=lut.domainMin??[0,0,0],max=lut.domainMax??[1,1,1];
  const lines=['TITLE "'+String(lut.title||'Lumen Grade').replaceAll('"',"'")+'"','LUT_3D_SIZE '+lut.size,'DOMAIN_MIN '+min.join(' '),'DOMAIN_MAX '+max.join(' ')];
  for(const rgb of lut.data){if(rgb.length!==3||!rgb.every(Number.isFinite))throw new Error('Cannot write invalid LUT row');lines.push(rgb.map(v=>Number(v).toFixed(8)).join(' '));}
  return lines.join('\n')+'\n';
}
export function sampleCube(lut,r,g,b) {
  const n=lut.size,min=lut.domainMin??[0,0,0],max=lut.domainMax??[1,1,1];
  const c=[r,g,b].map((v,i)=>clamp((v-min[i])/(max[i]-min[i]))*(n-1));
  const lo=c.map(Math.floor),hi=c.map((v,i)=>Math.min(n-1,lo[i]+1)),f=c.map((v,i)=>v-lo[i]);
  const at=(x,y,z)=>lut.data[z*n*n+y*n+x];
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const a=mix(at(lo[0],lo[1],lo[2]),at(hi[0],lo[1],lo[2]),f[0]);
  const b0=mix(at(lo[0],hi[1],lo[2]),at(hi[0],hi[1],lo[2]),f[0]);
  const c0=mix(at(lo[0],lo[1],hi[2]),at(hi[0],lo[1],hi[2]),f[0]);
  const d=mix(at(lo[0],hi[1],hi[2]),at(hi[0],hi[1],hi[2]),f[0]);
  return mix(mix(a,b0,f[1]),mix(c0,d,f[1]),f[2]);
}
export function bakeCube(transform,size=17,title='Lumen Grade') {
  if(!Number.isInteger(size)||![17,33,65].includes(size))throw new RangeError('LUT size must be 17, 33 or 65');
  const data=[];
  for(let b=0;b<size;b++)for(let g=0;g<size;g++)for(let r=0;r<size;r++){
    const result=transform([r/(size-1),g/(size-1),b/(size-1)]);
    if(!Array.isArray(result)||result.length!==3||!result.every(Number.isFinite))throw new Error('LUT transform must return three finite channels');
    data.push(result);
  }
  return {size,title,data,domainMin:[0,0,0],domainMax:[1,1,1]};
}
export function computeHistogram(frame,{bins=64,logarithmic=false}={}) {
  const hist=Array.from({length:3},()=>new Array(bins).fill(0));
  for(let i=0;i<frame.data.length;i+=4)for(let c=0;c<3;c++)hist[c][Math.min(bins-1,Math.floor(frame.data[i+c]/256*bins))]++;
  const max=Math.max(1,...hist.flat());
  return hist.map(row=>row.map(v=>(logarithmic?Math.log1p(v):v)/(logarithmic?Math.log1p(max):max)*100));
}
export function computeVectorscope(frame,{stride=1}={}) {
  const points=[];
  for(let i=0;i<frame.data.length;i+=4*stride){
    const r=frame.data[i]/255,g=frame.data[i+1]/255,b=frame.data[i+2]/255;
    const y=0.2126*r+0.7152*g+0.0722*b;
    const cb=(b-y)/1.8556,cr=(r-y)/1.5748;
    points.push([clamp(0.5+cb,0,1),clamp(0.5+cr,0,1)]);
  }
  return points;
}

export function computeWaveform(frame,{columns=128,rows=64}={}) {
  const width=frame.width||Math.max(1,Math.floor(Math.sqrt(frame.data.length/4)));
  const height=frame.height||Math.max(1,Math.floor(frame.data.length/4/width));
  const bins=new Uint32Array(columns*rows);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=(y*width+x)*4;
    const r=frame.data[i]/255,g=frame.data[i+1]/255,b=frame.data[i+2]/255;
    const luma=0.2126*r+0.7152*g+0.0722*b;
    const col=Math.min(columns-1,Math.floor(x/width*columns));
    const row=rows-1-Math.min(rows-1,Math.floor(luma*rows));
    bins[row*columns+col]++;
  }
  const peak=Math.max(1,...bins);
  return {width:columns,height:rows,data:Array.from(bins,v=>Math.round(v/peak*255))};
}
export function computeRgbParade(frame,{bins=64}={}) {
  const channels=Array.from({length:3},()=>new Uint32Array(bins));
  for(let i=0;i<frame.data.length;i+=4)for(let c=0;c<3;c++)channels[c][Math.min(bins-1,Math.floor(frame.data[i+c]/256*bins))]++;
  return channels.map(channel=>{const peak=Math.max(1,...channel);return Array.from(channel,v=>Math.round(v/peak*100));});
}
