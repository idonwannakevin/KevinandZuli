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
 if(tier>=5)return rushSamples(rate,tier)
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
// Two sweeps and one short air burst. All clips are rendered before gameplay.
function rushSamples(rate,tier){
 const wind=tier===7,duration=wind ? .216:60/(tier===5?128:110)-.025
 const data=new Float32Array(Math.round(rate*duration)),tau=Math.PI*2
 let seed=7621,low=0,high=0,phase=0,body=0
 const smooth=x=>{x=Math.max(0,Math.min(x,1));return x*x*(3-2*x)}
 for(let i=0;i<data.length;i++){
  const t=i/rate,f=t/duration
  seed=seed*16807%2147483647
  const n=seed/1073741824-1
  const sweep=wind?Math.exp(-t*14):f*f
  low+=(n-low)*(1-Math.exp(-tau*(wind?580+3400*sweep:1200+3100*sweep)/rate))
  high+=(n-high)*(1-Math.exp(-tau*(wind?165+450*sweep:650+1450*sweep)/rate))
  const air=low-high
  if(wind){
   // The kick and judgement click lead. The air peaks just behind them.
   phase+=tau*(135+540*Math.exp(-t*31))/rate
   body+=tau*(220+110*Math.exp(-t*17))/rate
   const edge=.34*smooth(t/.003)*Math.exp(-t*120)
   const gust=smooth(t/.036)*Math.exp(-Math.max(0,t-.039)*17)
   data[i]=Math.tanh(air*(edge+gust)*2.65)*.205*smooth((duration-t)/.043)
     +(.046*Math.sin(phase)+.027*Math.sin(body))*gust*Math.exp(-t*9)
  }else{
   phase+=tau*245*Math.pow(3.55,f*(.65+.35*f))/rate
   const v=smooth(f/.9)*smooth((1-f)/.12)
   data[i]=v*(.038*Math.sin(phase)+.013*Math.sin(phase*1.501)+.138*air)
  }
 }
 return data
}
function createSound(wxApi,music){
 // Common headroom for overlapping kicks, clicks and air. Keep their balance.
 let level=1
 if(music)try{music.volume=.62;level=music.volume||1}catch(e){}
 let ac,clips=[],fallback=[],enabled=true
 try{
  ac=wxApi?wxApi.createWebAudioContext():new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'})
  for(let i=0;i<8;i++){
   const rate=ac.sampleRate||44100,data=samples(rate,i),clip=ac.createBuffer(1,data.length,rate)
   for(let k=0;k<data.length;k++)data[k]*=level
   clip.getChannelData(0).set(data);clips.push(clip)
  }
 }catch(e){
  ac=null
  for(let i=0;i<8;i++){
   const a=wxApi?wxApi.createInnerAudioContext():new Audio()
   a.volume=level
   a.src='hit'+i+'.wav'+(wxApi?'':'?v=22');fallback.push(a)
  }
 }
 function unlock(){if(ac&&ac.state==='suspended'&&ac.resume)ac.resume()}
 let rush=null
 function stopRush(){
  if(!rush)return
  try{if(ac||wxApi)rush.stop();else rush.pause()}catch(e){}
  rush=null
 }
 function play(g,late=0){
  const i=['GOOD','GREAT','PERFECT','PERFECT+','RESONANCE','RISE128','RISE110','WIND'].indexOf(g)
  if(i<0||!enabled)return
  try{
   if(i>=5)stopRush()
   if(ac){
    const source=ac.createBufferSource()
    source.buffer=clips[i];source.connect(ac.destination);if(i>=5){
     rush=source
     source.start(0,Math.min(late, i===7?8:90)/1000)
    }else source.start(0)
   }else{
    const a=fallback[i]
    if(wxApi)a.stop();else a.currentTime=0
    if(i>=5)rush=a
    a.play()
   }
  }catch(e){/* Audio is optional and must never interrupt judgement. */}
 }
 return {play,unlock,stopRush,toggle(){enabled=!enabled;if(!enabled)stopRush();return enabled}}
}
if(typeof module!=='undefined')module.exports={createSound,samples}
