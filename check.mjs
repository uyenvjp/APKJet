import {readFileSync,existsSync,readdirSync,statSync} from 'node:fs';
import assert from 'node:assert/strict';
import {examine,MAX_APK_MIB} from './dist/scan.js';
import {armProfile} from './dist/arm/profile.js';
import {webBoot} from './dist/webview.js';
import {createHash} from 'node:crypto';
import {zipSync,strToU8} from './dist/libs/fflate.js';
import {icon} from './dist/icons.js';
const load=p=>readFileSync('dist/'+p);
for(const [id,mode,title,orientation] of [['neon','web','Neon Drift','portrait'],['kiem','web','Kiếm Vân','landscape'],['cat','dex','Mèo Sao','portrait'],['orbit','arm','Mèo Sao ARM64','portrait']]){
  const appfile=new File([load('demo/'+id+'.apk')],id+'.apk');
  const {meta,files}=await examine(appfile);
  assert.equal(meta.mode,mode);assert.equal(meta.title,title);assert.equal(meta.orientation,orientation);
  assert.equal(meta.pkg,'studio.apkjet.'+id);
  if(mode==='web'){
    assert.deepEqual(files.map(x=>x.path).sort(),['game.css','game.js','index.html']);
    for(const f of files)assert.equal(Buffer.compare(f.bytes,readFileSync('games/'+id+'/assets/www/'+f.path)),0)
  }
  if(id==='orbit')assert.deepEqual(meta.abis,['arm64-v8a']);
  if(id==='cat')await assert.rejects(()=>examine(appfile,'web'),/HTML/);
  console.log('OK',id,mode,appfile.size);
}
await assert.rejects(()=>examine(new File(['abc'],'corrupt.apk')));
await assert.rejects(()=>examine(new File([new Uint8Array(500)],'corrupt.apk')));
await assert.rejects(()=>examine(new File([load('demo/kiem.apk')],'wrong.apk.zip')));
await assert.rejects(()=>examine(new File([zipSync({'game.dat':strToU8('hello')})],'bad.apk')),/AndroidManifest/);
await assert.rejects(()=>examine(new File([zipSync({'../no':strToU8('fake')})],'bad.apk')),/Đường dẫn/);
await assert.rejects(()=>examine({name:'large.apk',size:MAX_APK_MIB*1048576+1}),/512/);
let blob=load('demo/kiem.apk');blob[52]^=0x56;
await assert.rejects(()=>examine(new File([blob],'changed.apk')));
assert.deepEqual(armProfile(514129502,237376357,'Unity'),{memoryMiB:1536,large:true,deadlineMs:720000});
assert.equal(armProfile(16901,1024,'Android native').memoryMiB,768);
assert.throws(()=>armProfile(536870912, 1500*1048576,'Unity'),/2 GiB/);
console.log('Invalid, malformed, oversize and damaged cases rejected.');
for(const tag of load('index.html').toString().matchAll(/data-icon="([^"]+)"/g))assert(!icon(tag[1]).includes('undefined'));
assert(!load('index.html').toString().includes('test-internal'));
assert(webBoot().includes("default-src 'none'"));
const m=JSON.parse(load('arm/disk.json').toString());
if(m.local){
 const disk=createHash('sha256');for(let i=0;i<7;i++)disk.update(load('arm/os-'+i+'.bin'));
 assert.equal(disk.digest('hex'),'9165e119a07133d24c4c22bcd928813d0a83cd0616a45bccf0fc7817ab321135')
}
for(const f of ['libs/wd.wasm','arm/shiraz-assemble.wasm','arm/unkernel.wasm'])assert.equal(load(f).subarray(0,4).toString('hex'),'0061736d');
for(const f of ['index.html','player.html','main.js','main.css']){
 let file=load(f).toString();
 for(const m of file.matchAll(/(?:src=|href=|url\()["']?([^"'\s)]+)["']?/g)){
  let name=m[1].replace(/^\.\//,'');
  if(name===''||name.includes('+')||name.includes(':')||name.endsWith('/'))continue;
  assert(existsSync('dist/'+name),'missing '+name)
 }
}
console.log('Assets, runtime headers, source downloads and menu icons OK');

assert.equal(createHash('sha256').update(load('arm/patches/framework-window.jar')).digest('hex'),'9a866c5def473ecf3ecb20517f985c5e85a0317871f8fe636244c58f3f4ecf2b');
console.log('Pinned framework compatibility overlay validated.');

const {guestSize,createMotionQueue,createFrameMeter}=await import('./dist/arm/performance.js');
assert.deepEqual(guestSize('smooth'),{w:288,h:512});
assert.deepEqual(guestSize('smooth',true),{w:512,h:288});
assert.deepEqual(guestSize('unknown'),{w:360,h:640});
assert.equal(288*512/(360*640),.64);
const sent=[];let cb=null;let seq=0;
const queue=createMotionQueue(x=>sent.push(x),fn=>{cb=fn;return ++seq},()=>{cb=null});
queue.action('down');queue.move('m1');queue.move('m2');queue.action('up');
assert.deepEqual(sent,['down','m2','up']);
queue.action('down2');queue.move('m3');cb();assert.deepEqual(sent.slice(-2),['down2','m3']);
queue.move('m4');queue.close();assert.equal(cb,null);assert(!sent.includes('m4'));
const meter=createFrameMeter(0);
for(let i=1;i<=60;i++)meter.frame(i*1000/60);
assert.deepEqual(meter.snapshot(1000),{fps:60,frames:60,p95:17});
assert.deepEqual(meter.snapshot(2000),{fps:0,frames:0,p95:null});
console.log('Frame meter, resolution profiles and touch ordering OK');

const {gpuDisk,gpuCapability}=await import('./dist/arm/gpu-profile.js');
const gpuHash=createHash('sha256');let gpuSize=0;
for(let i=0;i<gpuDisk.parts;i++){const b=load('arm/gpu/os-'+String(i).padStart(2,'0'));gpuHash.update(b);gpuSize+=b.length}
assert.equal(gpuSize,gpuDisk.size);assert.equal(gpuHash.digest('hex'),gpuDisk.sha256);
assert.equal(createHash('sha256').update(load('arm/virgl.wasm')).digest('hex'),'8d0fa5ff9ac7c9360f82fd3d88b530e2d9510076d0d6fef0a7ff2cb344d35979');
assert.equal(createHash('sha256').update(load('arm/virgl.mjs')).digest('hex'),'ab244c6bbd34b22a36a3042b01acb92412d109ef7f6ca61c41abc1b2d8276115');
assert.equal(gpuCapability({createElement:()=>({getContext:()=>null})}).ok,false);
assert.equal(gpuCapability({createElement:()=>({getContext:()=>({getExtension:n=>n.includes('debug')?{UNMASKED_RENDERER_WEBGL:1}:null,getParameter:()=> 'SwiftShader'})})}).ok,false);
assert.equal(gpuCapability({createElement:()=>({getContext:()=>({getExtension:()=>null})})}).ok,true);
console.log('GPU runtime bytes, virgl artifacts and capability gate OK');
