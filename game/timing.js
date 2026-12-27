// The same audio file, playback API and gesture timestamp are used in both modes.
function timing(canvas,read,now,bpm,storage,play,stop){
 const key='cloudcat.sync.v1',beat=60000/bpm
 let offset=0,mode='',samples=[],finger=null,proposal=null,reason='',persist=true
 let last=0,stamp=0,value=0
 try{offset=Math.max(-240,Math.min(240,Number(storage.get(key))||0))}catch(e){}
 function reset(){stamp=now();last=value=0;finger=null}
 function raw(){
  const n=now(),position=read()
  if(position!==last){
   stamp=n;last=position
  }
  // Interpolate coarse media timestamps, freeze if playback stalls.
  value=Math.max(value,position+(position>0?Math.min(100,n-stamp):0))
  return value
 }
 function save(v){
  offset=Math.max(-240,Math.min(240,Math.round(v)))
  try{storage.set(key,String(offset));persist=true}catch(e){persist=false}
 }
 function begin(){
  samples=[];proposal=null;mode='listen';reason='';reset();play()
 }
 function pointer(x,y){
  if(mode==='listen'){
   if(y>=525&&y<=593){cancel();return}
   finger={x,y,t:raw()};return
  }
  if(mode==='ready'){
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
 function move(x,y){
  if(!finger||mode!=='listen')return
  const dist=Math.max(Math.abs(x-finger.x),Math.abs(y-finger.y))
  if(dist<12)return
  const t=raw(),at=gestureTime(finger,t,dist)
  finger=null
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
  if(mode==='listen'&&t>=16*beat)result()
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
   label('先听 4 拍，再跟着鼓声每拍滑一下',160)
   label('上下交替，连续 12 拍，每次滑完抬手',189,14,'#d7cffa')
   label('当前补偿',235,14)
   label(ms(offset),278,32,'#7df6e1')
   label('正值让压线和判定一起延后',307,13)
   btn('−10',38,332,79);btn('归零',129,332,102);btn('+10',243,332,79)
   btn('播放音乐并校准',38,410,284,'#94539c')
   btn('返回练习',38,491,284)
   if(!persist)label('存储不可用，本次会话有效',576,13)
  }else if(mode==='listen'){
   label(t<beat*3.5?'先听 4 拍':'跟着鼓声，每拍滑一下',205,21)
   label('上下交替滑动，滑完抬手',249,15,'#e1d8ff')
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
 return {reset,time:()=>raw()-offset,open(){mode='ready'},active:()=>!!mode,draw,pointer,move,cancel,offset:()=>offset}
}
function gestureTime(finger,t,d){
 return Number.isFinite(finger.t)?t-Math.min(55,Math.max(0,t-finger.t))*(1-4/d):t
}
if(typeof module!=='undefined')module.exports={timing,gestureTime}
