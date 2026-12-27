const make=require('./cat.js'),scene=require('./scene.js'),songs=[require('./neon.js'),require('./chart.js'),require('./hard.js'),require('./insomnia.js').insomniaChart()]
const recording=require('./recording.js')
if(recording)songs.push(recording)
const canvas=wx.createCanvas(),img=wx.createImage(),audio=wx.createInnerAudioContext()
const info=wx.getWindowInfo?wx.getWindowInfo():wx.getSystemInfoSync()
canvas.width=720;canvas.height=1280
let s,sync,slot=0
const nightSkin=wx.createImage();nightSkin.src="cat-night.png"
const city=wx.createImage();city.src="city.jpg"
const bg=wx.createImage();bg.src='day.jpg'
const night=wx.createImage();night.src='night.jpg'
const sound=require('./sound.js').createSound(wx,audio)
let enabled=true
const notes=require('./themes.js')(()=>wx.createImage(),songs[0])
let fullReady=false,loadingFull=false
function select(i,choice=null){
 if(i===4&&!fullReady&&typeof wx.loadSubpackage==='function'){
  if(loadingFull)return
  loadingFull=true
  if(wx.showLoading)wx.showLoading({title:'加载 Insomnia',mask:true})
  const done=()=>{loadingFull=false;if(wx.hideLoading)wx.hideLoading()}
  wx.loadSubpackage({name:'full',
   success(){done();fullReady=true;select(4,choice)},
   fail(){done();if(wx.showToast)wx.showToast({title:'整曲加载失败，点切歌重试',icon:'none'})}
  })
  return
 }
 slot=i
 const chart=choice?{...(i===4&&!choice.hard?require('./hub.js').normalMix(songs[i]):i===1&&choice.hard?require('./hub.js').sunnyMix(songs[i]):songs[i]),hub:true}:songs[slot]
 audio.src=chart.audio
 s=scene(canvas,img,chart,make(img,chart.bpm,nightSkin),bg,sound,notes,{get:k=>wx.getStorageSync(k),set:(k,v)=>wx.setStorageSync(k,v)},night,city)
sync=require('./timing.js').timing(canvas,()=>audio.currentTime*1000,()=>Date.now(),chart.bpm,{get:k=>wx.getStorageSync(k),set:(k,v)=>wx.setStorageSync(k,v)},()=>{audio.seek(0);audio.play()},()=>audio.stop(),chart.origin)
}
let live=false,ready=false
const practiceStart=Date.now()
select(3)
if(recording)select(4)
function ageOf(e){
 const stamp=e&&e.timeStamp
 return stamp>1e12?Date.now()-stamp:0
}
function time(e){return live?sync.time(ageOf(e)):Date.now()-practiceStart}
let activeId=null
function point(e,p=e.touches[0]){return [360*p.clientX/info.windowWidth,640*p.clientY/info.windowHeight]}
wx.onTouchStart(e=>{if(!ready||loadingFull||e.touches.length!==1)return
 activeId=e.touches[0].identifier
 sound.unlock()
 let [x,y]=point(e)
 if(sync.active()){sync.pointer(x,y);return}
 if(live){
  const action=s.battleTap(x,y)
  if(action==='quit'){audio.stop();finish()}
  else if(action&&s.battleState().mode==='play')s.down(x,y,time(e))
  if(action)return
 }
 if(!live){
  let action=s.homeAction(x,y,time(e))
  if(action&&typeof action==='object'){
   const cfg=action
   select(cfg.song===0?4:cfg.song===2?1:cfg.hard?2:0,cfg)
   s.setMulti(cfg.multi);action=cfg.action
  }
  if(action==='handled')return
  if(['start','auto','rescue','tour','short'].includes(action)){
   s.reset(action==='auto'||action==='tour',sync,action==='short'?'short':action==='rescue'||action==='tour');sync.reset();audio.seek(0);audio.play();live=true
   if(action==='start'||action==='rescue'||action==='short')s.down(x,y,time(e))
   return
  }
  if(!action&&slot!==4&&recording&&y>=597&&s.idle(time())){select(4);return}
  if(action==='boss'){x=170;y=458}
  else if(s.menu(x,y,time()))return
 }
 if(!live&&s.canStart(time())&&x>=108&&x<=233&&y>=437&&y<=482){
  audio.stop();sync.reset()
  s.challenge(sync,{pause:()=>audio.pause(),resume:first=>{sync.reset();if(first)audio.seek(0);audio.play()}})
  live=true;return
 }
 if(!live&&s.canStart(time())&&y>=437&&y<=482&&x>=234&&x<=352){
  s.treasure();sync.reset();audio.seek(0);audio.play();live=true;return
 }
 if(!live&&s.canStart(time())&&y>=175&&y<=225&&x>=16&&x<=344){
  if(x<=218)select(slot===1?2:slot===3&&recording?4:slot>=3?1:3)
  else if(x>=224&&slot!==1&&slot<3)select(slot===2?0:2)
  return
 }
 if(!live&&s.canStart(time())&&y>=235&&y<=346&&x>=17&&x<=343){notes.next();return}
 if(!live&&s.idle(time())&&y>130&&y<171&&x>109&&x<251){enabled=sound.toggle();return}
 if(!live&&s.idle(time())&&y>79&&y<121&&x>=129&&x<=231){sync.open();return}
 if(!live&&y>=80&&y<125&&s.canStart(time())){s.reset(x<180,sync);sync.reset();audio.seek(0);audio.play();live=true;return}
 s.down(x,y,time(e))
})
function releaseFinger(e,cancel=false){
 if(e&&e.touches&&Array.from(e.touches).some(p=>p.identifier===activeId))return
 if(!cancel&&ready&&live&&e&&e.changedTouches){
  const end=Array.from(e.changedTouches).find(p=>p.identifier===activeId)
  if(end)s.move(...point(e,end),time(e),true)
 }
 activeId=null
 if(ready){s.release();sync.release()}}
wx.onTouchEnd(releaseFinger)
wx.onTouchCancel(e=>releaseFinger(e,true))
wx.onTouchMove(e=>{
 const p=Array.from(e.touches).find(p=>p.identifier===activeId)
 if(!p)return
 if(sync.active())return sync.move(...point(e,p),ageOf(e))
 if(ready&&!loadingFull)s.move(...point(e,p),time(e),live)
})
function finish(){sync.cancel();live=false;s.reset(false)}
audio.onEnded(()=>{if(live){live=false;s.finish()}});audio.onError(finish);wx.onHide(()=>{audio.stop();finish()})
img.onload=()=>{ready=true;function frame(){
 if(sync.active()){sync.draw();requestAnimationFrame(frame);return}
 let t=time();if(live){s.update(t);if(s.shortEnd(t)||s.defeated()||s.huntOver(t)){live=false;audio.stop();s.finish()}}s.draw(t,live)
 if(!live&&!s.inLobby()&&s.idle(t)){const c=canvas.getContext('2d');c.fillStyle='#254054';c.fillRect(124,133,112,28);c.fillStyle='white';c.font='bold 14px sans-serif';c.textAlign='center';c.fillText(enabled?'音效 · 开':'音效 · 关',180,152);if(slot!==4&&recording){c.fillStyle='#172342';c.fillRect(105,600,150,36);c.fillStyle='white';c.fillText('‹  返回首页',180,623)}}
 requestAnimationFrame(frame)
}frame()}
img.src='cat.png'
