// SPDX-License-Identifier: GPL-3.0-only
export const gpuDisk=Object.freeze({
 size:237797376,sha256:'cd4fb7e3059726898048c00c825eecd764e765dbf47303db5a885386f6e6b11b',parts:15,prefix:'arm/gpu/os-',cache:'apkjet-system-gpu-v1',key:'gpu-runtime-0.385.0-v1'
});
// Browser capability only: this is not evidence that an Android app uses GPU.
export function gpuCapability(doc=document){
 let gl;
 try{
  gl=doc.createElement('canvas').getContext('webgl2',{failIfMajorPerformanceCaveat:true});
  if(!gl)return {ok:false,reason:'Trình duyệt không có WebGL2 tăng tốc'};
  const ext=gl.getExtension('WEBGL_debug_renderer_info');
  const renderer=ext?String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)):'';
  if(/swiftshader|llvmpipe|software rasterizer/i.test(renderer))return {ok:false,reason:'WebGL2 đang vẽ bằng phần mềm'};
  return {ok:true,reason:'Có WebGL2; GPU Android vẫn cần kiểm thử'};
 }catch(e){return {ok:false,reason:'Không mở được WebGL2'}}
 finally{try{gl?.getExtension('WEBGL_lose_context')?.loseContext()}catch{}}
}
