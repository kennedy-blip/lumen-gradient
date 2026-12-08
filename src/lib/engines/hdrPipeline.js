import { clamp, srgbToLinear, linearToSrgb, gradeLinearPixel } from './colorOps.js';
import { applyRgbCurves } from './curves.js';
import { sampleCube } from './lutScopesMirror.js';

/** Deterministic CPU reference path used by the canvas and export pipeline. */
export function processPixel(rgb, params = {}) {
  if (!Array.isArray(rgb) || rgb.length !== 3 || !rgb.every(Number.isFinite)) {
    throw new TypeError('processPixel expects three finite sRGB channels');
  }
  const linear = rgb.map(srgbToLinear);
  let graded = gradeLinearPixel(linear, params);
  if (params.curves) graded = applyRgbCurves(graded, params.curves);
  if (params.lut) graded = sampleCube(params.lut, graded);
  return graded.map(linearToSrgb).map(v => clamp(v));
}
export function processImageData(imageData, params = {}) {
  const output = new Uint8ClampedArray(imageData.data);
  for (let i = 0; i < output.length; i += 4) {
    const rgb = processPixel([output[i]/255, output[i+1]/255, output[i+2]/255], params);
    output[i] = rgb[0]*255; output[i+1] = rgb[1]*255; output[i+2] = rgb[2]*255;
  }
  return new ImageData(output, imageData.width, imageData.height);
}
