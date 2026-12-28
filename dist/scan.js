// SPDX-License-Identifier: GPL-3.0-only
import { Inflate } from './libs/fflate.js';
export const MAX_APK_MIB=512;
const MiB=1048576, dec=new TextDecoder(), dec16=new TextDecoder('utf-16le');
const bad=(msg='Gói APK bị hỏng hoặc thiếu dữ liệu.')=>{throw Error(msg)};
const view=bytes=>new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
const crcTable=Uint32Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=(n&1)?(0xedb88320^(n>>>1)):n>>>1;return n>>>0});
function crc(bytes){let c=-1;for(let i=0;i<bytes.length;i++)c=crcTable[(c^bytes[i])&255]^(c>>>8);return (~c)>>>0}
function manifestInfo(bytes){
  const result={pkg:'',title:'',orientation:''};
  if(bytes[0]===60)bad('AndroidManifest.xml chưa được biên dịch. Hãy chọn APK đã đóng gói.');
  const v=view(bytes),u16=i=>v.getUint16(i,true),u32=i=>v.getUint32(i,true);
  if(bytes.length<16||u16(0)!==3||u32(4)>bytes.length)bad('AndroidManifest.xml không hợp lệ.');
  let strings=[], hasRoot=false, budget=0;
  for(let pos=u16(2);pos+8<=bytes.length;){
    const code=u16(pos), head=u16(pos+2),length=u32(pos+4),end=pos+length;
    if(length<8||end>bytes.length||head<8||head>length)bad();
    if(code===1){
      const count=u32(pos+8),utf8=u32(pos+16)&256,base=pos+u32(pos+20);
      if(count>150000||pos+head+count*4>end)bad();
      for(let i=0;i<count;i++){
        let p=base+u32(pos+head+4*i);
        if(p>=end)bad();
        let n;
        if(utf8){
          const next=()=>{let x=bytes[p++];return x&128?((x&127)<<8)+bytes[p++]:x};
          next(); n=next();
        }else{
          n=u16(p);p+=2;if(n&0x8000){n=((n&0x7fff)*65536)+u16(p);p+=2}n*=2;
        }
        if(!Number.isSafeInteger(n)||n<0||p+n>end||(budget+=n)>12*MiB)bad();
        strings.push((utf8?dec:dec16).decode(bytes.subarray(p,p+n)));
      }
    }
    if(code===0x102){
      const ex=pos+head,tag=strings[u32(ex+4)],off=ex+u16(ex+8),step=u16(ex+10),count=u16(ex+12);
      if(off+step*count>end||step<20)bad();
      if(tag==='manifest')hasRoot=true;
      for(let i=0;i<count;i++){
        const a=off+i*step,key=strings[u32(a+4)],type=bytes[a+15],d=u32(a+16),s=strings[u32(a+8)]??(type===3?strings[d]:'');
        if(tag==='manifest'&&key==='package')result.pkg=s;
        if(tag==='manifest'&&key==='split'&&s)result.split=true;
        if(tag==='application'&&key==='label'&&s&&!s.startsWith('@'))result.title=s.trim().slice(0,80);
        if(tag==='activity'&&key==='screenOrientation'&&!result.orientation)result.orientation=[0,6,8,11].includes(d)?'landscape':[1,7,9,12].includes(d)?'portrait':'';
      }
    }
    pos=end;
  }
  if(!hasRoot||!result.pkg||result.pkg.length>255)bad('Không đọc được tên gói Android.');
  return result;
}
export async function examine(file,force='auto',progress=()=>{}){
  if(!file||!file.name.toLowerCase().endsWith('.apk'))bad('Hãy chọn một tệp .apk. Bản thử chưa hỗ trợ XAPK, APKS hoặc ZIP.');
  if(file.size>MAX_APK_MIB*MiB)bad('APK vượt quá '+MAX_APK_MIB+' MiB. Hãy thử bản APK nhẹ hơn.');
  if(file.size<22)bad('Tệp rỗng hoặc chưa tải xong.');
  const read=async (offset,len)=>{
    if(len<0||offset<0||offset+len>file.size)bad();
    return new Uint8Array(await file.slice(offset,offset+len).arrayBuffer());
  };
  const n=Math.min(65557,file.size),trailer=view(await read(file.size-n,n));let at=n-22;
  while(at>=0&&(trailer.getUint32(at,true)!==0x06054b50||at+22+trailer.getUint16(at+20,true)!==n))at--;
  if(at<0)bad('Tệp không phải gói APK hợp lệ hoặc quá trình tải chưa hoàn tất.');
  const total=trailer.getUint16(at+10,true),len=trailer.getUint32(at+12,true),offset=trailer.getUint32(at+16,true);
  if(total===65535||len>16*MiB||offset+len>file.size-n+at||trailer.getUint32(at+4,true))bad('Định dạng ZIP nhiều phần hoặc ZIP64 chưa được hỗ trợ.');
  const data=await read(offset,len),v=view(data),entries=new Map();
  let expanded=0;
  for(let i=0,p=0;i<total;i++){
    if(p+46>len||v.getUint32(p,true)!==0x02014b50)bad();
    const a=v.getUint16(p+28,true),b=v.getUint16(p+30,true),c=v.getUint16(p+32,true);
    if(p+46+a+b+c>len||a>4096)bad();
    const key=dec.decode(data.subarray(p+46,p+46+a));
    if(!key||key.startsWith('/')||key.includes('\\')||key.includes('\0')||key.split('/').some(s=>s==='..'||s==='.')||entries.has(key))bad('Đường dẫn trong APK không hợp lệ.');
    if(v.getUint16(p+8,true)&1)bad('Không hỗ trợ tệp nén có mật khẩu.');
    const rec={key,method:v.getUint16(p+10,true),crc:v.getUint32(p+16,true),c:v.getUint32(p+20,true),n:v.getUint32(p+24,true),start:v.getUint32(p+42,true)};
    if(rec.start+rec.c>offset||(expanded+=rec.n)>768*MiB)bad('Dung lượng giải nén quá lớn hoặc tệp bị hỏng.');
    entries.set(key,rec);p+=46+a+b+c;
  }
  async function inflate(rec,limit){
    if(rec.n>limit||rec.c>limit+MiB)bad('Tài nguyên trong APK vượt giới hạn bộ nhớ.');
    const local=view(await read(rec.start,30));
    if(local.getUint32(0,true)!==0x04034b50||local.getUint16(8,true)!==rec.method)bad();
    const st=rec.start+30+local.getUint16(26,true)+local.getUint16(28,true);
    if(st+rec.c>offset)bad();
    const src=await read(st,rec.c);let out=src;
    if(rec.method===8){
      out=new Uint8Array(rec.n);let ptr=0;
      const inf=new Inflate(chunk=>{if(ptr+chunk.length>rec.n)bad();out.set(chunk,ptr);ptr+=chunk.length});
      for(let i=0;i<src.length;i+=4096)inf.push(src.subarray(i,i+4096),i+4096>=src.length);
      if(ptr!==rec.n)bad();
    }else if(rec.method!==0)bad('Phương thức nén chưa hỗ trợ.');
    if(out.byteLength!==rec.n||crc(out)!==rec.crc)bad('Dữ liệu trong APK không toàn vẹn.');
    return out;
  }
  if(!entries.has('AndroidManifest.xml'))bad('Không tìm thấy AndroidManifest.xml. Hãy chọn một APK độc lập.');
  const info=manifestInfo(await inflate(entries.get('AndroidManifest.xml'),8*MiB));
  if(info.split)bad('Đây là một phần của ứng dụng. Hãy chọn bản APK đầy đủ (universal).');
  const names=[...entries.keys()],libs=names.filter(x=>/^lib\/[^/]+\/[^/]+\.so$/i.test(x)),abis=[...new Set(libs.map(x=>x.split('/')[1]))];
  const engine=[['Unity',/libunity\.so$|libil2cpp\.so$/i],['Unreal',/lib(?:UE4|Unreal)\.so$/i],['Godot',/libgodot.*\.so$/i],['Cocos2d-x',/libcocos.*\.so$/i],['Flutter',/libflutter\.so$/]].find(([,r])=>libs.some(x=>r.test(x)))?.[0];
  const candidates=['assets/www/index.html','assets/public/index.html','assets/index.html','assets/www/index.htm','assets/game/index.html','assets/web/index.html','assets/html/index.html'];
  const map=new Map(names.map(x=>[x.toLowerCase(),x]));
  const page=candidates.map(x=>map.get(x)).find(Boolean)||names.find(x=>/^assets\/(?:[^/]+\/){1,3}index\.html?$/i.test(x)&&!/about|license|notice|manual|privacy|help|admob|legal|consent|ads\/|facebook/i.test(x));
  const hasDex=entries.has('classes.dex'),native=!!libs.length;
  if(!hasDex&&!native&&!page)bad('Gói này không chứa mã trò chơi. Có thể đây là APK tài nguyên.');
  const mode=force==='auto'?(page&&!engine?'web':native?'arm':'dex'):force;
  const nativeBytes=libs.filter(x=>x.startsWith('lib/arm64-v8a/')).reduce((sum,key)=>sum+entries.get(key).n,0);
  const unityBackend=engine==='Unity'?(libs.some(x=>/libil2cpp\.so$/i.test(x))?'IL2CPP':libs.some(x=>/libmono.*\.so$/i.test(x))?'Mono':'unknown'):null;
  const meta={...info,mode,abis,engine:engine||(native?'Android native':page?'WebView':'Android DEX'),unityBackend,page,hasDex,native,nativeBytes,expandedBytes:expanded};
  progress({meta});
  if(mode==='dex'&&!hasDex)bad('Không có classes.dex để chạy bằng chế độ DEX.');
  if(mode==='arm'&&native&&!abis.includes('arm64-v8a'))bad('APK này chỉ có thư viện '+abis.join(', ')+'. Hãy thử một bản có arm64-v8a.');
  if(mode!=='web')return {meta};
  if(!page)bad('Không tìm thấy trang HTML trong assets. Hãy chuyển về Tự động.');
  const root=page.slice(0,page.lastIndexOf('/')+1),files=[];
  const selected=[...entries.values()].filter(r=>r.key.startsWith(root)&&!r.key.endsWith('/'));
  if(selected.length>10000||selected.reduce((a,r)=>a+r.n,0)>160*MiB)bad('Nội dung web vượt quá 160 MB hoặc có quá nhiều tệp.');
  let i=0;
  for(const rec of selected){
    const bytes=await inflate(rec,96*MiB);
    files.push({path:rec.key.slice(root.length),bytes});
    if(++i%20===0)progress({msg:'Đang mở tài nguyên '+i+' / '+selected.length});
  }
  return {meta,files,entry:page.slice(root.length)};
}
if(typeof self!=='undefined'&&typeof document==='undefined')self.onmessage=async({data:{file,mode}})=>{
  try{
    const res=await examine(file,mode,p=>postMessage(p));
    postMessage({done:res},res.files?.map(x=>x.bytes.buffer)??[]);
  }catch(e){postMessage({error:e.message||'Không đọc được gói APK.'})}
};
