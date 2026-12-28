// SPDX-License-Identifier: GPL-3.0-only
// All user HTML, CSS and JS execute in the opaque-origin frame only.
export function webBoot(){
 const csp="default-src 'none'; base-uri 'none'; script-src 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob: data:; style-src 'unsafe-inline' blob: data:; img-src blob: data:; font-src data: blob:; media-src data: blob:; connect-src blob: data:; worker-src blob:; frame-src 'none'; form-action 'none'; object-src 'none';";
 return '<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="'+csp+'"><meta name="referrer" content="no-referrer"></head><body><script>('+inside.toString()+')('+JSON.stringify(csp)+');<\/script></body></html>';
}
function inside(csp){
 const send=v=>parent.postMessage(v,'*');
 window.addEventListener('message',function accept(e){
  if(e.source!==parent||!e.data?.files)return;removeEventListener('message',accept);
  const {files,entry}=e.data;
  try{
   const urls=new Map(),raw=new Map(files.map(f=>[f.path,f.bytes])),decoder=new TextDecoder();
   const types={js:'text/javascript',mjs:'text/javascript',cjs:'text/javascript',json:'application/json',css:'text/css',wasm:'application/wasm',html:'text/html',htm:'text/html',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',bmp:'image/bmp',gif:'image/gif',webp:'image/webp',svg:'image/svg+xml',avif:'image/avif',ogg:'audio/ogg',wav:'audio/wav',mp3:'audio/mpeg',mp4:'video/mp4',webm:'video/webm',m4a:'audio/mp4',ttf:'font/ttf',woff:'font/woff',woff2:'font/woff2',otf:'font/otf',xml:'text/xml',txt:'text/plain',atlas:'text/plain'};
   const lookup=(name,base='')=>{
     if(!name||typeof name!=='string'||/^(data:|blob:|#)/i.test(name))return name;
     const n=name.replace(/^file:\/\/\/android_asset\/(www\/|public\/)?/i,'').replace(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//,'/');
     try{
       const u=new URL(n,'https://game.invalid/'+base);
       if(u.hostname!=='game.invalid')return name;
       return decodeURIComponent(u.pathname.slice(1));
     }catch{return name}
   };
   const resolve=(s,base)=>urls.get(lookup(String(s),base))||s;
   const css=(s,b)=>s.replace(/url\(\s*(['"]?)([^"')]+)\1\s*\)/gi,(_,q,v)=>'url("'+resolve(v.trim(),b)+'")');
   for(const [n,bytes] of raw){
     const ext=n.split('.').pop().toLowerCase();
     if(ext==='css'||ext==='html'||ext==='htm')continue;
     urls.set(n,URL.createObjectURL(new Blob([bytes],{type:types[ext]||'application/octet-stream'})));
   }
   for(const [n,bytes] of raw)if(/\.css$/i.test(n))urls.set(n,URL.createObjectURL(new Blob([css(decoder.decode(bytes),n)],{type:'text/css'})));
   let doc=new DOMParser().parseFromString(decoder.decode(raw.get(entry)),'text/html');
   for(const el of doc.querySelectorAll('base,iframe,object,embed,meta[http-equiv],link[rel="preconnect"],link[rel="dns-prefetch"],link[rel="manifest"]'))el.remove();
   for(const el of doc.querySelectorAll('script[src],link[href],img[src],audio[src],video[src],source[src],input[src],video[poster]')){
    for(const k of ['href','src','poster']){
      if(!el.hasAttribute(k))continue;
      const path=el.getAttribute(k);el.setAttribute(k,resolve(path,entry));
      if(el.tagName==='SCRIPT'&&/(^|\/)cordova(\.min)?\.js($|\?)/i.test(path))el.remove();
    }
    el.removeAttribute('integrity');el.removeAttribute('crossorigin');
   }
   doc.querySelectorAll('style').forEach(s=>s.textContent=css(s.textContent,entry));
   doc.querySelectorAll('[style]').forEach(s=>s.setAttribute('style',css(s.getAttribute('style'),entry)));
   const html='<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="'+csp+'"><meta name="referrer" content="no-referrer"><style>html,body{margin:0;background:#060b16;color:white;overscroll-behavior:none}body{touch-action:none;-webkit-user-select:none;user-select:none}</style>'+doc.head.innerHTML+'</head>'+doc.body.outerHTML+'</html>';
   document.open();
   const storage=()=>{const m=new Map();return {get length(){return m.size},key:i=>[...m.keys()][i]??null,getItem:k=>m.get(String(k))??null,setItem:(k,v)=>m.set(String(k),String(v)),removeItem:k=>m.delete(String(k)),clear:()=>m.clear()}};
   for(const k of ['localStorage','sessionStorage'])try{Object.defineProperty(window,k,{value:storage()})}catch{}
   const origFetch=window.fetch;
   window.fetch=(src,opts)=>origFetch.call(window,resolve(typeof src==='string'?src:src.url||String(src),entry),opts);
   const xo=XMLHttpRequest.prototype.open;
   XMLHttpRequest.prototype.open=function(method,url,...args){return xo.call(this,method,resolve(url,entry),...args)};
   for(const cls of [HTMLImageElement,HTMLScriptElement,HTMLMediaElement,HTMLSourceElement,HTMLLinkElement]){
     const name=cls===HTMLLinkElement?'href':'src',d=Object.getOwnPropertyDescriptor(cls.prototype,name);
     if(d?.set)Object.defineProperty(cls.prototype,name,{...d,set(v){d.set.call(this,resolve(String(v),entry))}});
   }
   const sa=Element.prototype.setAttribute;
   Element.prototype.setAttribute=function(name,v){return sa.call(this,name,/^(src|href|poster)$/i.test(name)?resolve(String(v),entry):v)};
   let alerted=false;
   const failed=message=>{if(!alerted){alerted=true;send({fail:String(message).slice(0,350)})}};
   window.addEventListener('error',e=>{if(e.message)failed(e.message);else if(e.target?.tagName==='SCRIPT')failed('Game cần một tệp JavaScript không có trong APK.')},true);
   window.addEventListener('unhandledrejection',e=>failed(e.reason?.message||e.reason));
   window.addEventListener('load',()=>{
     document.dispatchEvent(new Event('deviceready'));
     setTimeout(()=>{
       if(!alerted){
         const visible=document.body.querySelector('canvas,video,img,svg,button,input,[role="button"]')||document.body.innerText.trim()||document.querySelector('body>*:not(script):not(style)');
         if(!visible)failed('Không có nội dung hiển thị. Có thể game cần API của Android.');
         else send({playing:true});
       }
     },85);
   },{once:true});
   document.write(html);document.close();
  }catch(err){send({fail:err.message})}
 });
 send({boot:true});
}
