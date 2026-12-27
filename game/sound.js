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
// Short mono layers leave the original judgement transient intact.
function combatSamples(rate,id){
 const length=[.175,.128,.184,.174,.144][id-8]
 const delay=[0,.016,.026,0,0][id-8]
 const data=new Float32Array(Math.ceil(rate*length)),tau=2*Math.PI
 const sin=Math.sin,exp=Math.exp
 let seed=873+id,lo=0,hi=0
 const lp=1-exp(-tau*550/rate),hp=1-exp(-tau*4100/rate)
 for(let i=0;i<data.length;i++){
  const t=i/rate-delay
  if(t<0)continue
  seed=seed*16807%2147483647
  const n=seed/1073741824-1
  lo+=lp*(n-lo);hi+=hp*(n-hi)
  const air=hi-lo
  let v=0
  if(id===8){
   // Wing blade: falling pitch and a band-limited breath.
   const env=Math.min(1,t/.022)*exp(-t*18)
   v=env*(.16*air+.06*sin(tau*(315*t+41*(1-exp(-27*t)))))
  }else if(id===9){
   v=.10*air*exp(-155*t)+(.105*sin(tau*738*t)+.06*sin(tau*2227*t)+.038*sin(tau*3502*t))*exp(-35*t)
  }else if(id===10){
   const f=tau*(245*t+2200*t*t)
   v=(.07*sin(f)+.029*sin(2*f)+.072*air)*Math.min(1,t/.012)*exp(-t*14)
  }else if(id===11){
   // Contact crack, pitch-diving body and a short second knock for small speakers.
   const phase=tau*(82*t+2.6*(1-exp(-72*t)))
   const u=Math.max(0,t-.021)
   v=(.255*sin(phase)+.118*sin(2.07*phase))*exp(-30*t)
    +(.27*air+.113*sin(tau*690*t))*exp(-131*t)
    +.102*sin(tau*(217*u+.49*(1-exp(-132*u))))*exp(-46*u)
  }else{
   v=(.12*air+.088*sin(tau*(240*t+5*(1-exp(-48*t)))))*exp(-26*t)
  }
  data[i]=v*Math.min(1,t*4100,(data.length-i)/(.012*rate))
 }
 return data
}
// Pre-render once. No decoding or file access on the hit path.
function victorySound(rate,arrival){
 const data=new Float32Array(Math.round(rate*(arrival ? .5:.68)))
 const tones=arrival?[1174.66,1760,2349.32]:[587.33,880,1174.66,1479.98,1760]
 const attack=arrival?null:combatSamples(rate,11)
 for(let i=0;i<data.length;i++){
  const t=i/rate
  let value=!arrival&&i<attack.length ? .95*attack[i]:0
  for(let j=0;j<tones.length;j++){
   const u=t-(arrival ? .012:.028)-j*(arrival ? .052:.069)
   if(u<0)continue
   const a=2*Math.PI*tones[j]*u
   value+=(Math.sin(a)+.21*Math.sin(2.011*a))*Math.min(1,u*450)*Math.exp(-u*(arrival?15:11))*(arrival ? .084:.11)
  }
  data[i]=value*Math.min(1,(data.length-i)/(.035*rate))
 }
 return data
}
// Two short transformations, rendered once. Both end before the shortest count-in.
function shiftSamples(rate,rage){
 const duration=rage ? .72:.61,data=new Float32Array(Math.round(rate*duration))
 const tau=2*Math.PI,sin=Math.sin,exp=Math.exp
 const smooth=u=>{u=Math.min(1,Math.max(0,u));return u*u*(3-2*u)}
 let seed=381,phase=0,carrier=0,low=0,high=0,drift=0,peak=.001
 const k=f=>1-exp(-tau*f/rate),l=k(280),h=k(3900),d=k(39)
 for(let i=0;i<data.length;i++){
  const t=i/rate
  seed=seed*16807%2147483647
  const n=seed/1073741824-1
  low+=l*(n-low);high+=h*(n-high);drift+=d*(n-drift)
  const air=high-low
  let v=0
  if(!rage){
   // Rising servo, two latches with different metal resonances.
   const glide=smooth(t/.09)*(1-smooth((t-.31)/.13))
   v=glide*(.06*sin(tau*(310*t+540*t*t)+.85*sin(tau*73*t))+.095*air)
   for(let j=0;j<2;j++){
    const u=t-(j ? .415:.17)
    if(u<0)continue
    const a=tau*u*(j?659.25:493.88)
    v+=Math.min(1,u*1900)*((.24*sin(a)+.11*sin(2.62*a)+.06*sin(4.14*a))*exp(-27*u)
      +.64*air*exp(-119*u)+.33*sin(tau*(142*u+1.5*(1-exp(-88*u))))*exp(-42*u))
   }
  }else{
   // A gated, detuned gear growl with moving vocal resonances and a piston slam.
   const open=smooth((t-.11)/.155),drop=smooth((t-.26)/.41)
   const f=56+51*open-58*drop+4*sin(37*t)+17*drift
   phase+=tau*f/rate
   carrier+=tau*(345+270*open-320*drop+32*sin(26*t))/rate
   const gear=phase+.32*sin(phase*.51)+.17*air
   const pulse=.74+.26*sin(phase*.48+1.7*sin(phase*.24))
   const body=Math.tanh(1.7*sin(gear)+.83*sin(gear*2.013)+.75*sin(gear*3.04))
   const throat=sin(carrier+2.7*sin(gear))+.46*sin(2.21*carrier+3.1*sin(gear*.49))
   const env=smooth(t/.115)*(.3+.7*open)*(1-smooth((t-.39)/.33))
   v=env*(.48*body+.25*pulse*throat+.32*air*pulse+.12*sin(gear*.51))
   const u=t-.245
   if(u>0)v+=Math.min(1,u*3000)*(.74*sin(tau*(74*u+2.8*(1-exp(-63*u))))*exp(-20*u)+.46*air*exp(-73*u))
  }
  data[i]=v*smooth((duration-t)/.032);peak=Math.max(peak,Math.abs(data[i]))
 }
 const gain=(rage ? .67:.43)/peak
 for(let i=0;i<data.length;i++)data[i]*=gain
 return data
}
function samples(rate,tier){
 if(tier===15||tier===16)return shiftSamples(rate,tier===16)
 if(tier>=13)return victorySound(rate,tier===14)
 if(tier>=8)return combatSamples(rate,tier)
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
 let combatBus=null
 let ac,clips=[],fallback=[],enabled=true
 try{
  ac=wxApi?wxApi.createWebAudioContext():new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'})
  if(ac.createGain){
   combatBus=ac.createGain();combatBus.connect(ac.destination)
  }
  for(let i=0;i<17;i++){
   const rate=ac.sampleRate||44100,data=samples(rate,i),clip=ac.createBuffer(1,data.length,rate)
   for(let k=0;k<data.length;k++)data[k]*=level
   clip.getChannelData(0).set(data);clips.push(clip)
  }
 }catch(e){
  ac=null
  for(let i=0;i<17;i++){
   const a=wxApi?wxApi.createInnerAudioContext():new Audio()
   a.volume=level
   a.src='hit'+i+'.wav'+(wxApi?'':'?v=22');fallback.push(a)
  }
 }
 function unlock(){if(ac&&ac.state==='suspended'&&ac.resume)ac.resume()}
 let lastClick=-Infinity
 let shift=null
 function stopShift(){
  if(!shift)return
  try{if(ac||wxApi)shift.stop();else shift.pause()}catch(e){}
  shift=null
 }
 let rush=null
 function stopRush(){
  if(!rush)return
  try{if(ac||wxApi)rush.stop();else rush.pause()}catch(e){}
  rush=null
 }
 function play(g,late=0){
  const i=['GOOD','GREAT','PERFECT','PERFECT+','RESONANCE','RISE128','RISE110','WIND','BLADE','GUARD','LAUNCH','IMPACT','BREAK','SHATTER','ABSORB','DEPLOY','ROAR'].indexOf(g)
  if(i<0||!enabled)return
  try{
   const rushClip=i>=5&&i<=7,combat=i>=8&&i<15
   if(i>=15)stopShift()
   if(rushClip)stopRush()
   if(i<4)lastClick=Date.now()
   if(ac){
    const source=ac.createBufferSource()
    source.buffer=clips[i]
    if(i>=15)shift=source
    // Duck only the battle bus underneath a judgement, never music or Perfect.
    if(i<4&&combatBus&&combatBus.gain&&combatBus.gain.cancelScheduledValues){
     const a=combatBus.gain,t=ac.currentTime
     a.cancelScheduledValues(t);a.setValueAtTime(.32,t)
     a.setValueAtTime(.32,t+.012);a.linearRampToValueAtTime(1,t+.044)
    }
    source.connect(combat&&combatBus?combatBus:ac.destination)
    if(rushClip){
     rush=source
     source.start(0,Math.min(late, i===7?8:90)/1000)
    }else source.start(0)
   }else{
    const a=fallback[i]
    if(wxApi)a.stop();else a.currentTime=0
    if(combat)a.volume=level*(Date.now()-lastClick<40 ? .63:1)
    if(i>=15)shift=a
    if(rushClip)rush=a
    a.play()
   }
  }catch(e){/* Audio is optional and must never interrupt judgement. */}
 }
 return {play,unlock,stopRush,stopShift,toggle(){enabled=!enabled;if(!enabled){stopRush();stopShift()}return enabled}}
}
if(typeof module!=='undefined')module.exports={createSound,samples}
