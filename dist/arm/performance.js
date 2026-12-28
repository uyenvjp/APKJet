// SPDX-License-Identifier: GPL-3.0-only
export const qualityModes=Object.freeze({
  smooth:{portrait:[288,512],name:'Ưu tiên mượt'},
  normal:{portrait:[360,640],name:'Cân bằng'}
});
export function guestSize(quality,landscape=false){
  const [w,h]=(qualityModes[quality]||qualityModes.normal).portrait;
  return landscape?{w:h,h:w}:{w,h};
}
// Only report newly drawn guest surfaces; idle UI is not a gameplay FPS test.
export function createFrameMeter(now=performance.now()){
  let since=now,count=0,last=null,intervals=[];
  return {
    frame(t=performance.now()){
      if(last!==null)intervals.push(t-last);
      last=t;count++;
    },
    snapshot(t=performance.now()){
      const elapsed=t-since;
      if(elapsed<1000)return null;
      const ordered=intervals.slice().sort((a,b)=>a-b);
      const result={fps:Math.round(count*1000/elapsed),frames:count,
        p95:ordered.length?Math.round(ordered[Math.max(0,Math.ceil(ordered.length*.95)-1)]):null};
      since=t;count=0;intervals=[];
      return result;
    }
  };
}
// Only collapse adjacent motion events, not down/up/cancel. Never leave a
// stale move behind a new pointer gesture.
export function createMotionQueue(send,schedule=requestAnimationFrame,cancel=cancelAnimationFrame){
  let pending=null,tick=null;
  function flush(){
    if(tick!==null){cancel(tick);tick=null}
    if(pending!==null){send(pending);pending=null}
  }
  return {
    move(command){pending=command;if(tick===null)tick=schedule(()=>{tick=null;flush()})},
    action(command){flush();send(command)},
    close(){if(tick!==null)cancel(tick);tick=null;pending=null}
  };
}
