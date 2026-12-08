export const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));
export const srgbToLinear = value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
export const linearToSrgb = value => value <= 0.0031308 ? 12.92 * value : 1.055 * Math.max(0, value) ** (1 / 2.4) - 0.055;
export const luma709 = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

export function acesFitted(value) {
  const x = Math.max(0, value);
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14));
}
export function hable(value) {
  const x = Math.max(0, value);
  const curve = v => ((v * (0.15 * v + 0.05) + 0.004) / (v * (0.15 * v + 0.5) + 0.06)) - 0.0666666667;
  return clamp(curve(x * 2) / curve(11.2));
}
export function applyLiftGammaGain(rgb, {lift = [0,0,0], gamma = [1,1,1], gain = [1,1,1]} = {}) {
  return rgb.map((v, i) => {
    const lifted = v + (lift[i] ?? 0);
    const g = Math.max(0.01, gamma[i] ?? 1);
    return Math.max(0, (Math.max(0, lifted) ** (1 / g)) * (gain[i] ?? 1));
  });
}
export function gradeLinearPixel(rgb, params = {}) {
  let c = rgb.map(v => Math.max(0, v * (2 ** (params.exposure ?? 0))));
  const wb = params.whiteBalance ?? [1,1,1];
  c = c.map((v,i) => v * (wb[i] ?? 1));
  c = applyLiftGammaGain(c, params);
  const pivot = Math.max(0.001, params.pivot ?? 0.18);
  const contrast = params.contrast ?? 1;
  c = c.map(v => Math.max(0, pivot + (v - pivot) * contrast));
  const luma = luma709(c);
  const saturation = params.saturation ?? 1;
  c = c.map(v => Math.max(0, luma + (v - luma) * saturation));
  if (params.toneMap !== false) c = c.map(params.toneMap === 'hable' ? hable : acesFitted);
  return c;
}
export function gradePixel(r, g, b, params = {}) {
  const linear = [r,g,b].map(srgbToLinear);
  return gradeLinearPixel(linear, params).map(linearToSrgb).map(v => clamp(v));
}
