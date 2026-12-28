const c=document.querySelector("canvas"),g=c.getContext('2d',{alpha:false});
c.width=270;c.height=480;g.imageSmoothingEnabled=false;
const r=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
const col=(p,s,e,...colors)=>{let v=g.createLinearGradient(0,s,0,e);colors.forEach((x,i)=>v.addColorStop(i/(colors.length-1),x));r(0,s,270,e-s,v)};
const txt=(t,x,y,size,ink='#fff')=>{g.textAlign='center';g.font='900 '+size+'px sans-serif';g.fillStyle='#0a0c28';g.fillText(t,x+1,y+2);g.fillStyle=ink;g.fillText(t,x,y)};
let z=77;function rng(){z=(z*1664525+1013904223)>>>0;return z/4294967296}
let buildings=[];for(let layer=0;layer<3;layer++){for(let i=-3;i<268;){const edge=Math.abs(i-130)/128,w=7+Math.floor(rng()*13),h=7+Math.floor((20+edge*80)*rng()+(layer===0?14:0));buildings.push({layer,x:i,w,h});i+=w}}
const sky=document.createElement('canvas');sky.width=270;sky.height=480;
function skybox(){
 col(0,0,182,'#100a35','#392080','#b42ca8','#f86699','#ffcc7b');
 for(let i=0;i<60;i++)r(rng()*270,rng()*100,1,1,i%4?'#dba4ff':'#fff');
 for(let y=-50;y<=50;y++){let w=Math.sqrt(2500-y*y);if(y<0||y%7<5)r(135-w,115+y,w*2,1,'hsl('+(32-(y+50)*0.42)+',100%,67%)')}
 for(const {x,w,h,layer:l} of buildings){
  let y=183-h; r(x,y,w,h,['#772578','#361158','#150d39'][l]);r(x+(x>135?0:w-2),y,2,h,l%2?'#fd42c1':'#665cec');
  if(h>50)r(x+4,y-9,1,9,'#fd6fbd');
  for(let j=y+4;j<180;j+=5)for(let i=x+2;i<x+w-2;i+=4)if(rng()>.55)r(i,j,2,2,['#73d6ff','#ff9cd2','#6860ed'][Math.floor(rng()*3)]);
 }
 sky.getContext('2d').drawImage(c,0,0)
}
skybox();
let time=0,dist=0,lane=0,pos=0,mode=0,t0=0,hazard=[],next=0,best=0,hit=0,score=0,flash=0,bonus=0;
const paint=[['#ff3e5f','#8c1045','#ff839e'],['#35d5ff','#2358be','#b1faff'],['#ffc63b','#d35518','#fff5a2'],['#ae69ff','#642cbb','#ffb9e9']];
function car(x,y,s,i){
 const [a,b,l]=paint[i],k='#110927';
 const f=(xx,yy,w,h,color)=>r(x+xx*s,y+yy*s,Math.max(1,s*w),Math.max(1,s*h),color);
 if(!i){f(-21,0,42,2,'#f24bf6');f(-16,1,5,4+Math.sin(time*98)*2,'#31bcff');f(11,1,5,4+Math.sin(time*98)*2,'#31bcff')}
 f(-21,-9,42,9,k);f(-18,-20,36,18,b);f(-13,-25,26,6,l);f(-14,-24,28,7,a);
 f(-12,-23,24,6,'#1b1647');f(-9,-23,18,2,'#3d3e85');f(-16,-20,32,4,k);
 f(-21,-16,42,11,a);f(-20,-16,40,1,l);f(-22,-14,44,8,b);f(-21,-12,42,5,k);
 f(-21,-19,42,2,a);f(-20,-20,40,1,l);
 for(let t of [-19,6]){f(t,-12,13,4,'#ff3363');f(t+1,-11,11,2,'#fff8d6');f(t+1,-5,8,2,a)}
 f(-4,-10,8,3,'#a8beff');f(-11,-4,22,2,'#080522');f(-19,-2,5,1,'#ffd2ff');f(14,-2,5,1,'#ffd2ff');
}
function scene(){
 g.drawImage(sky,0,0);
 col(0,179,480,'#571858','#271646','#120f2b');
 for(let y=179;y<480;y++){
  let d=(y-175)/300,w=9+d*173,m=Math.floor(3/d+dist/6)%2;
  if((3/d+dist/6)%1<.035)r(0,y,270,1,'#712178');
  r(135-w,y,2*w,1,m?'#201941':'#21183e');
  for(let side of [-1,1]){
   r(135+side*w-2,y,5,1,m?'#fb41a7':'#41eaff');
   r(135+side*w*.93,y,2,1,'#9253ff');
   if(m)r(135+side*w*.32,y,1+2*d,1,'#decffa');
  }
 }
 for(let i=0;i<14;i++){
  let f=(i*.073+dist*.00173)%1,d=f*f;
  for(let s of [-1,1]){
   let x=135+s*(14+d*178),y=178+d*300,h=3+d*120;
   r(x,y-h,1+d*3,h,'#ab4bf4');r(x,y-h,1,h,'#72e3ff');
   r(x-(s>0?d*27:0),y-h,1+d*27,2+d*2,'#f3f9ff')
  }
 }
 for(let o of hazard.slice().sort((a,b)=>a.p-b.p)){
  let d=o.p*o.p,x=135+o.l*(6+d*81),y=181+d*240;
  if(o.coin){let w=1+d*10;r(x-w,y-2*w,2*w,2*w,'#ff941a');r(x-w+1,y-2*w+1,2*w-2,2*w-3,'#fff388');r(x-1,y-w*1.7,2,w*1.1,'#ffb329')}
  else car(x,y,.15+d*1.29,o.color)
 }
 const px=135+pos*84;
 for(let j=0;j<2;j++){
  r(px+(-22+j*44),419,4,10+(time*237)%28,'#ce2ae4');r(px-21+j*44,419,2,10+(time*342)%13,'#ffadfe')
 }
 car(px,419,1.57,0);
 if(flash>0)txt('+100',px,360-(1-flash)*20,18,'#fff18a');
 if(mode===1){
  r(9,11,91,30,'#100928db');txt(''+score,54,32,18,'#67f6ff');
  r(158,11,103,30,'#100928db');txt(Math.round(105+Math.min(140,dist*.08))+' km/h',209,31,14);
  txt('‹',46,465,35,'#abbdff');txt('›',224,465,35,'#abbdff')
 }else{
  r(14,193,242,137,'#0c0b2cee');r(14,193,242,2,'#f531ac');r(14,328,242,2,'#54e2ff');
  txt(mode?'VA CHẠM':'NEON DRIFT',135,228,27,'#fff');txt(mode?'Điểm '+score+'  ·  Kỷ lục '+best:'Chạm trái hoặc phải để né xe',135,254,14,'#bce4ff');
  r(53,272,164,37,'#f631a0');txt(mode?'CHƠI LẠI':'XUẤT PHÁT',135,296,16);
 }
}
function tap(dir){
 if(mode!==1){if(performance.now()-hit<340)return;mode=1;dist=0;pos=lane=0;bonus=0;hazard=[];next=.35;return}
 lane=Math.max(-1,Math.min(1,lane+dir))
}
c.onpointerdown=e=>{e.preventDefault();tap(e.clientX<c.getBoundingClientRect().width/2?-1:1)};
window.onkeydown=e=>{if(e.repeat)return;if(['ArrowLeft','a','ArrowRight','d','Enter',' '].includes(e.key)){e.preventDefault();tap(['ArrowLeft','a'].includes(e.key)?-1:['ArrowRight','d'].includes(e.key)?1:0)}};
function loop(ms){
 let dt=Math.max(0,Math.min(.05,(ms-t0)/1000));t0=ms;time+=dt;
 if(mode===1){
  const speed=.37+Math.min(.41,dist*.00036);dist+=dt*speed*84;flash-=dt;next-=dt*speed;
  if(next<=0){
   let l=Math.floor(Math.random()*3)-1;hazard.push({l,p:0,color:1+Math.floor(Math.random()*3)});
   if(dist>210&&Math.random()<.38)hazard.push({l:l===1?0:l+1,p:0,color:2});
   else if(Math.random()>.2)hazard.push({l:l===-1?1:l-1,p:0,coin:true});
   next=.4+Math.random()*.1;
  }
  pos+=(lane-pos)*(1-Math.exp(-dt*18));
  for(let o of hazard){
   o.p+=dt*speed;
   if(o.p>.92&&o.p<1.055&&Math.abs(pos-o.l)<(o.coin?.43:.67)){
    if(o.coin){bonus+=100;o.p=2;flash=1}
    else{mode=2;hit=ms;best=Math.max(best,score)}
   }
  }
  score=Math.floor(dist)+bonus;hazard=hazard.filter(o=>o.p<1.2);
 }
 scene();requestAnimationFrame(loop)
}
requestAnimationFrame(loop);
