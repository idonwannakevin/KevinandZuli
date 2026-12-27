const make=require('./cat.js'),scene=require('./scene.js'),songs=[require('./neon.js'),require('./chart.js')]
const canvas=wx.createCanvas(),img=wx.createImage(),audio=wx.createInnerAudioContext()
const info=wx.getWindowInfo?wx.getWindowInfo():wx.getSystemInfoSync()
canvas.width=720;canvas.height=1280
let s,sync,slot=0
const bg=wx.createImage();bg.src='day.jpg'
const night=wx.createImage();night.src='night.jpg'
const sound=require('./sound.js').createSound(wx)
let enabled=true
const notes=require('./themes.js')(()=>wx.createImage(),songs[0])
function select(i){
 slot=i
 const chart=songs[slot]
 audio.src=chart.audio
 s=scene(canvas,img,chart,make(img,chart.bpm),bg,sound,notes,{get:k=>wx.getStorageSync(k),set:(k,v)=>wx.setStorageSync(k,v)},night)
sync=require('./timing.js').timing(canvas,()=>audio.currentTime*1000,()=>Date.now(),chart.bpm,{get:k=>wx.getStorageSync(k),set:(k,v)=>wx.setStorageSync(k,v)},()=>{audio.seek(0);audio.play()},()=>audio.stop())
}
let live=false,ready=false
const practiceStart=Date.now()
select(0)
function time(){return live?sync.time():Date.now()-practiceStart}
function point(e){let p=e.touches[0];return [360*p.clientX/info.windowWidth,640*p.clientY/info.windowHeight]}
wx.onTouchStart(e=>{if(!ready)return
 sound.unlock()
 let [x,y]=point(e)
 if(sync.active()){sync.pointer(x,y);return}
 if(!live&&s.menu(x,y,time()))return
 if(!live&&s.canStart(time())&&y>=175&&y<=225&&x>40&&x<320){select(1-slot);return}
 if(!live&&s.canStart(time())&&y>=235&&y<=346&&x>=17&&x<=343){notes.next();return}
 if(!live&&s.idle(time())&&y>130&&y<171&&x>109&&x<251){enabled=sound.toggle();return}
 if(!live&&s.idle(time())&&y>79&&y<121&&x>=129&&x<=231){sync.open();return}
 if(!live&&y>=80&&y<125&&s.canStart(time())){s.reset(x<180);sync.reset();audio.seek(0);audio.play();live=true;return}
 s.down(x,y,time())
})
wx.onTouchMove(e=>{if(sync.active())return sync.move(...point(e));if(ready)s.move(...point(e),time(),live)})
function finish(){sync.cancel();live=false;s.reset(false)}
audio.onEnded(()=>{if(live){live=false;s.finish()}});audio.onError(finish);wx.onHide(()=>{audio.stop();finish()})
img.onload=()=>{ready=true;function frame(){
 if(sync.active()){sync.draw();requestAnimationFrame(frame);return}
 let t=time();if(live)s.update(t);s.draw(t,live)
 if(!live&&s.idle(t)){const c=canvas.getContext('2d');c.fillStyle='#514080';c.fillRect(124,133,112,28);c.fillStyle='white';c.font='bold 14px sans-serif';c.textAlign='center';c.fillText(enabled?'打击音 · 开':'打击音 · 关',180,152)}
 requestAnimationFrame(frame)
}frame()}
img.src='cat.png'
