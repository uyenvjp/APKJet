// SPDX-License-Identifier: GPL-3.0-only
import {createFrameMeter,createMotionQueue} from './arm/performance.js';
import {gpuCapability,gpuDisk} from './arm/gpu-profile.js';
const display=document.querySelector('div'),canvas=document.querySelector('canvas'),ac=new AbortController(),signal=ac.signal;
let started=false,stopped=false,session,log='',width,height,metricsTimer,motion;
const send=data=>{if(!stopped)parent.postMessage(data,location.origin)};
const msg=(text,pct)=>send({msg:text,pct});
function error(e){
 if(stopped)return;
 send({fail:String(e?.message||e).slice(-12000)});stop();
}
function stop(){
 if(stopped)return;stopped=true;clearInterval(metricsTimer);motion?.close();ac.abort();
 session?.stop({keepWarm:false}).catch(()=>{});
}
addEventListener('pagehide',stop);
function ready(w,h){
  if(!started||width!==w||height!==h){
    width=w;height=h;started=true;send({playing:true,width:w,height:h});canvas.focus();
  }
}
async function dex(file){
 msg('Đang tải bộ chạy DEX',35);
 const apk=new Uint8Array(await file.arrayBuffer());
 display.dataset.displayWidth=width;display.dataset.displayHeight=height;canvas.width=width;canvas.height=height;
 document.addEventListener('winedroid-status',e=>{if(e.detail.failed)error(e.detail.message)});
 document.addEventListener('winedroid-frame',e=>ready(e.detail.logicalWidth||canvas.width,e.detail.logicalHeight||canvas.height));
 let wd;
 const src=await fetch('libs/wd.wasm',{signal});
 if(!src.ok)throw Error('Không tải được bộ chạy DEX.');
 const wasmBinary=await src.arrayBuffer();msg('Đang khởi động Android DEX',62);
 await new Promise((resolve,reject)=>{
  wd=globalThis.Module={canvas,wasmBinary,print(){},printErr(x){log=(log+'\n'+x).slice(-700)},onRuntimeInitialized:resolve,onExit:n=>{if(n)error(log||'Ứng dụng đã đóng.')},onAbort:x=>error(log||x||'Bộ chạy DEX dừng đột ngột.')};
  const js=document.createElement('script');js.src='libs/winedroid.js';js.onerror=()=>reject(Error('Không tải được WineDroid.'));document.head.append(js)
 });
 if(stopped)return;
 wd.FS.mkdirTree('/winedroid-upload');wd.FS.writeFile('/winedroid-upload/app.apk',apk);
 msg('Đang vẽ khung hình đầu tiên',86);
 try{if(wd._winedroid_web_launch(width,height)!==0)throw Error(log||'APK không khởi động được với WineDroid.')}catch(e){if(e!=='unwind')throw e}
}
const diskPath='base/Shiraz-Browser-Runtime-0.385.0-aarch64.erofs';
const diskHash='9165e119a07133d24c4c22bcd928813d0a83cd0616a45bccf0fc7817ab321135';
const diskLen=114143232;
async function androidDisk(gpu=false){
 const config=gpu?gpuDisk:{size:diskLen,sha256:diskHash,parts:7,cache:'apkjet-system-v1',key:'https://shiraz.foo/'+diskPath,prefix:'arm/os-'};
 const totalMiB=Math.ceil(config.size/1048576);
 let cache;
 try{cache=await caches.open(config.cache)}catch{}
 let url=new URL(config.key,location.href).href;
 let stored=await cache?.match(url),blob;
 if(stored)blob=await stored.blob();
 if(!blob||blob.size!==config.size){
  const chunks=[];let total=0;
  const take=async(res)=>{
    if(!res.ok)throw Error('Không tải được bộ chạy ARM64 ('+res.status+').');
    const reader=res.body.getReader();
    for(;;){
      const {done,value}=await reader.read();if(done)break;total+=value.byteLength;
      if(total>config.size)throw Error('Bộ chạy ARM64 sai kích thước.');
      chunks.push(value);msg('Đang tải Android ARM64 · '+Math.round(total/1048576)+' / '+totalMiB+' MiB',14+48*total/config.size);
    }
  };
  try{
    if(!gpu&&!await fetch('arm/disk.json',{signal}).then(r=>r.ok?r.json():null).then(d=>d?.local).catch(()=>false))throw Error('external');
    for(let i=0;i<config.parts;i++)await take(await fetch(config.prefix+(gpu?String(i).padStart(2,'0'):i+'.bin'),{signal}));
  }catch(e){
    if(gpu||e.message!=='external')throw e;
    try{await take(await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer'}))}catch(e){throw Error('Chưa tải được gói Android ARM64 từ Shiraz. Kiểm tra mạng, rồi thử lại.')}
  }
  blob=new Blob(chunks);chunks.length=0;
 }
 msg('Đang kiểm tra bộ chạy ARM64',64);
 const sum=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),x=>x.toString(16).padStart(2,'0')).join('');
 if(sum!==config.sha256){await cache?.delete(url);throw Error('Dữ liệu bộ chạy ARM64 không đúng phiên bản.')}
 if(!stored)try{await cache?.put(url,new Response(blob))}catch{}
 return new File([blob],gpu?'android-arm64-gpu.erofs':'android-arm64.erofs',{lastModified:0});
}
async function arm(file,profile,gpuRequested=false){
 const gpu=gpuRequested&&gpuCapability().ok;
 if(gpuRequested&&!gpu)send({gpuStatus:'GPU không hỗ trợ; CPU'});
 msg('Đang kiểm tra hỗ trợ WebAssembly',9);
 const api=await import('./arm/unkernel-runner.js');
 const support=await api.checkBrowserSupport();
 if(!support.ok)throw Error('Trình duyệt thiếu WebAssembly JSPI. Thử Chrome mới trên Android hoặc máy tính. '+support.problems.join(' '));
 const {inspectApkForBrowser}=await import('./arm/apk-inspector.js');
 const base=new URL('arm',location.href).href;
 msg('Đang phân tích APK ARM64 · '+Math.ceil(file.size/1048576)+' MiB',12);
 const {prepared,apkBytes}=await inspectApkForBrowser(base,file,'0.385.0',signal);
 msg('Đang mở bộ chạy Android',14);
 const disk=await androidDisk(gpu);
 const ctx=canvas.getContext('2d',{alpha:false});let gpuDrew=false,fbDrew=false;
 let pointer=null,meter;motion=createMotionQueue(cmd=>session?.sendCommand(cmd));
 metricsTimer=setInterval(()=>{if(!started||!meter)return;const metrics=meter.snapshot();if(metrics)send({metrics})},1100);
 const coord=e=>{const box=canvas.getBoundingClientRect();return Math.max(0,Math.min(width-1,Math.floor((e.clientX-box.left)*width/box.width)))+' '+Math.max(0,Math.min(height-1,Math.floor((e.clientY-box.top)*height/box.height)))};
 canvas.onpointerdown=e=>{if(!session||pointer!==null)return;canvas.focus();session.resumeAudio();canvas.setPointerCapture(e.pointerId);pointer=e.pointerId;motion.action('down '+coord(e));e.preventDefault()};
 canvas.onpointermove=e=>{if(pointer===e.pointerId)motion.move('move '+coord(e))};
 canvas.onpointerup=canvas.onpointercancel=e=>{if(pointer===e.pointerId){pointer=null;motion.action('up '+coord(e))}};
 for(const type of ['keydown','keyup'])addEventListener(type,e=>{for(const cmd of api.keyboardEventToLiveCommands(e,type==='keydown')){session?.sendCommand(cmd);e.preventDefault()}});
 session=await api.startShirazBrowserSession({
   signal,base,apkBytes,prepared,width,height,runtimeSource:{kind:'local-image',file:disk,format:'erofs',version:'0.385.0',features:['fb0','aot']},
   artMode:'interpreter',memoryMiB:profile?.memoryMiB??768,persistData:false,enableSnapshot:false,enableAudio:true,enableGpu:gpu,cpuCount:'auto',
   onProgress:p=>{if(!started)msg(p.step==='art'?'Đang mở ứng dụng Android':p.step==='mount'?'Đang nạp APK':'Đang khởi động máy ảo',65+(p.percent||0)*0.34)},
   onGpuDraw:gpu?g=>{const {width:w,height:h}=g.scanout||{};if(!(w>0&&h>0))return false;if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}const drew=g.drawFrame(ctx);if(drew){if(!gpuDrew){gpuDrew=true;send({gpuStatus:'GPU scanout'})}(meter??=createFrameMeter()).frame();ready(w,h)}return Boolean(drew)}:null,
   onFrame:f=>{if(gpu&&!fbDrew&&!gpuDrew){fbDrew=true;send({gpuStatus:'GPU beta · framebuffer'})}if(canvas.width!==f.width||canvas.height!==f.height){canvas.width=f.width;canvas.height=f.height}ctx.putImageData(new ImageData(f.data,f.width,f.height),0,0);(meter??=createFrameMeter()).frame();ready(f.width,f.height)},
   onStage:s=>{if(!started)msg(String(s).slice(0,140),null)},
   onRuntimeInfo:x=>{if(gpu)send({gpuStatus:x.useVirgl?'GPU beta · chờ khung':'CPU'});log=(log+'\n[Runtime] '+JSON.stringify(x)+'\n').slice(-12000)},
   onLog:s=>{log=(log+s).slice(-12000)},onExit:s=>error(log||s?.message||'Ứng dụng Android đã đóng.')
 });
 if(stopped)session.stop({keepWarm:false}).catch(()=>{});
}
let boot=false;
addEventListener('message',async e=>{
 if(e.source!==parent||e.origin!==location.origin)return;
 if(e.data?.stop){stop();return}
 if(!e.data?.file||boot)return;boot=true;
 const {file,mode,w,h}=e.data;width=w;height=h;
 try{await (mode==='dex'?dex(file):arm(file,e.data.profile,e.data.gpu))}catch(e){error(e)}
});
addEventListener('error',e=>{if(e.message)error(e.message)});
addEventListener('unhandledrejection',e=>error(e.reason));
send({boot:true});
