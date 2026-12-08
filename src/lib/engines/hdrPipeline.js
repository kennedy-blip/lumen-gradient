import { clamp, srgbToLinear, linearToSrgb, gradeLinearPixel } from './colorOps.js';
import { applyRgbCurves } from './curves.js';
import { hslQualifier, applyHueShift } from './hslQualifier.js';
import { sampleCube } from './lutScopesMirror.js';

/** Deterministic CPU reference path used by the canvas and export pipeline. */
export function processPixel(rgb, params = {}) {
  if (!Array.isArray(rgb) || rgb.length !== 3 || !rgb.every(Number.isFinite)) {
    throw new TypeError('processPixel expects three finite sRGB channels');
  }
  let display = gradeLinearPixel(rgb.map(srgbToLinear), params).map(linearToSrgb).map(v=>clamp(v));
  if (params.curves) display = applyRgbCurves(display, params.curves);
  if (params.hsl) {
    const mask = hslQualifier(display, params.hsl);
    if (mask > 0) display = applyHueShift(display, params.hsl.hueShift ?? 0, mask);
  }
  if (params.lut) display = sampleCube(params.lut, ...display);
  return display.map(v=>clamp(v));
}
export function processImageData(imageData, params = {}) {
  const output = new Uint8ClampedArray(imageData.data);
  for (let i = 0; i < output.length; i += 4) {
    const rgb = processPixel([output[i]/255, output[i+1]/255, output[i+2]/255], params);
    output[i] = rgb[0]*255; output[i+1] = rgb[1]*255; output[i+2] = rgb[2]*255;
  }
  return new ImageData(output, imageData.width, imageData.height);
}
