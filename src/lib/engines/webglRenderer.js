import fragmentSource from '../../shaders/grade_pipeline.glsl?raw';

const vertexSource = `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  vec2 p = gl_VertexID == 0 ? vec2(-1.0,-1.0) : (gl_VertexID == 1 ? vec2(3.0,-1.0) : vec2(-1.0,3.0));
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p,0.0,1.0);
}`;
const copyFragment = `#version 300 es
precision highp float;
uniform sampler2D uFrame;
in vec2 vUv;
out vec4 outColor;
void main(){ outColor=texture(uFrame,vUv); }`;

function compile(gl,type,source) {
  const shader=gl.createShader(type);
  gl.shaderSource(shader,source);
  gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) {
    const message=gl.getShaderInfoLog(shader)||'Unknown shader compile error';
    gl.deleteShader(shader);
    throw new Error(message);
  }
  return shader;
}
function link(gl,vertex,fragment) {
  const program=gl.createProgram();
  const vertexShader=compile(gl,gl.VERTEX_SHADER,vertex),fragmentShader=compile(gl,gl.FRAGMENT_SHADER,fragment);
  gl.attachShader(program,vertexShader);
  gl.attachShader(program,fragmentShader);
  gl.linkProgram(program);
  gl.deleteShader(vertexShader);gl.deleteShader(fragmentShader);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program)||'Shader link failed');
  return program;
}
function uniform(gl,program,name,value) {
  const location=gl.getUniformLocation(program,name);
  if(location===null)return;
  if(Array.isArray(value))gl.uniform3fv(location,value);
  else gl.uniform1f(location,value);
}

/** WebGL2 renderer with RGBA16F intermediate storage when supported. */
export function createWebGLRenderer(canvas) {
  const gl=canvas?.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});
  if(!gl)return {supported:false,reason:'WebGL2 is unavailable'};
  const floatColor=Boolean(gl.getExtension('EXT_color_buffer_float'));
  const gradeProgram=link(gl,vertexSource,fragmentSource);
  const vao=gl.createVertexArray();
  const sourceTexture=gl.createTexture(),targetTexture=gl.createTexture(),framebuffer=gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D,sourceTexture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  return {
    supported:true,
    precision:floatColor?'RGBA16F':'RGBA8 fallback',
    render(imageData,params={}) {
      const {width,height}=imageData;
      canvas.width=width;canvas.height=height;gl.viewport(0,0,width,height);
      gl.bindTexture(gl.TEXTURE_2D,sourceTexture);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,imageData.data);
      gl.bindTexture(gl.TEXTURE_2D,targetTexture);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D,0,floatColor?gl.RGBA16F:gl.RGBA8,width,height,0,gl.RGBA,floatColor?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);
      gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,targetTexture,0);
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('HDR framebuffer is incomplete');
      gl.useProgram(gradeProgram);
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,sourceTexture);
      gl.uniform1i(gl.getUniformLocation(gradeProgram,'uImage'),0);
      uniform(gl,gradeProgram,'uExposure',params.exposure??0);
      uniform(gl,gradeProgram,'uContrast',params.contrast??1);
      uniform(gl,gradeProgram,'uSaturation',params.saturation??1);
      uniform(gl,gradeProgram,'uWhiteBalance',params.whiteBalance??[1,1,1]);
      uniform(gl,gradeProgram,'uLift',params.lift??[0,0,0]);
      uniform(gl,gradeProgram,'uGamma',params.gamma??[1,1,1]);
      uniform(gl,gradeProgram,'uGain',params.gain??[1,1,1]);
      gl.bindVertexArray(vao);
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,framebuffer);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null);
      gl.blitFramebuffer(0,0,width,height,0,0,width,height,gl.COLOR_BUFFER_BIT,gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      return {width,height,precision:this.precision};
    },
    destroy() {
      gl.deleteTexture(sourceTexture);gl.deleteTexture(targetTexture);gl.deleteFramebuffer(framebuffer);
      gl.deleteProgram(gradeProgram);gl.deleteVertexArray(vao);
    }
  };
}
