import {readFile,open} from 'node:fs/promises';
import {openAsBlob,readFileSync} from 'node:fs';
import {createKernel,loadKernelModule} from '../dist/arm/web.mjs';
import {createBlobBlockDevice} from '../dist/arm/unkernel-runner.js';
import {guestCommand} from '../dist/arm/runner-activity.js';
import {createHash} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
const d='../dist';
const path=process.argv[2]??d+'/demo/orbit.apk',mode=process.argv[3]??'jit';
const apk=await readFile(path);
const width=Number(process.argv[4]??360),height=Number(process.argv[5]??640);
const mem=apk.length>256*1048576?1536:768;
await import(d+'/arm/wasm_exec.js');
const go=new globalThis.Go(),{instance}=await WebAssembly.instantiate(readFileSync(d+'/arm/shiraz-assemble.wasm'),go.importObject);go.run(instance).catch(()=>{});
const prep=JSON.parse(globalThis.shirazPrepareBrowserApk(apk,'0.385.0'));
const disk=await openAsBlob(process.env.APKJET_TEST_DISK||'../base.erofs');
const ctrl=new AbortController();
const timer=setTimeout(()=>ctrl.abort(),180000);
const t0=performance.now(); 
const kernel=await loadKernelModule(await readFile(d+'/arm/unkernel.wasm'),{signal:ctrl.signal});
const vm=await createKernel({kernel,signal:ctrl.signal,worker:false,memoryMiB:mem,cpus:1,disks:[createBlobBlockDevice(disk)],display:{width,height}});
async function run(cmd){
 const r=await vm.exec('sh',['-c',cmd]);
 if(r.exitCode)throw Error(JSON.stringify(r));return r;
}
async function write(path,content){
 const proc=await vm.spawn('sh',['-c','cat > "$1"','--',path],{pty:false});
 proc.stdout.cancel().catch(()=>{});proc.stderr.cancel().catch(()=>{});
 const w=proc.stdin.getWriter(),data=typeof content==='string'?new TextEncoder().encode(content):content;
 for(let i=0;i<data.length;i+=256*1024)await w.write(data.subarray(i,i+256*1024));
 await w.close();
 if((await proc.ended).code!==0)throw Error('stage error '+path);
}
try{
 await run('mkdir -p /opt/shiraz /tmp/ov/upper /tmp/ov/work /tmp/shiraz /tmp/home; mount -t erofs -o ro /dev/wda /opt/shiraz; mount -t overlay overlay -o lowerdir=/opt/shiraz,upperdir=/tmp/ov/upper,workdir=/tmp/ov/work /tmp/shiraz; mkdir -p /tmp/shiraz/usr/android-lib; : > /tmp/input.txt');
 await write('/tmp/shiraz/usr/share/shiraz/shiraz-framework.jar',await readFile(d+'/arm/patches/framework-window.jar'));
 await run('rm -f /tmp/shiraz/usr/share/shiraz/oat/arm64/shiraz-framework.odex /tmp/shiraz/usr/share/shiraz/oat/arm64/shiraz-framework.vdex');
 await Promise.all([write('/tmp/shiraz/usr/share/shiraz/original.apk',apk),write('/tmp/shiraz/usr/share/shiraz/launch.properties',prep.launch_properties),write('/tmp/shiraz/usr/share/shiraz/application.properties',prep.application_properties)]);
 if(prep.native)await run('unzip -jo /tmp/shiraz/usr/share/shiraz/original.apk "lib/arm64-v8a/*.so" -d /tmp/shiraz/usr/android-lib >/dev/null');
 console.log('STAGED',Math.round(performance.now()-t0), mode,width,height);
 const cmd=guestCommand({runtimeCaps:{directConsole:true,hasAotLauncher:true},persistData:false,useVirgl:false,audio:false,sessionFs:false,heapMiB:mem>=1024?384:256,initHeapMiB:mem>=1024?96:64,width,height},mode);
 const start=performance.now(),proc=await vm.spawn('sh',['-c',cmd],{pty:false});
 let ended,logs='';
 proc.ended.then(x=>ended=x);
 for(const st of [proc.stdout,proc.stderr])void(async()=>{for await(const chunk of st)logs=(logs+new TextDecoder().decode(chunk)).slice(-3000)})().catch(()=>{});
 let first,frames=0,last='',lat=[],prev,buffer;
 let maxWait=apk.length>256*1048576?100000:25000;
 while(!ended&&performance.now()-start<maxWait&&(!first||performance.now()-first<2000)){
  const f=vm.frame(buffer);
  if(f?.data&&f.width&&f.height){
   const pix=new Uint32Array(f.data.buffer,f.data.byteOffset,f.data.byteLength/4);
   if(pix.some(p=>(p&0x00ffffff)!==0)){
    const h=createHash('sha256').update(f.data).digest('hex');
    if(h!==last){
     const now=performance.now();if(!first){first=now;console.log('FIRST',Math.round(now-start), f.width,f.height);}
     if(prev!=null)lat.push(now-prev);prev=now;frames++;last=h;
    }
   }
   buffer=f.data;
  }
  await delay(16);
 }
 console.log(JSON.stringify({mode,width,height,firstMs:first?Math.round(first-start):null,changedFrames:frames,intervalMs:lat.map(Math.round),ended,logs:logs.slice(-500)}));
 if(!first)process.exitCode=1;
 proc.kill('SIGKILL');
}finally{clearTimeout(timer);ctrl.abort();setTimeout(()=>process.exit(process.exitCode??0),300).unref()}
