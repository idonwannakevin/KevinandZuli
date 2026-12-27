// The official widget owns playback. Never advance on a play request alone.
function officialPlayer(frame,status,finish,fail){
 let widget,ready=false,wanted=false,position=0,stamp=0,started=0,epoch=0,reset=true,pending=false
 let hasPlayed=false
 const now=()=>performance.now()
 function launch(){
  if(!ready||!wanted)return
  widget.setVolume(62)
  if(reset){if(position===0&&hasPlayed)widget.seekTo(0);reset=false}
  widget.play()
 }
 function abort(message){
  status.textContent=message
  if(wanted){api.pause();fail(message)}
 }
 function attach(){
  widget=SC.Widget(frame)
  const ev=SC.Widget.Events
  widget.bind(ev.READY,()=>widget.getDuration(ms=>{
   if(Math.abs(ms-207334)>1200)return abort('当前地区未提供整曲，可选 30 秒试听或导入原曲')
   ready=true;status.textContent='Craig David · Insomnia　3:27 · SoundCloud'
   launch()
  }))
  widget.bind(ev.ERROR,()=>abort('SoundCloud 未能播放，可选试听或导入原曲'))
  widget.bind(ev.FINISH,()=>{if(wanted&&position>204000){api.pause();finish()}})
  widget.bind(ev.PLAY,()=>{if(!wanted)widget.pause()})
 }
 function load(){
  if(frame.hasAttribute('src'))return
  frame.src='https://w.soundcloud.com/player/?url=https%3A%2F%2Fapi.soundcloud.com%2Ftracks%2F257058676&show_comments=false&show_reposts=false&show_teaser=false&color=%23119eac'
  const script=document.createElement('script')
  script.src='https://w.soundcloud.com/player/api.js'
  script.onload=attach
  script.onerror=()=>abort('无法连接 SoundCloud，可选试听或导入原曲')
  document.head.appendChild(script)
 }
 const api={
  load,
  get currentTime(){return position/1000},
  set currentTime(t){epoch++;position=t*1000;reset=true;pending=false},
  pause(){epoch++;wanted=false;pending=false;if(ready)widget.pause()},
  play(){
   load();wanted=true;started=stamp=now();launch()
   status.textContent='等待 SoundCloud 起播…'
   return Promise.resolve()
  }
 }
 setInterval(()=>{
  if(!wanted)return
  if(now()-stamp>8500)return abort('原曲未起播，试试浏览器打开或点「30 秒试听」')
  if(!position&&now()-started>2200)status.textContent='若未起播，请点下方 SoundCloud 播放键'
  if(!ready||pending)return
  pending=true
  const id=epoch
  widget.getPosition(t=>{
   if(id!==epoch)return
   pending=false
   if(!Number.isFinite(t)||!wanted)return
   if(t<position-450)return abort('检测到回放，请重新开始')
   if(t<=position)return
   if(t-position>now()-stamp+900){
    if(!position&&now()-started<1200)return
    return abort('检测到跳播，请重新开始')
   }
   if(stamp===started)status.textContent='Craig David · Insomnia　3:27 · SoundCloud'
   position=t;stamp=now();hasPlayed=true
  })
 },55)
 return api
}
