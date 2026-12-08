export const prerender=false;
export function GET(){return new Response(JSON.stringify({available:false,message:'No CI-built APK has been published yet. Download the Android artifact from a successful GitHub Actions run.'}),{status:503,headers:{'content-type':'application/json','cache-control':'no-store'}});}
