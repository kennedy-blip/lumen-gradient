const RECIPES = {
  'neutral-print':{exposure:0,contrast:1,saturation:1,warmth:0},
  'amber-hour':{exposure:0.08,contrast:1.06,saturation:0.94,warmth:0.035},
  'silver-noir':{exposure:-0.06,contrast:1.18,saturation:0,warmth:0},
  'soft-negative':{exposure:0.05,contrast:0.88,saturation:0.9,warmth:-0.01},
  'vivid-chrome':{exposure:0,contrast:1.14,saturation:1.2,warmth:0}
};
export function filmResponse(value,{toe=0.12,shoulder=0.82,contrast=1}={}) {
  const x=Math.max(0,value);
  const base=x/(x+Math.max(1e-6,toe));
  const shaped=base/(base+Math.max(1e-6,shoulder)*(1-base));
  // A positive power curve preserves monotonicity while changing contrast.
  return Math.max(0,Math.min(1,Math.pow(shaped,1/Math.max(1e-6,contrast))));
}
export function lookRecipe(name) {
  const recipe=RECIPES[name];
  if(!recipe)throw new RangeError('Unknown look recipe: '+name);
  return {...recipe,label:name.split('-').map(v=>v[0].toUpperCase()+v.slice(1)).join(' '),provenance:'procedural film-response-inspired'};
}
export const listLookRecipes=()=>Object.keys(RECIPES);
