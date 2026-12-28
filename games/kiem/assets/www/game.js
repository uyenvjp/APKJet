const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
canvas.width=480;canvas.height=270;ctx.imageSmoothingEnabled=false;
const floor=Math.floor, sin=Math.sin;
function px(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
function text(s,x,y,col,size){ctx.textAlign='center';ctx.font='bold '+size+'px sans-serif';ctx.fillStyle='#0f334d';ctx.fillText(s,x,y+1);ctx.fillStyle=col;ctx.fillText(s,x,y)}
function line(x,y,x2,y2,color,w){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke()}
let sky=ctx.createLinearGradient(0,0,0,260);sky.addColorStop(0,'#1886cb');sky.addColorStop(.55,'#82dcfc');sky.addColorStop(1,'#ffedda');
let time=0,last=0,y=133,tar=133,used=0,mode=0,score=0,x=90,targets=[],pollen=[],speed,rest=0,best=0,shield,flash=0,tick=0;
function mountain(x,h,layer){
 const a=['#74bddd','#3687a4','#215876'][layer],b=['#a4ddec','#64b7c6','#348e98'][layer];
 for(let d=0;d<h;d+=3){
  const t=d*0.048,w=5+Math.floor(d*.23)+Math.floor(2*sin(t*4)+3*sin(t*1.4));
  px(x-w,270-h+d,w*2,3,a);px(x-w,270-h+d,Math.ceil(w*(.75+.2*sin(t))),3,b);
  if(d<14){px(x-w-6,270-h+d-1,w*2+12,3,layer===0?'#9ed5dc':'#32a591')}
 }
 if(h>143&&layer!==0){
  for(let k=0;k<3;k++){
   let top=270-h-12-k*10;px(x-7,top,14,11,'#ae4936');px(x-4,top,8,10,'#ffc866');
   for(let i=0;i<5;i++)px(x-5-i*2,top-4+i,10+4*i,2,i===4?'#614458':'#bb493b');
   px(x-15,top-1,3,2,'#643a47');px(x+12,top-1,3,2,'#643a47')
  }
  px(x,270-h-41,1,7,'#995850');
 }
}
function cloud(cx,cy,s,a){
 ctx.globalAlpha=a;
 for(let i=-3;i<=3;i++){
  let h=5+Math.round((4-Math.abs(i))*s*3+3*sin(i*5));
  px(cx+i*10*s,cy-h,19*s,h,'#f9ffff');px(cx+i*10*s-4,cy-h+5,25*s,Math.max(3,h-4),'#f8ffff');
 }
 px(cx-44*s,cy+1,101*s,4,'#c4e9fa');ctx.globalAlpha=1;
}
const hair=['    nnnnnn    ','   nwwwwwvn   ','  nwvwvwwwnn  ','  nwwwwwvvwwn ','  nvvvvwpwpnn ','  nvwvwpffnpn ','  nfvwpfffnpn ','   nvvpfrrfpn ','    nnnppppn  ','   rrrerrrr   ','  nawwaewep   ',' nawwwtwtn    ','nwvvwtwwnkn   ','nvvannnmpkn   ',' nnkk  nkkk   '];
const pal={n:'#253459',p:'#fba774',v:'#b9cdee',w:'#fff',f:'#ffe4cc',r:'#f34150',e:'#ffc944',a:'#028f8b',t:'#40e0ce',k:'#352739',m:'#45455e'};
function hero(){
 const Y=Math.round(y);
 for(let i=0;i<25;i++){
  let dy=sin(time*8+i*.28)*i*.21;
  px(x-12-i*2,Y-10+dy,3,Math.max(1,9-i*.32),'#d1e1fa');
  px(x-12-i*2,Y-11+dy,3,Math.max(1,7-i*.32),'#fff');
  px(x-10-i*2,Y+4+dy*1.4,3,3,'#db2847');px(x-11-i*2,Y+4+dy*1.4,3,1,'#ff7676');
 }
 px(x-49,Y+17,81,3,'#53ffed');px(x-38,Y+17,67,1,'#fff');px(x-30,Y+19,62,1,'#06838c');px(x+32,Y+17,4,1,'#efffff');
 px(x-26,Y+15,3,8,'#dc9941');px(x-36,Y+16,10,4,'#834442');px(x-39,Y+15,6,6,'#fff388');
 hair.forEach((row,j)=>[...row].forEach((k,i)=>{if(pal[k])px(x-15+i*2,Y-13+j*2,2,2,pal[k])}));
 px(x-14,Y-16,6,5,'#ffc64b');px(x-13,Y-15,4,3,'#059f8d');
 if(flash>0) {ctx.globalAlpha=flash;ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,28,0,6.29);ctx.stroke();ctx.globalAlpha=1}
}
function start(){mode=1;score=0;targets=[];y=tar=133;speed=88;used=0;shield=3;flash=0;tick=0}
function drop(){
 let a=Math.random()*136+60,b=a<133?a+70:a-70;
 targets.push({x:510,y:a,gem:true,spin:time});targets.push({x:510,y:b,gem:false,spin:time});
}
function drawObj(o){
 let a=o.x,b=o.y+5*sin(o.spin+time*3);
 if(o.gem){
  ctx.globalAlpha=.4;px(a-10,b-11,20,23,'#fff1a0');ctx.globalAlpha=1;px(a-6,b-8,12,16,'#df771b');px(a-8,b-5,16,10,'#ff9e15');
  px(a-6,b-5,12,10,'#ffe146');px(a-4,b-7,8,14,'#ffe146');px(a-3,b-4,3,6,'#fffac5');px(a+4,b-13,1,5,'white');px(a+2,b-11,5,1,'white')
 }else{
  for(let i=0;i<16;i++){let h=13-i*.7;px(a+i,b+sin(time*9+i)*2-h/2,2,h,'#ae428a')}
  px(a-8,b-8,16,16,'#69296c');px(a-11,b-5,22,10,'#542569');px(a-8,b-13,4,8,'#36245a');px(a+3,b-13,4,8,'#36245a');px(a-7,b-3,5,3,'#fff68b');px(a+1,b-3,4,3,'#ff7941');
 }
}
let move=0;
function loop(ms){
 let dt=Math.min(.04,(ms-last)/1000);last=ms;time+=dt;rest-=dt;
 if(mode===1){
  tick+=dt;used-=dt;flash-=dt;speed=Math.min(226,88+tick*3.6);
  if(used<=0){drop();used=145/speed;}
  tar=Math.max(33,Math.min(235,tar+move*dt*205));y+=(tar-y)*(1-Math.exp(-dt*10));
  for(let o of targets){
   o.x-=speed*dt;
   if(Math.abs(o.x-x)<19&&Math.abs(o.y+5*sin(o.spin+time*3)-y)<20){
    o.x=-50;
    if(o.gem)score+=1;
    else if(flash<=0){shield--;flash=1;if(!shield){mode=2;rest=.5;best=Math.max(best,score)}}
   }
  }
  targets=targets.filter(o=>o.x>-20)
 }else y=132+sin(time*3)*6;
 px(0,0,480,270,sky);
 for(let l=0;l<3;l++){
  for(let i=0;i<9;i++)mountain(((i*87+800-(l+1)*time*9%783+l*78)%783)-80,Math.round(119+sin(i*1.76+l)*63-l*16),l);
  for(let i=0;i<7;i++)cloud(((i*118+826-time*(13+l*11)%826+l*65)%826)-91,85+(i*67)%92+l*48,1+l*.6,.55+.14*l);
 }
 for(let i=0;i<42;i++){let x=(i*93+560-time*(21+i%5*8)%560)%560-40,y=(i*17+time*17)%276;px(x,y+sin(time+i)*5,3,2,i%2?'#ffacdb':'#fff8f5')}
 targets.forEach(drawObj);hero();
 if(mode===1){
  px(10,9,82,24,'#11325fc7');text('Ngọc  '+score,51,26,'#fff288',14);
  for(let i=0;i<3;i++){let X=408+i*21;px(X,17,14,7,i<shield?'#fa4060':'#487793');px(X+3,23,8,4,i<shield?'#fa4060':'#487793');px(X+5,27,4,2,i<shield?'#fa4060':'#487793')}
 }else{
  px(159,56,283,156,'#102e50e8');px(159,56,283,2,'#ffe499');px(159,210,283,2,'#81fded');
  text(mode===2?'HẾT LINH LỰC':'KIẾM VÂN',300,98,'#fff4bf',27);
  text(mode===2?'Nhặt '+score+' ngọc   ·   Kỷ lục '+best:'Kéo lên xuống hoặc dùng phím ↑ ↓',300,126,'#f9fbff',13);
  text('Nhặt ngọc vàng, tránh quỷ lửa tím',300,145,'#cdfaff',13);
  px(230,163,140,31,'#35ddbd');text(mode===2?'CHƠI LẠI':'NGỰ KIẾM',300,184,'#fff',14)
 }
 requestAnimationFrame(loop)
}
function aim(e){let b=canvas.getBoundingClientRect();tar=(e.clientY-b.top)*270/b.height}
canvas.onpointerdown=e=>{e.preventDefault();canvas.setPointerCapture(e.pointerId);if(!mode||mode===2){if(rest<=0)start()}else aim(e)};
canvas.onpointermove=e=>{if(e.buttons)aim(e)};
window.onkeydown=e=>{if(e.key==='ArrowDown'||e.key==='s')move=1;else if(e.key==='ArrowUp'||e.key==='w')move=-1;if(mode!==1&&rest<=0)start()};
window.onkeyup=()=>move=0;
requestAnimationFrame(loop);
