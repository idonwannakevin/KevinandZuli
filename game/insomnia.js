// Each letter spans eight beats. A phrase always returns to its starting point.
function insomniaChart(durationMs=30019,bpm=125.4,origin=256,audio='pulse.mp3'){
 const beat=60000/bpm, practice=audio==='pulse.mp3'
 const full=!practice&&durationMs>=203000&&durationMs<212000
 const trial=audio==='sample'
 // Eight-beat phrases. Vocal breaks at 32/160, bridge at 320, hooks at 128/256/352.
 const custom='GABC ABAB BCEC BCAC DFEC ABAB BCEC ECAC DFDE BCBE AABB DFED FEBH'.replace(/ /g,'')
 const patterns={
  G:[4,5,6,7], H:[0,1,2,3],
  A:[0,2,4,6], B:[0,1,2,3,4,5,6,7],
  C:[0,1,2,3,4,4.5,5,5.5],
  D:[0,.5,1,1.5,2,2.5,3,3.5,5,6],
  E:[0,.5,1,1.5,3,4,5,6],
  F:[0,.5,1,1.5,3,3.5,4,4.5,6,7]
 }
 const count=full?custom.length:Math.floor(((durationMs-origin-500)/beat-4)/8)
 if(count<6)throw Error('请使用至少 26 秒的录音')
 const score='AABB BCEB CBED FCDA BBEC BCDE DFCA ABAC BECD DFDE ABBC EDCD FDEA AB'.replace(/ /g,'')
 const notes=[],cuts=[],drops=full?[128,256,352]:trial?[28]:[],wheel=['RIGHT','DOWN','LEFT','UP']
 const breaks=full?[14,30]:[Math.floor(count*.32),Math.floor(count*.60)]
 let prev=-1
 for(let i=0;i<count;i++){
  const start=(full?0:4)+i*8, pause=breaks.includes(i+1)
  let key=count===7?'ABCEDCB'[i]:score[Math.floor(i*score.length/count)]
  if(pause)key='A'
  if(!full&&!trial&&breaks.includes(i)){drops.push(start);key='D'}
  if(i===count-1)key='B'
  if(full)key=custom[i]
  if(trial)key='BCADFEA'[i]
  const times=patterns[key]
  let dir=(i%2?-1:1),pos=(i+Math.floor(i/3))%4
  if(pos===prev)pos=(pos+1)%4
  for(let j=0;j<times.length;j++){
   if(j===4&&key!=='D'&&key!=='F')dir=-dir
   if(j===8&&(key==='D'||key==='F'))dir=2
   notes.push({time:Math.round(origin+(start+times[j])*beat),direction:wheel[pos]})
   prev=pos;pos=(pos+dir+4)%4
  }
  if(pause)cuts.push(notes[notes.length-1].time)
 }
 return {title:practice?'Insomnia · 鼓点练习':'Insomnia',insomnia:true,credit:'Craig David · Insomnia'+(practice?' / 自制节拍伴奏':audio==='soundcloud'?' / SoundCloud':trial?' / Apple Music 试听':' / 本地录音'),audio,origin,bpm,durationMs,cuts,drops,dropLengths:full?[32,32,56]:trial?[32]:undefined,
  offset:0,unit:'ms',meter:'4/4',noteTheme:'sweets',difficulty:'hard',previewMs:1150,windowsMs:[35,80,100,115],notes}
}
// Fit a constant-tempo kick grid to the local recording, independent of encoder padding.
function insomniaFit(samples,rate){
 const peaks=[],step=Math.round(rate*.005),ms=step*1000/rate
 let low=0,last=0,older=0,energy=0
 const alpha=1-Math.exp(-2*Math.PI*115/rate)
 for(let i=0;i<samples.length;i++){
  low+=alpha*(samples[i]-low);energy+=low*low
  if((i+1)%step===0){
   const e=Math.sqrt(energy/step)
   peaks.push(Math.max(0,e-older));older=last;last=e;energy=0
  }
 }
 const hits=[]
 for(let i=2;i<peaks.length-2;i++){
  if(peaks[i]>.003&&peaks[i]>peaks[i-1]&&peaks[i]>=peaks[i+1])hits.push([i*ms,peaks[i]**2])
 }
 if(hits.length<20)throw Error('鼓点不足，无法对齐')
 let best=0,bpm,origin
 const sum=hits.reduce((s,h)=>s+h[1],0)
 for(let k=12400;k<=12700;k++){
  const w=Math.PI*2*k/6000000
  let x=0,y=0
  for(const [t,p] of hits){x+=p*Math.cos(t*w);y+=p*Math.sin(t*w)}
  const score=Math.hypot(x,y)
  if(score>best){best=score;bpm=k/100;origin=Math.atan2(y,x)/w-5}
 }
 if(best/sum<.22)throw Error('未找到稳定鼓点，请确认是 Craig David 原版')
 const beat=60000/bpm
 let peak=0,center=origin
 for(let t=center-80;t<=center+80;t++){
  let mass=0
  for(const [at,p] of hits){const d=at-t-5-Math.round((at-t-5)/beat)*beat; mass+=p*Math.max(0,1-Math.abs(d)/18)}
  if(mass>peak){peak=mass;origin=t}
 }
 // The first broadband attack precedes the second bass lobe on this master.
 if(samples.length/rate>203&&samples.length/rate<212){
  let high=0,edge=0
  for(let d=-98;d<=12;d+=2){
   let count=0
   for(let i=16;i<416;i++){
    const at=Math.round((origin+d+i*beat)/ms)
    count+=Math.min(.18,peaks[at]||0)
   }
   if(count>high){edge=d;high=count}
  }
  if(edge < -36)origin+=edge
 }
 if(origin < -30)origin+=beat
 return {bpm,origin:Math.round(origin)}
}
if(typeof module!=='undefined')module.exports={insomniaChart,insomniaFit}
