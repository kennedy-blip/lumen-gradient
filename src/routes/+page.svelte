<script>
 import '../app.css';
 import {onMount,afterUpdate} from 'svelte';
 import {processPixel} from '$lib/engines/hdrPipeline.js';
 import {createWebGLRenderer} from '$lib/engines/webglRenderer.js';
 import {whiteBalanceGains} from '$lib/engines/whiteBalance.js';
 import {parseCube,writeCube,computeHistogram,computeWaveform,computeRgbParade} from '$lib/engines/lutScopesMirror.js';
 const hslZoneCenters={red:0,orange:30,yellow:60,green:120,cyan:180,blue:240,violet:270,magenta:300};
 let canvas,scopeCanvas,gpuCanvas=null,gpuRenderer=null,imageData=null,waveform={width:128,height:64,data:[]},parade=[[],[],[]],curvePoints=[[0,0],[1,1]],draggingCurvePoint=-1,hslZone='red',hslRange=32,hueShift=0,name='Lumen reference frame',exposure=0,contrast=1,saturation=1,temperature=6500,tint=0,lift=0,gamma=1,gain=1,before=false,active='grade',theme='obsidian',message='Reference frame ready',lut=null,histogram=[[],[],[]];
 function updateScopes(frame){histogram=computeHistogram(frame);waveform=computeWaveform(frame,{columns:128,rows:64});parade=computeRgbParade(frame,{bins:64});}
 function render(){
  if(!canvas||!imageData)return;
  canvas.width=imageData.width;canvas.height=imageData.height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const params={exposure,contrast,saturation,whiteBalance:whiteBalanceGains({temperature,tint}),lift:[lift,lift,lift],gamma:[gamma,gamma,gamma],gain:[gain,gain,gain],curves:{master:curvePoints},hsl:{hue:hslZoneCenters[hslZone],hueRange:hslRange,feather:10,hueShift},lut};
  if(!before&&!lut&&curvePoints.length===2&&hueShift===0&&gpuRenderer?.supported){
   try{
    gpuRenderer.render(imageData,params);
    ctx.drawImage(gpuCanvas,0,0);
    updateScopes(ctx.getImageData(0,0,canvas.width,canvas.height));
    return;
   }catch(error){
    message='GPU path unavailable; using CPU reference: '+error.message;
    gpuRenderer.destroy();gpuRenderer=null;
   }
  }
  const frame=new ImageData(new Uint8ClampedArray(imageData.data),imageData.width,imageData.height);
  if(!before){
   for(let i=0;i<frame.data.length;i+=4){
    const rgb=processPixel([frame.data[i]/255,frame.data[i+1]/255,frame.data[i+2]/255],params);
    frame.data[i]=rgb[0]*255;frame.data[i+1]=rgb[1]*255;frame.data[i+2]=rgb[2]*255;
   }
  }
  ctx.putImageData(frame,0,0);updateScopes(frame);
 }
 function reference(){const c=document.createElement('canvas');c.width=1200;c.height=760;const x=c.getContext('2d');const g=x.createLinearGradient(0,0,1200,760);g.addColorStop(0,'#d9a16b');g.addColorStop(.5,'#58717a');g.addColorStop(1,'#17272e');x.fillStyle=g;x.fillRect(0,0,1200,760);for(let i=0;i<7;i++){x.fillStyle='hsl('+(i*34+20)+' 42% '+(30+i*5)+'%)';x.fillRect(55+i*160,100+(i%3)*55,115,500-(i%3)*40);}x.fillStyle='#ead7bd';x.beginPath();x.arc(600,310,125,0,Math.PI*2);x.fill();x.fillStyle='#263c43';x.fillRect(475,430,250,330);imageData=x.getImageData(0,0,c.width,c.height);render();}
 function load(img){const c=document.createElement('canvas'),s=Math.min(1,2000/Math.max(img.width,img.height));c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,c.width,c.height);imageData=x.getImageData(0,0,c.width,c.height);render();message='Loaded '+c.width+' × '+c.height+' pixels';}
 function openFile(e){const f=e.currentTarget.files?.[0];if(!f)return;const url=URL.createObjectURL(f),img=new Image();img.onload=()=>{name=f.name;load(img);URL.revokeObjectURL(url);};img.onerror=()=>message='Unsupported image format';img.src=url;}
 function exportImage(type){canvas.toBlob(b=>{if(!b)return;const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download='lumen-grade.'+(type==='image/jpeg'?'jpg':type.split('/')[1]);a.click();URL.revokeObjectURL(u);},type,.94);}
 function exportLut(){const size=17,data=[];for(let b=0;b<size;b++)for(let g=0;g<size;g++)for(let r=0;r<size;r++){let c=processPixel([r/16,g/16,b/16],{exposure,contrast,saturation,whiteBalance:whiteBalanceGains({temperature,tint}),lift:[lift,lift,lift],gamma:[gamma,gamma,gamma],gain:[gain,gain,gain],curves:{master:curvePoints},hsl:{hue:hslZoneCenters[hslZone],hueRange:hslRange,feather:10,hueShift},lut});data.push(c);}const text=writeCube({size,data,title:'Lumen Grade'}),u=URL.createObjectURL(new Blob([text],{type:'text/plain'})),a=document.createElement('a');a.href=u;a.download='lumen-grade.cube';a.click();URL.revokeObjectURL(u);message='17-cubed LUT exported';}
 function importLut(e){const f=e.currentTarget.files?.[0];if(!f)return;const reader=new FileReader();reader.onload=()=>{try{lut=parseCube(String(reader.result));render();message='LUT loaded: '+lut.size+' cubed';}catch(err){message=err.message;}};reader.readAsText(f);}
 function reset(){exposure=0;contrast=1;saturation=1;temperature=6500;tint=0;lift=0;gamma=1;gain=1;curvePoints=[[0,0],[1,1]];lut=null;render();}
 function curveCoords(e){const r=e.currentTarget.getBoundingClientRect();return [Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,1-(e.clientY-r.top)/r.height))];}
 function addCurvePoint(e){const [x,y]=curveCoords(e);curvePoints=[...curvePoints,[x,y]].sort((a,b)=>a[0]-b[0]);render();}
 function moveCurvePoint(e){if(draggingCurvePoint<0)return;const [x,y]=curveCoords(e);if(draggingCurvePoint===0||draggingCurvePoint===curvePoints.length-1)return;curvePoints=curvePoints.map((p,i)=>i===draggingCurvePoint?[Math.max(curvePoints[i-1][0]+.01,Math.min(curvePoints[i+1][0]-.01,x)),y]:p);render();}
 afterUpdate(()=>{if(!scopeCanvas||!waveform.data.length)return;const ctx=scopeCanvas.getContext('2d');const pixels=ctx.createImageData(waveform.width,waveform.height);for(let i=0;i<waveform.data.length;i++){const v=waveform.data[i];pixels.data[i*4]=190;pixels.data[i*4+1]=205;pixels.data[i*4+2]=190;pixels.data[i*4+3]=v;}ctx.putImageData(pixels,0,0);});
 onMount(()=>{gpuCanvas=document.createElement('canvas');try{gpuRenderer=createWebGLRenderer(gpuCanvas);if(!gpuRenderer.supported)gpuRenderer=null;}catch(error){message='WebGL2 unavailable; CPU reference active';gpuRenderer=null;}reference();return()=>gpuRenderer?.destroy();});
</script>
<svelte:window on:keydown={(e)=>{if(e.code==='Space'){before=true;render();}}} on:keyup={(e)=>{if(e.code==='Space'){before=false;render();}}}/>
<div class="studio {theme}"><header><a class="brand" href="/">◉ <b>LUMEN</b><span>/ GRADE</span></a><div class="head-actions"><span class="live">● LOCAL SESSION</span><select bind:value={theme} aria-label="Theme"><option value="obsidian">Obsidian</option><option value="daylight">Daylight</option><option value="safelight">Safelight</option><option value="eco">Eco-Glass</option></select><a class="apk" href="/download/apk">Android APK ↗</a></div></header>
<main><section class="image-panel"><div class="image-meta"><span>GRADE CANVAS / 001</span><span>{name}</span><button on:pointerdown={()=>{before=true;render();}} on:pointerup={()=>{before=false;render();}} on:pointerleave={()=>{before=false;render();}}>HOLD BEFORE</button></div><div class="image-stage"><canvas bind:this={canvas}></canvas></div><div class="image-meta foot"><span>{canvas?.width||0} × {canvas?.height||0} PX</span><span>{message}</span><span>DISPLAY · sRGB</span></div></section>
<aside><nav>{#each ['grade','curves','hsl','looks','scopes','export'] as tab}<button class:active={active===tab} on:click={()=>active=tab}>{tab}</button>{/each}</nav>
{#if active==='grade'}<div class="drawer"><small>01 / PRIMARY CONTROLS</small><h1>Shape the light.</h1><div class="slider"><label>Exposure <output>{exposure.toFixed(2)} EV</output></label><input type="range" min="-4" max="4" step=".05" bind:value={exposure} on:input={render}/></div><div class="slider"><label>Contrast <output>{contrast.toFixed(2)}</output></label><input type="range" min=".5" max="1.8" step=".01" bind:value={contrast} on:input={render}/></div><div class="slider"><label>Saturation <output>{saturation.toFixed(2)}</output></label><input type="range" min="0" max="2" step=".01" bind:value={saturation} on:input={render}/></div>
<div class="control-divider">WHITE BALANCE / BRADFORD</div>
<div class="slider"><label>Temperature <output>{Math.round(temperature)} K</output></label><input type="range" min="2000" max="12000" step="50" bind:value={temperature} on:input={render}/></div>
<div class="slider"><label>Tint <output>{tint.toFixed(0)}</output></label><input type="range" min="-50" max="50" step="1" bind:value={tint} on:input={render}/></div>
<div class="control-divider">LIFT / GAMMA / GAIN · MASTER</div>
<div class="slider"><label>Lift <output>{lift.toFixed(2)}</output></label><input type="range" min="-.15" max=".15" step=".005" bind:value={lift} on:input={render}/></div>
<div class="slider"><label>Gamma <output>{gamma.toFixed(2)}</output></label><input type="range" min=".5" max="1.8" step=".01" bind:value={gamma} on:input={render}/></div>
<div class="slider"><label>Gain <output>{gain.toFixed(2)}</output></label><input type="range" min=".5" max="1.8" step=".01" bind:value={gain} on:input={render}/></div><p>Non-destructive controls are applied to the working image. Hold Space to inspect the original.</p><button class="primary" on:click={reset}>Reset grade ↺</button></div>
{:else if active==='hsl'}<div class="drawer"><small>03 / HSL QUALIFIER LAB</small><h1>Isolate a hue.</h1><p>Feathered hue selection with a live hue shift. Select a color zone, then adjust its range and shift.</p><label class="zone-label">COLOR ZONE<select bind:value={hslZone} on:change={render}><option value="red">Red</option><option value="orange">Orange</option><option value="yellow">Yellow</option><option value="green">Green</option><option value="cyan">Cyan</option><option value="blue">Blue</option><option value="violet">Violet</option><option value="magenta">Magenta</option></select></label><div class="slider"><label>Hue range <output>{hslRange}°</output></label><input type="range" min="5" max="90" step="1" bind:value={hslRange} on:input={render}/></div><div class="slider"><label>Hue shift <output>{hueShift.toFixed(0)}°</output></label><input type="range" min="-90" max="90" step="1" bind:value={hueShift} on:input={render}/></div><button class="look" on:click={()=>{hslRange=32;hueShift=0;render();}}>Reset qualifier <b>↺</b></button></div>
{:else if active==='looks'}<div class="drawer"><small>04 / LOOK LIBRARY</small><h1>Choose a mood.</h1>{#each [{n:'Neutral Print',e:0,c:1,s:1},{n:'Amber Hour',e:.12,c:1.08,s:.92},{n:'Silver Noir',e:-.08,c:1.22,s:0},{n:'Soft Negative',e:.08,c:.88,s:.84},{n:'Vivid Chrome',e:0,c:1.16,s:1.22}] as look}<button class="look" on:click={()=>{exposure=look.e;contrast=look.c;saturation=look.s;render();message=look.n+' applied';}}><span>{look.n}</span><b>↗</b></button>{/each}</div>
{:else if active==='scopes'}<div class="drawer"><small>03 / SIGNAL ANALYSIS</small><h1>RGB Parade & Waveform.</h1><small>WAVEFORM / IRE-RELATIVE</small><canvas class="waveform" width="128" height="64" bind:this={scopeCanvas}></canvas><small>RGB PARADE / NORMALIZED CHANNEL HISTOGRAM</small><div class="histogram">{#each parade as channel,i}<div class="hist-channel" style={'--tone:'+['#dc8177','#83bf8b','#83a9e8'][i]}>{#each channel as value}<i style={'height:'+Math.min(100,value)+'%'}></i>{/each}</div>{/each}</div><p>Computed from rendered canvas pixels. Display-referred; not a broadcast-certified waveform.</p></div>
{:else}<div class="drawer"><small>05 / DELIVERY</small><h1>Make it yours.</h1><button class="look" on:click={()=>exportImage('image/jpeg')}>Export JPEG <b>↓</b></button><button class="look" on:click={()=>exportImage('image/png')}>Export PNG <b>↓</b></button><button class="look" on:click={()=>exportImage('image/webp')}>Export WebP <b>↓</b></button><button class="look" on:click={exportLut}>Bake 17³ .cube LUT <b>↓</b></button><label class="file-button">Open photograph<input type="file" accept="image/*" on:change={openFile}/></label><label class="file-button">Import .cube LUT<input type="file" accept=".cube,text/plain" on:change={importLut}/></label></div>{/if}</aside></main>
<footer><div><small>LUMEN GRADE / MOBILE</small><h2>Carry your darkroom.</h2><p>Android build availability is reported by CI. Native RAW capture and gyro controls require tested native plugins and compatible hardware.</p></div><a href="/download/apk">APK download ↗</a></footer></div>
