const make=require('./cat.js'),scene=require('./scene.js'),chart=require('./chart.js')
const canvas=wx.createCanvas(),img=wx.createImage(),audio=wx.createInnerAudioContext()
const info=wx.getWindowInfo?wx.getWindowInfo():wx.getSystemInfoSync()
canvas.width=720;canvas.height=1280
audio.src='happy.mp3'
const s=scene(canvas,img,chart,make(img))
let live=false,ready=false
function time(){return live?audio.currentTime*1000:Date.now()%10000000}
function point(e){let p=e.touches[0];return [360*p.clientX/info.windowWidth,640*p.clientY/info.windowHeight]}
wx.onTouchStart(e=>{if(!ready)return
 let [x,y]=point(e)
 if(!live&&y<180){s.reset(x<180);audio.seek(0);audio.play();live=true;return}
 s.down(x,y)
})
wx.onTouchMove(e=>{if(ready)s.move(...point(e),time(),live)})
function finish(){live=false;s.reset(false)}
audio.onEnded(finish);audio.onError(finish);wx.onHide(()=>{audio.stop();finish()})
img.onload=()=>{ready=true;function frame(){
 let t=time();if(live)s.update(t);s.draw(t,live)
 if(!live){const c=canvas.getContext('2d');c.fillStyle='#393362';c.font='bold 14px sans-serif';c.fillText('自动演示',90,100);c.fillText('手动试拍',270,100)}
 requestAnimationFrame(frame)
}frame()}
img.src='cat.png'
