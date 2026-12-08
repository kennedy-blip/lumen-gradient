#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uImage;
uniform float uExposure;
uniform float uContrast;
uniform float uSaturation;
uniform vec3 uWhiteBalance;
uniform vec3 uLift;
uniform vec3 uGamma;
uniform vec3 uGain;
out vec4 outColor;

vec3 srgbToLinear(vec3 c) {
  bvec3 low = lessThanEqual(c, vec3(0.04045));
  vec3 a = c / 12.92;
  vec3 b = pow((c + 0.055) / 1.055, vec3(2.4));
  return mix(b, a, low);
}
vec3 linearToSrgb(vec3 c) {
  c = max(c, vec3(0.0));
  bvec3 low = lessThanEqual(c, vec3(0.0031308));
  vec3 a = c * 12.92;
  vec3 b = 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055;
  return mix(b, a, low);
}
vec3 acesFitted(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}
void main() {
  vec3 c = srgbToLinear(texture(uImage, vUv).rgb);
  c *= exp2(uExposure) * uWhiteBalance;
  c = pow(max(c + uLift, vec3(0.0)), 1.0 / max(uGamma, vec3(0.01))) * uGain;
  c = max(vec3(0.0), 0.18 + (c - 0.18) * uContrast);
  float y = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = y + (c - y) * uSaturation;
  outColor = vec4(linearToSrgb(acesFitted(max(c, vec3(0.0)))), 1.0);
}
