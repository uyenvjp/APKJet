// SPDX-License-Identifier: GPL-3.0-only
import {icon} from './icons.js';
import {webBoot} from './webview.js';
import {armProfile} from './arm/profile.js';
import {guestSize,qualityModes} from './arm/performance.js';
import {gpuCapability,gpuDisk} from './arm/gpu-profile.js';
const $=id=>document.getElementById(id);
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const demos=[
 {id:'neon',name:'Neon Drift',genre:'Đua xe',y:0,mode:'WebView',file:'Neon-Drift.apk'},
 {id:'kiem',name:'Kiếm Vân',genre:'Phiêu lưu',y:50,mode:'WebView',file:'Kiem-Van.apk'},
 {id:'cat',name:'Mèo Sao',genre:'Giải đố',y:100,mode:'DEX',file:'Meo-Sao.apk'},
 {id:'orbit',name:'Mèo Sao ARM64',genre:'Giải đố',y:100,mode:'ARM64',file:'Meo-Sao-ARM64.apk'}
];
const modes={auto:'Tự động',web:'WebView',dex:'Android DEX',arm:'Android ARM64'};
let pref='auto',lowData=false,quality='normal',gpuBeta=false;
try{let p=localStorage.getItem('jet-mode');if(Object.hasOwn(modes,p))pref=p;let q=localStorage.getItem('jet-quality');if(Object.hasOwn(qualityModes,q))quality=q;gpuBeta=localStorage.getItem('jet-gpu-beta')==='1';lowData=localStorage.getItem('jet-data')==='1'||(!localStorage.getItem('jet-data')&&navigator.connection?.saveData===true)}catch{}
function drawPad(el){
 const g=el.getContext('2d');
 function r(x,y,w,h,color='#62f7cb'){g.fillStyle=color;g.fillRect(x,y,w,h)}
 r(4,2,16,11,'#2aaaab');r(2,4,20,11,'#2aaaab');r(1,6,22,9,'#2aaaab');r(0,8,6,8,'#2983a6');r(18,8,6,8,'#2983a6');
 r(5,1,4,1,'#ecfff8');r(15,1,4,1,'#ecfff8');r(4,2,16,10);r(2,3,20,10);r(1,5,22,9);r(0,9,7,5);r(17,9,7,5);r(1,14,4,1);r(19,14,4,1);r(7,11,10,4,'#0d1120');r(6,13,12,1,'#0d1120');r(7,11,10,1,'#25bca6');
 const d='#10192d';r(6,5,2,6,d);r(4,7,6,2,d);r(15,8,2,2,d);r(18,5,2,2,d);r(4,3,6,1,'#afffe2')
}
document.querySelectorAll('.pad').forEach(drawPad);
const cg=$('cloud').getContext('2d');
function puff(x,y,w,h,col){cg.fillStyle=col;cg.fillRect(x,y,w,h)}
function pixelCloud(d,col){
 [[1,13,3,6],[3,10,3,3],[6,9,3,2],[8,6,3,4],[10,4,3,3],[13,2,9,3],[21,4,3,3],[23,6,3,5],[26,10,4,2],[29,11,2,3],[31,13,2,6],[29,18,3,3],[26,20,4,2],[22,21,5,2],[3,18,2,3],[5,20,3,2],[7,21,5,2]].forEach(([x,y,w,h])=>puff(x,y+d,w,h,col));
}
pixelCloud(1,'#19a89f');pixelCloud(0,'#68fcd2');puff(13,2,8,1,'#d3fff6');
for(let j=0;j<5;j++)puff(16-j,10+j,j*2+2,2,'#a3ffdb');
puff(15,15,4,11,'#69f6d0');puff(15,24,4,2,'#2fd8bb');
for(let i=0;i<24;i++){const m=document.createElement('span');m.style.cssText='left:'+((i*47+3)%99)+'%;top:'+((i*29+1)%92+3)+'%;animation-delay:-'+i*.73+'s;animation-duration:'+(4+i%6)+'s';document.querySelector('.motes').append(m)}
function buttonLabel(el,ic,title){el.innerHTML=icon(ic);el.title=title;el.setAttribute('aria-label',title)}
function size(n){return n>=1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB'}
for(const game of demos.slice(0,3)){
 const card=document.createElement('article');card.className='game';card.style.setProperty('--y',game.y+'%');
 card.innerHTML='<button class="play" aria-label="Chơi '+game.name+'"><span class="cover"></span><span class="caption"><span><span class="name">'+game.name+'</span><span class="genre">'+game.genre+'<span class="dot"></span><span>'+game.mode+'</span></span></span><span class="go">'+icon('Play')+'</span></span></button><a class="download" href="demo/'+game.id+'.apk" download="'+game.file+'" aria-label="Tải APK '+game.name+'" title="Tải APK '+game.name+'">'+icon('Download')+'</a>';
 card.querySelector('button').onclick=()=>playSample(game);$('cards').append(card);
}
let timer,cur=null,worker,deadline,frame,loadTicket=0;
const pop=(s)=>{clearTimeout(timer);$('toast').textContent=s;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,3100)};
const panel=$('panel'),content=$('content');
function dialog(title,html){
 $('panelTitle').textContent=title;content.innerHTML=html;
 if(!panel.open)panel.showModal();panel.scrollTop=0;
}
$('closePanel').onclick=()=>panel.close();
panel.addEventListener('click',e=>{if(e.target!==panel)return;let b=panel.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)panel.close()});
$('guide').onclick=()=>{
 dialog('Cách chơi trên APKJet','<p><strong>Chọn một tệp APK độc lập</strong> trên điện thoại hoặc kéo thả tệp từ máy tính vào vùng có hình đám mây. Trình chơi sẽ tự chọn cách mở phù hợp.</p><p><strong>Chạm, nhấp hoặc kéo</strong> ngay trên màn hình game. Nếu game nằm ngang, hãy xoay điện thoại và nhấn nút toàn màn hình.</p><p><strong>Lưu APK</strong> bằng biểu tượng đánh dấu trong thanh chơi. Thư viện chỉ lưu tệp trên trình duyệt này. Tiến trình chơi sẽ mất khi đóng game.</p><p>Để thử với một tệp có sẵn, bấm nút tải ở thẻ game rồi chọn lại tệp vừa tải. Không cần cài APK lên máy.</p><button class="btn" id="moreInfo">Các loại APK hỗ trợ</button>');
 $('moreInfo').onclick=compatibility;
};
function compatibility(){
 dialog('APK nào chạy được?','<p><strong>WebView</strong> · Game HTML5 có sẵn nội dung trong APK, chẳng hạn một số game Cordova, Construct hoặc RPG Maker. Plugin Android và một số bộ nạp tài nguyên có thể không hoạt động.</p><p><strong>Android DEX</strong> · Thử chạy trực tiếp mã Java/Kotlin bằng WineDroid. Phù hợp nhất với game 2D đơn giản. Lần đầu tải khoảng 15 MB.</p><p><strong>Android ARM64</strong> · Dùng Shiraz và unkernel cho một số APK có thư viện arm64-v8a. Cần trình duyệt hỗ trợ WebAssembly JSPI, khoảng 130 MB tải lần đầu và máy còn đủ RAM. Có thể mất hơn một phút để mở.</p><p>Chưa hỗ trợ APK chia nhỏ, XAPK, OBB, thư viện chỉ có ARM 32-bit, Google Play Services hoặc game cần máy chủ. APK Unity/Unreal dung lượng lớn có thể cần tới 2 GiB RAM riêng cho máy ảo; trình duyệt cần nhiều RAM hơn. Chỉ báo đang chơi khi nhận khung hình. Chưa đảm bảo các game này chạy; runtime hiện không có kết nối mạng.</p><p>Chỉ mở APK từ nguồn tin cậy. APKJet không kiểm tra mã độc.</p><button class="btn" id="orbit">Thử Mèo Sao ARM64</button> <p class="hint"><a href="demo/orbit.apk" download="Meo-Sao-ARM64.apk">Tải APK mẫu ARM64</a></p>');
 $('orbit').onclick=()=>{panel.close();playSample(demos[3])};
}
$('specs').onclick=compatibility;
$('prefs').onclick=()=>{
 const note={auto:'Nhận dạng từ nội dung tệp APK',web:'Chỉ mở phần web có trong gói',dex:'Bộ chạy nhẹ cho APK Java/Kotlin',arm:'Máy ảo thử nghiệm, khoảng 130 MB lần đầu'};
 dialog('Cài đặt trình chơi','<p>Chọn cách mở APK của bạn. Game mẫu luôn dùng chế độ tự động.</p>'+Object.keys(modes).map(k=>'<label class="option"><input type="radio" value="'+k+'" name="runner" '+(k===pref?'checked':'')+'><span><strong>'+modes[k]+'</strong><small>'+note[k]+'</small></span></label>').join('')+'<label class="settingline"><strong>Đồ họa ARM64</strong><select id="quality"><option value="normal">Cân bằng (360×640)</option><option value="smooth">Ưu tiên mượt (288×512)</option></select></label><p class="hint">Mượt giảm 36% số pixel cần vẽ; không cam kết 60 FPS. Chỉ áp dụng lần mở tiếp theo.</p><label class="settingline"><strong>GPU beta (WebGL2)</strong><input type="checkbox" id="gpuBeta" '+(gpuBeta?'checked':'')+'></label><p class="hint" id="gpuStatus"></p><p class="hint">GPU beta tải bộ Android riêng khoảng 227 MiB lần đầu. Chưa kiểm chứng trên điện thoại; tắt để trở lại chế độ ổn định.</p><label class="settingline"><strong>Hỏi trước khi tải bộ ARM64</strong><input type="checkbox" id="data" '+(lowData?'checked':'')+'></label><p class="hint">Dùng tùy chọn này khi đang kết nối 4G. Cài đặt được áp dụng ngay cho lần mở tiếp theo.</p><button class="subtle" id="clearDisk">Xóa bộ chạy ARM64 đã lưu</button>');
 const cap=gpuCapability();$('gpuStatus').textContent=cap.reason;$('gpuBeta').disabled=!cap.ok;if(!cap.ok){$('gpuBeta').checked=false;}
 $('gpuBeta').onchange=()=>{gpuBeta=$('gpuBeta').checked;try{localStorage.setItem('jet-gpu-beta',gpuBeta?'1':'0')}catch{}};
 $('quality').value=quality; $('quality').onchange=()=>{quality=$('quality').value;try{localStorage.setItem('jet-quality',quality)}catch{}};
 for(const el of content.querySelectorAll('input[name=runner]'))el.onchange=()=>{pref=el.value;try{localStorage.setItem('jet-mode',pref)}catch{}};
 $('data').onchange=e=>{lowData=e.target.checked;try{localStorage.setItem('jet-data',lowData?'1':'0')}catch{}};
 $('clearDisk').onclick=async e=>{try{await Promise.all([caches.delete('apkjet-system-v1'),caches.delete(gpuDisk.cache)]);e.target.textContent='Đã xóa bộ nhớ đệm ARM64'}catch{e.target.textContent='Trình duyệt không có bộ nhớ đệm ARM64'}};
};
$('credits').onclick=()=>{
 dialog('Mã nguồn & giấy phép','<p>APKJet sử dụng các dự án mã nguồn mở dưới đây. Mỗi thành phần giữ giấy phép riêng.</p><p><a href="licenses/code.zip" download>Mã nguồn APKJet và các game mẫu</a> · <a href="licenses/Shiraz-GPL3.txt" target="_blank" rel="noopener">GPL phiên bản 3</a></p><p><strong>WineDroid</strong> · Soham Bharambe<br><a href="licenses/WineDroid-source.tar.gz" download>Mã nguồn</a> · <a href="licenses/WineDroid.txt" target="_blank" rel="noopener">GPL phiên bản 3</a></p><p><strong>Shiraz</strong> · spectre-oss, phiên bản 0.385.0<br><a href="licenses/Shiraz-source.tar.gz" download>Mã nguồn</a> · <a href="licenses/Shiraz-GPL3.txt" target="_blank" rel="noopener">GPL phiên bản 3</a></p><p><strong>unkernel</strong> · Pooya Parsa<br><a href="https://github.com/pithings/unkernel/tree/8c60aa6" target="_blank" rel="noopener">Mã nguồn</a> · <a href="licenses/unkernel-GPL-2.txt" target="_blank" rel="noopener">GPL phiên bản 2</a> · <a href="licenses/unkernel-MIT.txt" target="_blank" rel="noopener">MIT</a></p><p><a href="licenses/notices.zip" download>Ghi công và giấy phép đi kèm</a> · Bao gồm fflate, Lucide, Be Vietnam Pro và Space Grotesk.</p>');
};
let db;
async function library(action,id,value){
 if(!db)db=await new Promise((resolve,reject)=>{
  const r=indexedDB.open('apkjet-private',1);r.onupgradeneeded=()=>r.result.createObjectStore('games',{keyPath:'id'});r.onerror=()=>reject(r.error);r.onsuccess=()=>resolve(r.result)
 });
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('games',action==='get'||action==='all'?'readonly':'readwrite'),store=tx.objectStore('games');
  const req=action==='all'?store.getAll():action==='put'?store.put(value):action==='delete'?store.delete(id):store.get(id);
  tx.oncomplete=()=>resolve(req.result);tx.onabort=tx.onerror=()=>reject(tx.error)
 });
}
function saved(state){
 $('save').classList.toggle('lit',state);$('save').setAttribute('aria-pressed',String(state));
 buttonLabel($('save'),state?'BookmarkCheck':'Bookmark',state?'Bỏ khỏi thư viện':'Lưu APK vào thư viện');
}
$('save').onclick=async()=>{
 const s=cur;if(!s?.file)return;
 $('save').disabled=true;
 try{
  const on=!!(await library('get',s.key));
  if(on)await library('delete',s.key);
  else await library('put',s.key,{id:s.key,name:s.name,file:s.file,demo:s.demo?.id,time:Date.now()});
  if(s===cur){saved(!on);pop(on?'Đã bỏ khỏi thư viện':'Đã lưu APK trên thiết bị này')}
 }catch{pop('Không lưu được APK. Kiểm tra dung lượng trình duyệt.')}
 finally{if(cur===s)$('save').disabled=false}
};
async function showLibrary(){
 dialog('Thư viện của bạn','<p>Đang mở thư viện…</p>');
 try{
  const items=await library('all');
  if(!panel.open||$('panelTitle').textContent!=='Thư viện của bạn')return;
  if(!items.length){
   content.innerHTML='<p>Chưa có APK nào được lưu. Trong lúc chơi, nhấn biểu tượng đánh dấu để lần sau có thể mở lại game trên trình duyệt này.</p><button class="btn" id="fromLibrary">'+icon('FolderOpen')+'Chọn tệp APK</button>'; $('fromLibrary').onclick=()=>{panel.close();choose()};return;
  }
  content.innerHTML='<p>Các APK đã lưu trên trình duyệt này. Tiến trình chơi không được lưu.</p>';
  for(const game of items.sort((a,b)=>b.time-a.time)){
   const cover=demos.find(d=>d.id===game.demo),row=document.createElement('div');row.className='libraryItem';
   row.innerHTML='<button class="libraryPlay"><span class="thumb '+(cover?'':'generic')+'">'+(cover?'':icon('FileBox'))+'</span><span></span><span class="go">'+icon('Play')+'</span></button><button class="icononly" title="Bỏ khỏi thư viện" aria-label="Bỏ khỏi thư viện">'+icon('Trash2')+'</button>';
   if(cover)row.style.setProperty('--y',cover.y+'%');
   const label=row.firstChild.children[1],meta=document.createElement('small');label.textContent=game.name;meta.textContent=size(game.file.size);label.append(meta);
   row.firstChild.onclick=()=>{panel.close();launch(game.file,cover)};
   row.lastChild.onclick=async()=>{try{await library('delete',game.id);showLibrary()}catch{pop('Không thể cập nhật thư viện.')}};
   content.append(row);
  }
 }catch{content.innerHTML='<p>Thư viện không khả dụng. Hãy cho phép lưu dữ liệu trang web trong trình duyệt.</p>'}
}
$('collection').onclick=showLibrary;
function setFull(flag){
 $('stage').classList.toggle('full',flag);$('shrink').hidden=!flag;resize();
}
function unzoom(){setFull(false);if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});try{screen.orientation.unlock()}catch{}}
$('shrink').onclick=unzoom;
$('zoom').onclick=async()=>{
 setFull(true);
 try{await $('stage').requestFullscreen({navigationUI:'hide'});if(cur?.demo&&navigator.maxTouchPoints)try{await screen.orientation.lock(cur.ratio>1?'landscape':'portrait')}catch{}}catch{}
};
document.addEventListener('fullscreenchange',()=>setFull(!!document.fullscreenElement));
function resize(){
 if(!frame||!cur)return;
 let w=$('arena').clientWidth,h=$('arena').clientHeight;
 if(cur.ratio){w=Math.min(w,h*cur.ratio);h=w/cur.ratio}
 frame.style.width=Math.floor(w)+'px';frame.style.height=Math.floor(h)+'px';
}
new ResizeObserver(resize).observe($('arena'));
function clean(){
 clearTimeout(deadline);worker?.terminate();worker=null;
 if(frame){if(cur?.meta.mode!=='web')frame.contentWindow?.postMessage({stop:true},location.origin);frame.remove();frame=null}
 $('confirmArm')?.remove()
}
function closeGame(){
 loadTicket++;clean();cur=null;unzoom();$('stage').hidden=true;document.body.classList.remove('inplay');$('toast').hidden=true;document.title='APKJet · Chơi APK trên trình duyệt';$('pick').focus({preventScroll:true});
}
$('exit').onclick=$('cancel').onclick=closeGame;
$('restart').onclick=()=>{if(cur)launch(cur.file,cur.demo,cur.mode)};
$('replace').onclick=()=>{closeGame();choose()};
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&cur&&!panel.open){if($('stage').classList.contains('full'))unzoom();else closeGame()}});
function fail(reason){
 if(!cur)return;
 const s=cur,mode=s.meta.mode;
 clean();$('error').hidden=false;$('loading').hidden=true;$('save').disabled=true;
 $('problemTitle').textContent=mode?'Game chưa khởi động được':'Chưa mở được tệp';
 const message=String(reason||'Không thể mở tệp APK.');
 const explain=mode&&/^(?:Uncaught|Error|WebAssembly|TypeError|Invalid|Failed|The |Shiraz|APK `|unsupported|unimplemented|missing|invalid)|\b(Cannot|Cannot read|java\.|\.apk`|RuntimeError|not found|memory access|failed|Unsupported|unsupported)\b/.test(message);
 $('diagnostics').hidden=!explain&&message.length<180;$('report').textContent=message.slice(-12000);
 $('cause').textContent=$('diagnostics').hidden?message:(mode==='web'?'Game có thể cần plugin Android hoặc tài nguyên bên ngoài APK.':mode==='dex'?'Bộ chạy DEX chưa hỗ trợ một thành phần của game này. Bạn có thể thử máy ảo ARM64.':'Game này có thể cần dịch vụ Google, máy chủ hoặc tăng tốc đồ họa mà bản thử chưa hỗ trợ.');
 if(s.gpu){$('alt').hidden=false;$('alt').textContent='Tắt GPU beta và thử lại';$('alt').onclick=()=>{gpuBeta=false;try{localStorage.setItem('jet-gpu-beta','0')}catch{}launch(s.file,s.demo,s.mode)};$('replace').focus({preventScroll:true});return}
 const next=mode==='dex'?'arm':mode==='web'&&s.meta.hasDex?'dex':mode==='arm'&&!s.meta.native&&s.meta.hasDex?'dex':null;
 $('alt').hidden=!next;$('alt').textContent=next==='arm'?'Thử ARM64 ≈ 130 MB':'Thử DEX';
 $('alt').onclick=()=>launch(s.file,s.demo,next);$('replace').focus({preventScroll:true})
}
function loading(text,pct){
 $('loadText').textContent=text;
 if(Number.isFinite(pct))$('meter').value=Math.min(100,Math.max(pct,$('meter').value));
}
function startPlayer(s,data){
 if(s!==cur)return;
 const web=data.meta.mode==='web',arm=data.meta.mode==='arm';
 const landscape=data.meta.orientation==='landscape';
 let profile;
 if(arm){try{profile=armProfile(s.file.size,data.meta.nativeBytes,data.meta.engine)}catch(e){fail(e.message);return}}
 s.ratio=web&&!data.meta.orientation?0:landscape?16/9:9/16;
 $('note').textContent=arm?'Ở lần mở đầu, bộ chạy ARM64 cần tải khoảng 130 MB và có thể mất hơn một phút.':web?'Đang mở tài nguyên có sẵn trong APK.':'Lần đầu cần tải khoảng 15 MB cho bộ chạy DEX.';
 frame=document.createElement('iframe');frame.title=s.name;
 frame.referrerPolicy='no-referrer';frame.setAttribute('allow','autoplay; fullscreen; gamepad');frame.style.opacity='0.01';frame.style.pointerEvents='none';
 if(web){frame.setAttribute('sandbox','allow-scripts');frame.srcdoc=webBoot()}
 else frame.src='player.html';
 const dims=guestSize(arm?quality:'normal',landscape);
 const gpu=arm&&gpuBeta&&gpuCapability().ok;s.gpu=gpu;
 s.payload=web?{files:data.files,entry:data.entry}:{file:s.file,mode:s.meta.mode,...dims,profile,gpu};
 if(gpu)$('note').textContent='GPU beta: bộ chạy mới khoảng 227 MiB, chỉ thử nếu có WebGL2 tăng tốc.';
 $('screen').append(frame);resize();clearTimeout(deadline);
 deadline=setTimeout(()=>fail(arm?'Quá thời gian khởi động ARM64. Hãy thử máy có nhiều RAM hơn hoặc tệp APK nhỏ hơn.':'Game không hiển thị trong thời gian chờ. Hãy thử một bộ chạy khác.'),arm?profile.deadlineMs:45000);
}
function launch(file,demo,force){
 loadTicket++;
 clean();unzoom();
 if(panel.open)panel.close();
 const s=cur={file,demo,mode:force||(demo?'auto':pref),name:demo?.name||file.name,meta:{}};
 $('stage').hidden=false;$('error').hidden=true;$('loading').hidden=false;$('save').disabled=true;$('toast').hidden=true;saved(false);
 $('restart').disabled=true;$('zoom').disabled=true;
 $('gameTitle').textContent=s.name;$('gameMeta').textContent=size(file.size);$('fps').hidden=true;$('fps').textContent='';$('meter').value=3;$('note').textContent='';loading('Đang đọc tệp APK',3);
 document.body.classList.add('inplay');$('cancel').focus({preventScroll:true});
 try{
  worker=new Worker(new URL('./scan.js',import.meta.url),{type:'module'});
  worker.onmessage=async({data:d})=>{
    if(cur!==s)return;
    if(d.meta){
      s.meta=d.meta;s.name=d.meta.title||demo?.name||file.name.replace(/\.apk$/i,'');
      $('gameTitle').textContent=s.name;
      $('gameMeta').textContent=[modes[d.meta.mode],d.meta.native?[d.meta.engine,d.meta.unityBackend].filter(Boolean).join(' '):'',size(file.size)].filter(Boolean).join('  ·  ');
      s.key=[d.meta.pkg,file.name,file.size,file.lastModified].join('/');
      document.title=s.name+' · APKJet';loading('Đang chuẩn bị '+modes[d.meta.mode],8)
    }
    if(d.error){fail(d.error);return}
    if(d.msg)loading(d.msg,22);
    if(!d.done)return;
    worker.terminate();worker=null;clearTimeout(deadline);
    if(s.meta.mode==='arm'&&lowData){
      let has=false;const gpu=gpuBeta&&gpuCapability().ok,cacheName=gpu?gpuDisk.cache:'apkjet-system-v1';
      try{has=await caches.has(cacheName)&&(await (await caches.open(cacheName)).keys()).length>0}catch{}
      if(s!==cur)return;
      if(!has){
        loading('Cần tải bộ chạy ARM64',10);$('note').textContent=(gpu?'GPU beta cần khoảng 227 MiB':'Lần đầu cần khoảng 130 MB')+' dữ liệu mạng. APK sẽ ở lại trên thiết bị.';
        const confirm=document.createElement('button');confirm.id='confirmArm';confirm.className='primary';confirm.textContent='Tải và chơi';confirm.onclick=()=>{confirm.remove();startPlayer(s,d.done)};$('note').after(confirm);return
      }
    }
    startPlayer(s,d.done);
  };
  worker.onerror=e=>{e.preventDefault();if(cur===s)fail('Không khởi động được bộ đọc APK. Hãy thử Chrome mới nhất.')};
  worker.postMessage({file,mode:s.mode});
  deadline=setTimeout(()=>fail('Quá thời gian kiểm tra APK. Hãy thử một tệp khác.'),60000)
 }catch(e){fail(e.message)}
}
window.addEventListener('message',e=>{
 if(!frame||e.source!==frame.contentWindow||!cur||!e.data||typeof e.data!=='object')return;
 const s=cur,d=e.data,web=s.meta.mode==='web';
 if(!web&&e.origin!==location.origin||web&&e.origin!=='null')return;
 if(d.boot&&s.payload){
   const v=s.payload;s.payload=null;
   frame.contentWindow.postMessage(v,web?'*':location.origin,web?v.files.map(x=>x.bytes.buffer):[]);
 }else if(d.fail){fail(String(d.fail).slice(-12000))}
 else if(d.msg&&!web)loading(String(d.msg).slice(0,140),d.pct);
 else if(!web&&s.meta.mode==='arm'&&d.gpuStatus){s.gpuStatus=String(d.gpuStatus).slice(0,45);}
 else if(!web&&s.meta.mode==='arm'&&d.metrics&&s.active){
   const n=d.metrics;if(Number.isFinite(n.fps)&&n.fps>=0&&n.fps<=1000){const e=$('fps');e.hidden=false;e.textContent=(s.gpuStatus?s.gpuStatus+' · ':'')+n.fps+' khung mới/s'+(Number.isFinite(n.p95)?' · p95 '+n.p95+' ms':'');e.title='Số khung hình mới thực sự vẽ; màn hình đứng yên sẽ thấp. Không phải FPS Unity.'}
 }
 else if(d.playing){
   if(!web&&d.width>0&&d.height>0)s.ratio=d.width/d.height;
   resize();if(s.active)return;s.active=true;clearTimeout(deadline);
   frame.style.opacity='1';frame.style.pointerEvents='auto';$('loading').hidden=true;$('restart').disabled=false;$('zoom').disabled=false;
   frame.focus();try{frame.contentWindow.focus()}catch{};
   library('get',s.key).then(hit=>{if(cur===s){saved(!!hit);$('save').disabled=false}}).catch(()=>{if(cur===s)$('save').disabled=false});
 }
});
async function playSample(game){
 const id=++loadTicket;
 try{
  const resp=await fetch('demo/'+game.id+'.apk');
  if(!resp.ok)throw Error();
  const b=await resp.blob();
  if(id===loadTicket)launch(new File([b],game.file,{lastModified:1,type:'application/vnd.android.package-archive'}),game);
 }catch{if(id===loadTicket)pop('Không tải được APK mẫu. Hãy kiểm tra kết nối và thử lại.')}
}
function choose(){$('file').value='';$('file').click()}
$('drop').onclick=choose;
$('file').onchange=e=>{const f=e.target.files[0];if(f)launch(f)};
let leave;
for(const n of ['dragenter','dragover','dragleave','drop'])document.addEventListener(n,e=>{
 e.preventDefault();if(cur||panel.open)return;
 clearTimeout(leave);
 if(n==='drop'){
  $('drop').classList.remove('over');const files=e.dataTransfer.files;
  if(files.length===1)launch(files[0]);else pop('Mỗi lần chỉ chọn một tệp APK.')
 }else if(n==='dragleave')leave=setTimeout(()=>$('drop').classList.remove('over'),80);
 else{$('drop').classList.add('over');e.dataTransfer.dropEffect='copy'}
});
document.addEventListener('paste',e=>{if(!panel.open&&!cur&&e.clipboardData?.files?.[0])launch(e.clipboardData.files[0])});
