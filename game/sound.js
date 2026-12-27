function flourish(rate){
 const data=new Float32Array(Math.ceil(.68*rate))
 const tones=[523.25,783.99,1046.5,1567.98]
 for(let j=0;j<tones.length;j++){
  const start=Math.round((.045+j*.072)*rate)
  for(let i=start;i<data.length;i++){
   const t=(i-start)/rate,w=2*Math.PI*tones[j]*t
   const env=Math.min(t*230,1,(data.length-i)/(.055*rate))*Math.exp(-t*9)
   data[i]+=env*(.122*Math.sin(w)+.031*Math.sin(2.004*w)+.012*Math.sin(3*w))
  }
 }
 return data
}
// Pre-render once. No decoding or file access on the hit path.
function samples(rate,tier){
 if(tier===4)return flourish(rate)
 const plus=tier===3,perfect=tier>=2
 const buffer=new Float32Array(Math.ceil(rate*(plus?.132:perfect?.095:.085)))
 const tau=2*Math.PI
 let seed=17
 for(let i=0;i<buffer.length;i++){
  const t=i/rate
  seed=seed*16807%2147483647
  const attack=(seed/1073741824-1)*.25*Math.exp(-t*550)
  const tap=.41*Math.sin(tau*(124*t+.89*(1-Math.exp(-t*170))))*Math.exp(-t*74)
  // A dry wooden click with a brief glass overtone.
  const snap=.32*Math.sin(tau*(1730*t+.66*(1-Math.exp(-440*t))))*Math.exp(-t*225)
  const chime=(.29*Math.sin(tau*1046.5*t)+.13*Math.sin(tau*2093*t)+.07*Math.sin(tau*3190*t))*Math.exp(-t*48)
  const s=Math.max(0,t-.009)
  const sparkle=.165*Math.sin(tau*1568*s)*Math.exp(-s*38)
  const hit=perfect?1.12*attack+.57*tap+snap+chime+(plus?sparkle:0):attack+tap
  buffer[i]=hit*Math.min(1,t*(perfect?5000:2300),(buffer.length-i)/180)*(perfect?.78:tier===1?.45:.27)
 }
 return buffer
}
function createSound(wxApi){
 let ac,clips=[],fallback=[],enabled=true
 try{
  ac=wxApi?wxApi.createWebAudioContext():new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'})
  for(let i=0;i<5;i++){
   const rate=ac.sampleRate||44100,data=samples(rate,i),clip=ac.createBuffer(1,data.length,rate)
   clip.getChannelData(0).set(data);clips.push(clip)
  }
 }catch(e){
  ac=null
  for(let i=0;i<5;i++){
   const a=wxApi?wxApi.createInnerAudioContext():new Audio()
   a.src='hit'+i+'.wav'+(wxApi?'':'?v=16');fallback.push(a)
  }
 }
 function unlock(){if(ac&&ac.state==='suspended'&&ac.resume)ac.resume()}
 function play(g){
  const i=['GOOD','GREAT','PERFECT','PERFECT+','RESONANCE'].indexOf(g)
  if(i<0||!enabled)return
  try{
   if(ac){
    const source=ac.createBufferSource()
    source.buffer=clips[i];source.connect(ac.destination);source.start(0)
   }else{
    const a=fallback[i]
    if(wxApi)a.stop();else a.currentTime=0
    a.play()
   }
  }catch(e){/* Audio is optional and must never interrupt judgement. */}
 }
 return {play,unlock,toggle(){enabled=!enabled;return enabled}}
}
if(typeof module!=='undefined')module.exports={createSound,samples}
