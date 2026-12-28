import {readFile} from 'node:fs/promises';
import {createKernel,loadKernelModule} from '../dist/arm/web.mjs';
const {relay}=JSON.parse(await readFile('qa/qa-config.json','utf8'));
const ctrl=new AbortController();const timer=setTimeout(()=>ctrl.abort(),50000);
try{
 const kernel=await loadKernelModule(await readFile('../dist/arm/unkernel.wasm'),{signal:ctrl.signal});
 const vm=await createKernel({kernel,signal:ctrl.signal,worker:false,memoryMiB:256,cpus:1,net:{kind:'net',backend:{kind:'wisp',servers:[relay],headers:{Origin:'http://127.0.0.1:4193'}}},log:s=>console.log(s.replace(/\/wisp\/[^\s]+/g,'/wisp/[redacted]'))});
 console.log('Kernel started');
 console.log(await vm.exec('sh',['-c','command -v wget; cat /etc/resolv.conf; ip route || true']));
 const r=await vm.exec('sh',['-c','wget -T 8 -O- http://test.apkjet.invalid:19091/']);
 console.log('AUTHORIZED',r);
 if(r.exitCode!==0 || !r.stdout.includes('APKJET-WISP-QA-OK')) throw Error('allowed route failed');
 const d=await vm.exec('sh',['-c','wget -T 5 -O- http://test.apkjet.invalid:19090/']);
 console.log('DENIED',d);
 if(d.exitCode===0)throw Error('unapproved route allowed');
 console.log('PASS: real unkernel Linux guest over Wisp');
}finally{clearTimeout(timer);ctrl.abort();setTimeout(()=>process.exit(process.exitCode??0),500).unref()}
