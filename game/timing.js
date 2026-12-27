// The same audio file, playback API and gesture timestamp are used in both modes.
function timing(canvas,read,now,bpm,storage,play,stop,origin=0){
 const key='cloudcat.sync.v1',beat=60000/bpm
 let offset=0,mode='',samples=[],finger=null,proposal=null,reason='',persist=true
 let last=0,stamp=0,value=0,anchor=0
 try{offset=Math.max(-240,Math.min(240,Number(storage.get(key))||0))}catch(e){}
 // Manual A/V sync is independent of gesture latency. Learn only between runs.
 const learnKey='cloudcat.gestures.v1'
 const clamp=v=>Math.max(-45,Math.min(45,Math.round(v)))
 const signed=v=>(v>0?'+':'')+v
 let enabled=true,bias=[0,0]
 try{
  const data=JSON.parse(storage.get(learnKey)||'null')
  if(data&&data.base===offset&&Array.isArray(data.bias)&&data.bias.length===2&&data.bias.every(Number.isFinite)){
   bias=data.bias.map(clamp);enabled=data.enabled!==false
  }
 }catch(e){}
 function storeLearning(){
  try{storage.set(learnKey,JSON.stringify({enabled,bias,base:offset}));return true}
  catch(e){persist=false;return false}
 }
 function profile(){return enabled?bias.slice():[0,0]}
 function learn(batches){
  if(!enabled)return '自动校准已关'
  let valid=false,changed=[]
  for(let k=0;k<2;k++){
   const batch=batches[k],min=k?8:12
   const clean=batch.filter(e=>Math.abs(e.error)<=95)
   if(clean.length<min||clean.length<batch.length*.7)continue
   const values=clean.map(e=>e.error),mid=median(values)
   if(median(values.map(e=>Math.abs(e-mid)))>22)continue
   if(k&&new Set(clean.map(e=>e.group)).size<2)continue
   const split=values.length>>1
   if(Math.abs(median(values.slice(0,split))-median(values.slice(split)))>30)continue
   valid=true
   if(Math.abs(mid)<7||values.filter(e=>e*mid>0).length<values.length*.7)continue
   const step=Math.max(-8,Math.min(8,Math.round(mid*.4)))
   const next=clamp(bias[k]+step)
   if(next!==bias[k]){
    changed.push((k?'连滑':'普通')+signed(next)+' ms')
    bias[k]=next
   }
  }
  if(changed.length){
   if(!storeLearning())return '学习结果未能保存'
   return '下局补偿  '+changed.join('  ')
  }
  return valid?'自动校准 · 保持当前补偿':'样本不足或不稳定 · 未调整'
 }
 function reset(){stamp=now();last=value=anchor=0;finger=null}
 function raw(){
  const n=now(),position=read()
  if(!Number.isFinite(position)||position<0)return value
  const elapsed=Math.max(0,n-stamp)
  if(position!==last){
   // Interpolate between audio reports. Follow large discontinuities immediately.
   const predicted=anchor+elapsed,drift=position-predicted
   anchor=!last||elapsed>120||Math.abs(drift)>32?position:
    predicted+drift*(1-Math.pow(.5,elapsed/36))
   stamp=n;last=position
  }
  // No wall-clock progression before audio starts or during prolonged stalls.
  value=Math.max(value,anchor+(last>0?Math.min(100,Math.max(0,n-stamp)):0))
  return value
 }
 // Only trust platform timestamps when the clock origin and units match.
 function sampleTime(age=0){
  return raw()-(Number.isFinite(age)&&age>=0&&age<=80?age:0)
 }
 function save(v){
  bias=[0,0]
  offset=Math.max(-240,Math.min(240,Math.round(v)))
  try{storage.set(key,String(offset));persist=true;storeLearning()}catch(e){persist=false}
 }
 function begin(){
  samples=[];proposal=null;mode='listen';reason='';reset();play()
 }
 function pointer(x,y){
  if(mode==='listen'){
   if(y>=525&&y<=593){cancel();return}
   finger=startSwipe(x,y,raw());return
  }
  if(mode==='ready'){
   if(y>=207&&y<=255&&x>=26&&x<=334){
    if(x<192)enabled=!enabled
    else bias=[0,0]
    storeLearning();return
   }
   if(y>=326&&y<389){save(offset+(x<120?-10:x>240?10:-offset));return}
   if(y>=402&&y<=469){begin();return}
   if(y>=480&&y<=570){mode='';return}
   return
  }
  if(mode==='result'){
   if(y>=395&&y<465){
    if(x<180){begin();return}
    if(proposal!==null)save(proposal)
    mode='ready'
   }else if(y>=470&&y<=550)mode='ready'
  }
 }
 function move(x,y,age){
  if(!finger||mode!=='listen')return
  const hit=trackSwipe(finger,x,y,sampleTime(age))
  if(!hit)return
  const at=hit.at-origin
  const i=Math.round(at/beat)
  if(i>=4&&i<16&&samples[i]===undefined)samples[i]=at-i*beat
 }
 function median(a){
  const sorted=a.slice().sort((x,y)=>x-y),i=Math.floor(a.length/2)
  return (sorted[i]+sorted[sorted.length-1-i])/2
 }
 function result(){
  stop();mode='result';finger=null
  const a=samples.filter(Number.isFinite)
  if(a.length<7){reason='有效滑动不足 7 次，请重试';return}
  const mid=median(a),clean=a.filter(v=>Math.abs(v-mid)<=85)
  if(clean.length<7||median(a.map(v=>Math.abs(v-mid)))>48){reason='滑动节奏不够稳定，请重试';return}
  if(Math.abs(median(clean))>240){reason='偏差过大，建议关闭蓝牙后重试';return}
  proposal=Math.round(median(clean));reason='采用 '+clean.length+' 次稳定滑动的中位数'
 }
 function cancel(){if(mode==='listen')stop();mode='';reset()}
 function draw(){
  const t=mode==='listen'?raw():0
  if(mode==='listen'&&t>=origin+16*beat)result()
  const c=canvas.getContext('2d')
  c.save();c.setTransform(canvas.width/360,0,0,canvas.height/640,0,0)
  c.fillStyle='#211c49';c.fillRect(0,0,360,640)
  function label(msg,y,size=15,col='#fff',x=180){
   c.fillStyle=col;c.textAlign='center';c.font='bold '+size+'px sans-serif';c.fillText(msg,x,y)
  }
  function btn(msg,x,y,w,fill='#56488f'){
   c.fillStyle=fill;c.fillRect(x,y,w,46);label(msg,y+29,15,'#fff',x+w/2)
  }
  const ms=v=>(v>0?'+':'')+v+' ms'
  label('✦  节奏校准  ✦',100,24,'#ffe29a')
  if(mode==='ready'){
   label('自动校准 · 局后学习，下局生效',144,16,'#7df6e1')
   label('普通滑动 '+ms(bias[0])+'   /   连滑转向 '+ms(bias[1]),178,15)
   btn(enabled?'自动校准 · 开':'自动校准 · 关',30,207,156,enabled?'#386578':'#56488f')
   btn('清空学习',198,207,132)
   label('手动音画补偿  '+ms(offset),291,17,'#ffe29a')
   label('调整手动补偿会清空学习值',315,12,'#d7cffa')
   btn('−10',38,332,79);btn('归零',129,332,102);btn('+10',243,332,79)
   btn('播放音乐 · 手动校准',38,410,284,'#94539c')
   btn('返回练习',38,491,284)
   if(!persist)label('存储不可用，本次会话有效',576,13)
  }else if(mode==='listen'){
   label(t<origin+beat*3.5?'先听 4 拍':'跟着鼓声，每拍滑一下',205,21)
   label('上下交替滑动，无需抬手',249,15,'#e1d8ff')
   label(samples.filter(Number.isFinite).length+' / 12',332,36,'#ffe49e')
   label('按声音滑，不用看屏幕',384)
   btn('取消',55,533,250)
  }else{
   label(proposal===null?'暂未调整':'建议补偿',206,18)
   label(proposal===null?'再试一次':ms(proposal),266,32,'#7df6e1')
   label(reason,311,14)
   btn('重新测量',36,403,137)
   btn(proposal===null?'返回':'应用',187,403,137,'#94539c')
   label('保留当前设置',508)
  }
  c.restore()
 }
 return {learn,profile,reset,time:age=>sampleTime(age)-offset,open(){mode='ready'},active:()=>!!mode,draw,pointer,move,release(){finger=null},cancel,offset:()=>offset}
}
function gestureTime(finger,t,d){
 return Number.isFinite(finger.t)?t-Math.min(55,Math.max(0,t-finger.t))*(1-4/d):t
}
// Use local segments so a reversal never has to cross the original press.
function startSwipe(x,y,t){
 return {x,y,t,last:t,dir:null,px:x,py:y,pending:false}
}
// Combine fast flicks with a short displacement history. A rounded turn
// can have a clear net direction despite alternating noisy sample axes.
function trackSwipe(f,x,y,t,linked=false){
 if(t<f.last)return
 const drift=f.drift||(f.drift=[])
 if(t-f.last>=100)drift.length=0
 if(!drift.length)drift.push({x:f.px,y:f.py,t:Math.max(t-16,f.last)})
 drift.push({x,y,t})
 while(drift.length>2&&(t-drift[0].t>180||drift.length>42))drift.shift()
 const trail=f.trail||(f.trail=[])
 if(t-f.last>=100)trail.length=0
 if(!trail.length)trail.push({x:f.px,y:f.py,t:Math.max(t-16,f.last)})
 trail.push({x,y,t})
 while(trail.length>2&&(t-trail[0].t>130||trail.length>32))trail.shift()
 const hit=segmentSwipe(f,x,y,t,linked)
 if(hit){drift.splice(0,drift.length-1);trail.splice(0,trail.length-1);return hit}
 const first=trail[0],dt=t-first.t
 // Compare short sample averages so a slow corner survives alternating
 // sensor noise. Neither the chart nor the next expected arrow is consulted.
 if(dt>=48&&trail.length>=4){
  const n=trail.length,k=Math.max(1,Math.floor(n/4)),m=Math.floor((n-k)/2)
  let dx=0,dy=0,mx=0,my=0
  for(let j=0;j<k;j++){
   const a=trail[j],b=trail[n-k+j],mid=trail[m+j]
   dx+=b.x-a.x;dy+=b.y-a.y;mx+=mid.x-a.x;my+=mid.y-a.y
  }
  const h=Math.abs(dx)>Math.abs(dy),a=h?dx:dy,b=h?dy:dx
  const dir=h?(a>0?'RIGHT':'LEFT'):(a>0?'DOWN':'UP')
  const progress=(h?mx:my)/a
  if(dir!==f.dir&&Math.abs(a)>=k*(dt>=85?1.52:2.25)&&Math.abs(a)>Math.abs(b)*1.44&&progress>.12&&progress<.88){
   f.x=x;f.y=y;f.t=t;f.dir=dir;f.pending=false
   drift.splice(0,drift.length-1);trail.splice(0,n-1)
   return {dir,at:first.t+dt*.44}
  }
 }
 // A very small sustained stroke can take a full 150 ms to cross
 // the noise floor. Date it from its motion, not the confirming frame.
 if(t-drift[0].t>=120&&drift.length>=5){
  const n=drift.length,k=Math.max(1,Math.floor(n/5))
  let a=0,b=0
  for(let i=0;i<k;i++){a+=drift[n-1-i].x-drift[i].x;b+=drift[n-1-i].y-drift[i].y}
  const h=Math.abs(a)>Math.abs(b),axis=h?'x':'y',delta=h?a:b
  const d=h?(delta>0?'RIGHT':'LEFT'):(delta>0?'DOWN':'UP')
  if(d!==f.dir&&Math.abs(delta)>k*1.07&&Math.abs(delta)>Math.abs(h?b:a)*1.65){
   let ok=true
   for(let j=1;j<=3;j++){
    let q=0
    for(let i=0;i<k;i++)q+=drift[i+Math.round(j*(n-k)/4)][axis]-drift[i][axis]
    if(Math.abs(q/delta-j/4)>.23){ok=false;break}
   }
   if(ok){
    const at=drift[0].t+(t-drift[0].t)*.36
    f.x=x;f.y=y;f.t=t;f.dir=d;f.pending=false
    drift.splice(0,n-1);trail.splice(0,trail.length-1)
    return {dir:d,at}
   }
  }
 }
 if(dt<34||trail.length<4)return
 const dx=x-first.x,dy=y-first.y,ax=Math.abs(dx),ay=Math.abs(dy)
 const d=Math.max(ax,ay)
 if(d<2.8||d<1.24*Math.min(ax,ay))return
 const dir=ax>ay?(dx>0?'RIGHT':'LEFT'):(dy>0?'DOWN':'UP')
 if(dir===f.dir)return
 const mid=trail[trail.length>>1],progress=ax>ay?(mid.x-first.x)/dx:(mid.y-first.y)/dy
 if(progress<.13||progress>.93)return
 f.x=x;f.y=y;f.t=t;f.dir=dir;f.pending=false
 drift.splice(0,drift.length-1);trail.splice(0,trail.length-1)
 return {dir,at:first.t+dt*.5}
}
function segmentSwipe(f,x,y,t,linked=false){
 const gap=t-f.last
 // A slow, consistent turn can be confirmed by multiple samples.
 // One isolated twitch still requires the full distance.
 const sx=x-f.px,sy=y-f.py
 const axis=Math.abs(sx)>Math.abs(sy)?(sx>0?'RIGHT':'LEFT'):(sy>0?'DOWN':'UP')
 if(gap>=100||axis!==f.axis||Math.max(Math.abs(sx),Math.abs(sy))<.12){
  f.axis=axis;f.samples=0;f.onset=t
 }
 f.samples++
 if(gap>=100){
  f.x=f.px;f.y=f.py;f.dir=null;f.pending=false
  f.t=t-16
 }
 // Slow motion still counts as continuous contact between beats.
 f.px=x;f.py=y;f.last=t
 // Keep the perpendicular displacement through a curved corner.
 // Follow the leading edge only on the active axis.
 const horizontal=f.dir==='RIGHT'||f.dir==='LEFT'
 const dx=x-f.x,dy=y-f.y
 const along=f.dir==='RIGHT'?dx:f.dir==='LEFT'?-dx:f.dir==='UP'?-dy:f.dir==='DOWN'?dy:0
 const cross=Math.abs(horizontal?dy:dx)
 if(along>0&&along>=cross){
  if(horizontal)f.x=x
  else f.y=y
  if(cross<2){f.t=t;f.pending=false}
  return
 }
 const ax=Math.abs(dx),ay=Math.abs(dy),d=Math.max(ax,ay)
 if(d<1.45){f.pending=false;f.t=t;return}
 f.pending=true
 const sustained=f.samples>=4&&t-f.onset>=40&&d>=(f.samples>=10?2.12:f.samples>=6?2.65:3.1)&&d>2*Math.min(ax,ay)
 // During a held trace, accept a clean two-sample corner earlier.
 // Infer the turn exclusively from motion, never from the chart direction.
 const corner=linked&&f.dir&&f.samples>=2&&cross>=5&&cross>=Math.abs(along)*1.25
 const flick=d>=5.2&&d>1.45*Math.min(ax,ay)
 const short=f.samples>=2&&d>=3.9&&d>1.55*Math.min(ax,ay)
 if(d<8&&!sustained&&!corner&&!flick&&!short)return
 if(d<1.16*Math.min(ax,ay)){
  // Roll the local origin forward instead of dropping a diagonal segment.
  f.x=x-dx*6/d;f.y=y-dy*6/d;f.t=t;return
 }
 const dir=ax>ay?(dx>0?'RIGHT':'LEFT'):(dy>0?'DOWN':'UP')
 if(d<8&&dir!==f.axis)return
 // Confirm direction using the full distance, then timestamp the first
 // coherent sample. A single fast flick cannot precede its own first sample.
 const at=dir===f.axis?Math.max(f.onset,t-90):gestureTime(f,t,d)
 f.x=x;f.y=y;f.t=t;f.pending=false
 if(dir===f.dir)return
 f.dir=dir
 return {dir,at}
}
if(typeof module!=='undefined')module.exports={timing,gestureTime,startSwipe,trackSwipe}
