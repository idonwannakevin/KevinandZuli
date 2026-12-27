const make=require('./cat.js'),scene=require('./scene.js'),songs=[require('./neon.js'),require('./chart.js'),require('./hard.js')]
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
function select(i){
 slot=i
 const chart=songs[slot]
 audio.src=chart.audio
 s=scene(canvas,img,chart,make(img,chart.bpm,nightSkin),bg,sound,notes,{get:k=>wx.getStorageSync(k),set:(k,v)=>wx.setStorageSync(k,v)},night,city)
sync=require('./timing.js').timing(canvas,()=>audio.currentTime*1000,()=>Date.now(),chart.bpm,{get:k=>wx.getStorageSync(k),set:(k,v)=>wx.setStorageSync(k,v)},()=>{audio.seek(0);audio.play()},()=>audio.stop())
}
let live=false,ready=false
const practiceStart=Date.now()
select(2)
function ageOf(e){
 const stamp=e&&e.timeStamp
 return stamp>1e12?Date.now()-stamp:0
}
function time(e){return live?sync.time(ageOf(e)):Date.now()-practiceStart}
function point(e){let p=e.touches[0];return [360*p.clientX/info.windowWidth,640*p.clientY/info.windowHeight]}
wx.onTouchStart(e=>{if(!ready||e.touches.length!==1)return
 sound.unlock()
 let [x,y]=point(e)
 if(sync.active()){sync.pointer(x,y);return}
 if(!live&&s.menu(x,y,time()))return
 if(!live&&s.canStart(time())&&y>=175&&y<=225&&x>=16&&x<=344){
  if(x<=218)select(slot===1?2:1)
  else if(x>=224&&slot!==1)select(slot===2?0:2)
  return
 }
 if(!live&&s.canStart(time())&&y>=235&&y<=346&&x>=17&&x<=343){notes.next();return}
 if(!live&&s.idle(time())&&y>130&&y<171&&x>109&&x<251){enabled=sound.toggle();return}
 if(!live&&s.idle(time())&&y>79&&y<121&&x>=129&&x<=231){sync.open();return}
 if(!live&&y>=80&&y<125&&s.canStart(time())){s.reset(x<180,sync);sync.reset();audio.seek(0);audio.play();live=true;return}
 s.down(x,y,time(e))
})
function releaseFinger(){if(ready){s.release();sync.release()}}
wx.onTouchEnd(releaseFinger)
wx.onTouchCancel(releaseFinger)
wx.onTouchMove(e=>{if(e.touches.length!==1)return;if(sync.active())return sync.move(...point(e),ageOf(e));if(ready)s.move(...point(e),time(e),live)})
function finish(){sync.cancel();live=false;s.reset(false)}
audio.onEnded(()=>{if(live){live=false;s.finish()}});audio.onError(finish);wx.onHide(()=>{audio.stop();finish()})
img.onload=()=>{ready=true;function frame(){
 if(sync.active()){sync.draw();requestAnimationFrame(frame);return}
 let t=time();if(live)s.update(t);s.draw(t,live)
 if(!live&&s.idle(t)){const c=canvas.getContext('2d');c.fillStyle='#254054';c.fillRect(124,133,112,28);c.fillStyle='white';c.font='bold 14px sans-serif';c.textAlign='center';c.fillText(enabled?'音效 · 开':'音效 · 关',180,152)}
 requestAnimationFrame(frame)
}frame()}
img.src='cat.png'
