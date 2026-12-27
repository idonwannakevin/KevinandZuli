const swipeTools=typeof module!=='undefined'?require('./timing.js'):{startSwipe,trackSwipe}
function scene(canvas,img,chart,cat,bg,sound,notes,storage,night,city){
const c=canvas.getContext('2d'),names=['RUN','UP','DOWN','LEFT','RIGHT','MISS'],label=['奔跑','跳跃','滑铲','左闪','右闪','失误'],colors=['#fff','#ffcf55','#55e5fc','#bf9aff','#ff95b4','#fff']
let delta=null,hit=0,last=-999,index=0,auto=true,grade='',touch=null
const pickup=collectionEffects(c)
let trailTime=-Infinity,follow=0,tail=0
const hard=chart.difficulty==='hard',windowMs=(chart.windowsMs||[])[3]||180
// Consecutive eighth notes form a single trace, with independent scoring per turn.
const routes=[],links=[],trace={count:0,best:0,complete:0,at:-Infinity}
if(hard)for(let i=0;i<chart.notes.length;i++){
 const start=i
 while(i+1<chart.notes.length&&chart.notes[i+1].time-chart.notes[i].time<300)i++
 if(i-start<2)continue
 const pts=[[0,0]],steps=chart.notes.slice(start,i+1)
 const vectors={UP:[0,-1],DOWN:[0,1],LEFT:[-1,0],RIGHT:[1,0]}
 for(const n of steps){
  const [x,y]=pts[pts.length-1],[dx,dy]=vectors[n.direction]
  pts.push([x+dx,y+dy])
 }
 const [a,b]=pts[1],[u,v]=pts[2]
 const clockwise=a*v-b*u>0
 const cx=Math.min(...pts.map(p=>p[0]))+.5,cy=Math.min(...pts.map(p=>p[1]))+.5
 const route={start,end:i,steps,first:steps[0].time,last:steps[steps.length-1].time,
  title:clockwise?'顺时针':'逆时针',points:pts.map(([x,y])=>[(x-cx)*62,(y-cy)*62])}
 routes.push(route)
 for(let j=start;j<=i;j++)links[j]=route
}
const rails=(typeof module!=='undefined'?require('./rails.js'):makeRails)(chart,links)
const hub=typeof module!=='undefined'?require('./hub.js').cloudHub:cloudHub
const hasHome=chart.hub||chart.audio==='full/insomnia.mp3'
const rescue=hasHome?(typeof module!=='undefined'?require('./rescue.js'):createRescue)(chart,storage,sound):null
let guide=false,album=false,selected=hasHome,trip=null,keepMulti=true
let lobby=hasHome
const bestKey=()=> 'cloudcat.best.'+(chart.audio==='full/insomnia.mp3'&&!chart.gentle?'insomnia':chart.audio+'.'+chart.difficulty)+'.'+(multi?'rails':'solo')
const scoreCache={}
function best(){
 const k=bestKey()
 if(scoreCache[k]===undefined){
  try{scoreCache[k]=+storage.get(k)||0}catch(e){scoreCache[k]=0}
 }
 return scoreCache[k]
}
function homeAction(x,y,t=0){
 if(panel||!lobby||!hasHome)return ''
 if(album){album=rescue.choose(x,y);return 'handled'}
 if(guide){if(y>=505)guide=false;return 'handled'}
 const action=hub.tap(x,y,t,sound)
 if(action==='guide')guide=true
 else if(action==='album')album=true
 else if(action==='settings')lobby=false
 else return action
 return 'handled'
}
let multi=true,modeKey='cloudcat.rails.v1'
try{multi=storage.get(modeKey)!=='solo'}catch(e){}
function setMulti(v){
 selected=false
 multi=!!v
 try{storage.set(modeKey,multi?'multi':'solo')}catch(e){}
 return multi
}
function traceHit(t,finger){
 const group=links[index]
 if(!group||(!auto&&!finger)){trace.count=0;return}
 trace.count=index===group.start?1:trace.count+1
 trace.best=Math.max(trace.best,trace.count)
 if(index===group.end&&trace.count===group.end-group.start+1){
  trace.complete++;trace.at=t
 }
}
const beatMs=60000/(chart.bpm||110), duration=16*beatMs
const rules={'PERFECT+':[1000,12],PERFECT:[950,10],GREAT:[750,8],GOOD:[500,5]}
const errors=[]
const expectedTurns=routes.reduce((sum,r)=>sum+r.end-r.start,0)
let calibration=null,bias=[0,0],batches=[[],[]],report='',learned=false,stray=false
function turnHeld(){
 return !!(touch&&links[index]&&index>links[index].start&&trace.count>0)
}
function learnRun(){
 if(!auto&&!learned&&calibration){
  learned=true
  // A handful of surviving hits in a mostly missed song is not representative.
  const possible=[chart.notes.length-expectedTurns,expectedTurns]
  report=calibration.learn(batches.map((a,i)=>a.length>=possible[i]*.5?a:[]))
 }
 return report
}
function precision(){
 const a=errors.slice().sort((x,y)=>x-y),n=a.length
 if(!n)return ''
 const mid=Math.round((a[n>>1]+a[(n-1)>>1])/2)
 return 'P+ '+a.filter(v=>Math.abs(v)<=chart.windowsMs[0]).length+'/'+n+' 命中  ·  中位'+(mid===0?'正中':(mid>0?'晚 ':'早 ')+Math.abs(mid)+' ms')
}
const blank=()=>({items:[0,0,0,0],score:0,energy:0,end:-1,bursts:0,bonus:0,total:0})
let bag=[],run=blank(),panel='',saved=true,finished=false,previewEnd=-1
const key=()=>'cloudcat.bag.v1.'+(notes?notes.id:'sweets')
function readBag(strict=false){
 try{
  const raw=storage&&storage.get(key())
  const a=raw&&JSON.parse(raw)
  if(Array.isArray(a)&&a.length===4&&a.every(n=>Number.isSafeInteger(n)&&n>=0))return a
  if(raw&&strict)throw Error("invalid bag")
 }catch(e){if(strict)throw e}
 return [0,0,0,0]
}
function award(direction,g,stamp){
 const rule=rules[g];if(!rule)return
 const boosted=run.end>=0&&stamp<=Math.round(run.end)
 run.items[names.indexOf(direction)-1]++
 run.total++
 run.score+=rule[0]*(boosted?2:1)
 if(boosted){run.bonus+=rule[0];return}
 run.energy+=rule[1]
 if(run.energy>=100){
  run.energy=0;run.bursts++
  run.end=stamp+duration
  if(sound&&!finished)sound.play("RESONANCE")
 }
}
// A short steering game. Each three-wave set offers the same two items
// in different lanes, so the player can plan a triple or take a double.
let battle=null
function challenge(sync,transport){
 reset(false,sync)
 const makeBoss=typeof module!=='undefined'?require('./boss.js'):createBattle
 battle=makeBoss(chart,transport)
}
function battleTap(x,y){
 if(!battle||battle.b.mode!=='pick')return false
 if(y>=553&&y<=612&&x>=90&&x<=270)return 'quit'
 const handled=battle.tap(x,y)
 if(battle.b.mode==='ready'&&sound)sound.play(battle.b.phase===3?'ROAR':'DEPLOY')
 return handled
}
let hunt=null
function treasure(){
 reset(false)
 const rows=[]
 let pair,previous=-1
 for(let i=0;i<14;i++){
  if(i%3===0){
   const a=Math.floor(Math.random()*4)
   pair=[a,(a+1+Math.floor(Math.random()*3))%4]
  }
  let lane=Math.floor(Math.random()*3)
  if(lane===previous)lane=(lane+1)%3
  previous=lane
  const other=(lane+1+Math.floor(Math.random()*2))%3
  const twice=Math.floor(Math.random()*2)
  rows.push({time:(chart.origin||0)+(4+i*2)*beatMs,items:pair.map((id,k)=>({id,lane:k?other:lane,n:twice===k?2:1}))})
 }
 hunt={rows,lane:1,x:180,active:false,drag:false,at:-999,kind:-1,streak:0,sets:0,msg:'',stamp:0}
}
function steer(x,t){
 if(finished)return
 advanceHunt(t)
 hunt.active=true;hunt.lane=x<130?0:x>230?2:1
}
function advanceHunt(t){
 const h=hunt
 if(finished||!Number.isFinite(t))return
 while(index<h.rows.length&&t>=h.rows[index].time){
  const row=h.rows[index++],pick=h.active&&row.items.find(p=>p.lane===h.lane)
  h.at=row.time
  if(!pick){h.streak=0;h.kind=-1;h.msg='下一排继续';continue}
  h.streak=h.kind===pick.id?h.streak+1:1;h.kind=pick.id
  const triple=h.streak===3,amount=pick.n+(triple?4:0)
  run.items[pick.id]+=amount;run.total+=amount;run.score+=amount*100
  h.msg=triple?'三连宝箱  +'+amount:'入包  +'+amount
  if(triple){h.sets++;h.streak=0;buzz(t,false)}
  if(sound&&t-row.time<150)sound.play(triple?'RESONANCE':pick.n===2?'PERFECT+':'GREAT')
 }
}
function finish(){
 if(finished)return
 if(cat.track)cat.track(null)
 finished=true
 clearRush()
 if(!battle&&!trip)update(Infinity)
 learnRun()
 if(!auto){
  if(trip)trip.finish()
  if(hasHome&&!trip&&!hunt&&!battle&&run.score>best())try{storage.set(bestKey(),run.score);scoreCache[bestKey()]=run.score}catch(e){}
  try{const counts=readBag(true).map((n,i)=>n+run.items[i])
  storage.set(key(),JSON.stringify(counts));saved=true}catch(e){saved=false}
 }
 panel='result';touch=null;parcels.length=0;pickup.clear();last=-999;grade='';cat.play('RUN',0)
}
// Keep motor feedback independent of sound, scoring and rendering.
const motorKey='cloudcat.haptics.v1'
const nativeMotor=typeof wx!=='undefined'&&typeof wx.vibrateShort==='function'
const webMotor=typeof navigator!=='undefined'&&typeof navigator.vibrate==='function'
let vibration=true,lastBuzz=-Infinity,lastWall=-Infinity,previousPerfect=-Infinity,chain=0
try{vibration=storage.get(motorKey)!=='off'}catch(e){}
// These cues use the count-in clock. Music time stays frozen during upgrades.
function shiftPulse(){
 const b=battle.b,now=Date.now(),age=now-b.started
 if(now>=b.until-200){
  if(sound&&sound.stopShift&&now>=b.until-125)sound.stopShift()
  return
 }
 const rage=b.phase===3
 const at=rage?245:b.pulses===0?170:415
 if(b.pulses>=(rage?1:2)||age<at)return
 b.pulses++
 if(!vibration||finished||age-at>95||now-lastWall<165)return
 try{
  if(nativeMotor)wx.vibrateShort({type:rage?'heavy':b.pulses===1?'light':'medium',fail:()=>{}})
  else if(webMotor)navigator.vibrate(rage?44:b.pulses===1?10:17)
  lastWall=now
 }catch(e){}
}
function combatFeedback(kind,t){
 if(sound)sound.play(kind)
 const impact=kind==='IMPACT'||kind==='SHATTER'
 if(!impact&&battle.contactSoon(t,kind==='BLADE'?380:265))return
 buzz(t,impact,kind)
}
function buzz(t,strong,kind=''){
 if(!vibration||finished||(!nativeMotor&&!webMotor))return
 const now=Date.now()
 if(!strong&&!kind){
  chain=t-previousPerfect<620?chain+1:1
  previousPerfect=t
 }
 // One pulse per cluster. Leave room for the incoming counterstrike.
 const cooldown=kind==='SHATTER'?115:kind==='IMPACT'?175:kind==='BLADE'?440:kind?360:strong||chain<3?400:780
 if(!kind&&battle&&(battle.contactSoon(t)||(!strong&&(battle.bladeSoon(t)||battle.absorbing(t)))))return
 if(t-lastBuzz<cooldown||now-lastWall<cooldown)return
 if(!strong&&(auto||cues.some(([stamp,type])=>type==='WIND'&&Math.abs(t-stamp)<440)))return
 try{
  lastBuzz=t;lastWall=now
  const medium=kind==='GUARD'||kind==='BREAK'
  if(nativeMotor)wx.vibrateShort({type:strong?'heavy':medium?'medium':'light',fail:()=>{}})
  else navigator.vibrate(kind==='SHATTER'?52:kind==='IMPACT'?42:strong?32:medium?18:kind==='BLADE'?7:10)
 }catch(e){}
}
const tones=['','#ffe09b','#94e3eb','#c7b9fa','#ffb9c9']
const cityTones=['','#62f7ee','#7edaff','#ff98d5','#ffaacd']
const cyan='#34f6ec',pink='#ff399f',parcels=[]
const mapKey='cloudcat.map.v1'
const effectKey='cloudcat.city.effects.v1'
let cityFX=true
try{cityFX=storage.get(effectKey)!=='minimal'}catch(e){}
let urban=true
try{urban=storage.get(mapKey)!=='cloud'}catch(e){}
const cameraKey='cloudcat.camera.v1'
let camera=true
try{camera=storage.get(cameraKey)!=='off'}catch(e){}
function menu(x,y,t){
 if(hasHome&&!panel&&!lobby&&previewEnd<=t&&y>597){lobby=true;return true}
 if(panel){
  if(y>=416&&y<=487){if(panel==='result')lobby=hasHome;if(trip){trip=null;multi=keepMulti}panel='';touch=null;hunt=null;battle=null}
  return true
 }
 if(previewEnd>t){
  if(y>595&&x>110&&x<250){previewEnd=-1;return true}
  return false
 }
 if(y>=308&&y<=346&&x>=17&&x<=343){
  setMulti(x<180);touch=null;return true
 }
 if(y>=437&&y<=482&&x>=10&&x<=104){
  urban=!urban
  try{storage.set(mapKey,urban?'city':'cloud')}catch(e){}
  touch=null;return true
 }
 if(t-last>430&&x>=12&&x<=116&&y>=127&&y<=168){
  if(!nativeMotor&&!webMotor)return true
  vibration=!vibration
  try{storage.set(motorKey,vibration?'on':'off')}catch(e){}
  touch=null;return true
 }
 if(urban&&x>=244&&x<=348&&y>=127&&y<=168){
  if(t-last>430){
   cityFX=!cityFX
   try{storage.set(effectKey,cityFX?'city':'minimal')}catch(e){}
  }
  touch=null;return true
 }
 if(t-last>430&&x>=244&&x<=348&&y>=127&&y<=168){
  camera=!camera
  try{storage.set(cameraKey,camera?'on':'off')}catch(e){}
  touch=null
  return true
 }
 if(y>=352&&y<=401&&x>=24&&x<=336){
  if(x<180){bag=readBag();panel='bag'}
  else {previewEnd=t+duration;if(sound)sound.play("RESONANCE")}
  touch=null
  return true
 }
 return false
}
function trigger(name,t,g='',offset=0){
 if(multi&&g&&!finished&&chart.notes[index])rails.hit(index,name,g,t,run,trip)
 if(trip&&g&&!finished)trip.hit(index,name,g,t,run,rails.row(index))
 if(battle&&g&&!finished)battle.resolve(index,g,t,pickup.anchor(cat.pose(t)))
 delta=auto||!g||name==='MISS'?null:Math.round(offset);const next=chart.notes[index+1]
 if(name!=='MISS'||!g)cat.play(name,t,g&&next?Math.max(180,next.time-t):Infinity)
 hit=names.indexOf(name);last=t;grade=g
 const airborne=trip&&trip.wave(index)
 if(!airborne&&!urban)pickup.add(t,hit,g,notes&&notes.effect,offset,multi?rails.row(index):0)
 else if(!airborne&&cityFX&&rules[g]){
  if(parcels.length>=3)parcels.shift()
  parcels.push({time:t,id:hit-1,x:multi?180+95*rails.row(index):154})
 }
 if(sound&&g)sound.play(g)
 if(battle&&g&&!finished)battle.feedback(t,combatFeedback)
}
// Use the visual drop markers and the same calibrated transport as the notes.
const neon=chart.audio==='neon.mp3'||chart.audio==='trace.mp3'
const origin=chart.origin||0,[first,second]=chart.drops||(neon?[32,96]:[16,80])
const cues=[]
const rushes=chart.drops||[first,second]
const spans=chart.dropLengths||rushes.map(()=>32)
for(const beat of rushes){
 cues.push([origin+(beat-1)*beatMs,neon||chart.insomnia?'RISE128':'RISE110'],[origin+beat*beatMs,'WIND'])
}
let cueIndex=0
function clearRush(){
 if(sound&&sound.stopShift)sound.stopShift()
 cueIndex=0
 if(sound&&sound.stopRush)sound.stopRush()
}
function reset(a,sync,adventure=false){
 if(trip)multi=keepMulti
 trip=adventure?rescue:null
 if(trip){keepMulti=multi;multi=true;trip.start(a,adventure==='short')}
 rails.reset()
 if(cat.track)cat.track(multi&&sync?t=>rails.offset(t):null)
 battle=null;hunt=null;calibration=sync||null
 bias=calibration&&!a?calibration.profile():[0,0]
 batches=[[],[]];learned=false;report='';stray=false
 errors.length=0;trace.count=trace.best=trace.complete=0;trace.at=-Infinity;trailTime=-Infinity;chain=0;previousPerfect=lastBuzz=-Infinity;clearRush();run=blank();panel="";finished=false;previewEnd=-1;parcels.length=0;pickup.clear();touch=null;auto=a;index=0;trigger('RUN',0);last=-999}
function update(t,gesture=false){
 if(hunt)return advanceHunt(t)
 if(trip&&!finished&&trip.shortEnd(t))return
 if(battle&&!finished&&battle.b.mode==='ready')shiftPulse()
 if(battle&&!finished)battle.feedback(t,combatFeedback)
 if(battle&&battle.hold(t)){
  if(battle.b.mode==='pick')touch=null
  return
 }
 while(!finished&&cueIndex<cues.length&&t>=cues[cueIndex][0]){
  const [stamp,name]=cues[cueIndex++],late=t-stamp
  if(name==='WIND'&&late<80)buzz(t,true)
  if(sound&&late<(name==='WIND'?70:90))sound.play(name,late)
 }
 while(index<chart.notes.length){
 const n=chart.notes[index]
 // Give a delayed swipe time to arrive without expiring an unadjusted key input early.
 const wait=touch?Math.max(0,bias[turnHeld()?1:0]):0
 if(t<n.time+(auto?0:windowMs+wait+1+(!gesture&&touch&&t-touch.last<45&&(touch.pending||touch.drift&&touch.drift.length>=4)?87:0)))break
 const expected=multi?rails.bot(index):n.direction
 if(auto)award(expected,index%2?'PERFECT+':'PERFECT',n.time)
 if(auto)traceHit(n.time)
 else{trace.count=0;chain=0;previousPerfect=-Infinity;stray=false}
 trigger(auto?expected:'MISS',auto?n.time:t,auto?(index%2?'PERFECT+':'PERFECT'):'MISS')
 index++
 }
}
function input(dir,t,live,finger=false){
 if(hunt&&live){
  if(dir==='LEFT'||dir==='RIGHT')steer(180+100*(hunt.lane-1+(dir==='LEFT'?-1:1)),t)
  return
 }
 if(trip&&live&&trip.shortEnd(t))return
 if(panel||battle&&battle.b.mode!=='play')return
 if(!live)return trigger(dir,t)
 if(auto)return
 update(t,true)
 if(battle&&battle.b.mode!=='play')return
 const n=chart.notes[index];if(!n)return
 const kind=turnHeld()?1:0
 const residual=t-n.time-(finger?bias[kind]:0)
 if(Math.abs(residual)>windowMs)return
 if(multi?!rails.accept(index,dir):dir!==n.direction){stray=true;return}
 // Exclude corrections, taps inside a broken chain and non-gesture inputs.
 if(finger&&!stray&&(kind||!links[index]||index===links[index].start)){
  batches[kind].push({error:residual,group:links[index]&&links[index].start})
 }
 stray=false
 errors.push(residual)
 const error=Math.abs(residual)
 const g=['PERFECT+','PERFECT','GREAT','GOOD'][chart.windowsMs.findIndex(w=>error<=w)]
 traceHit(t,finger)
 award(dir,g,n.time)
 trigger(dir,t,g,residual)
 if(g==="PERFECT"||g==="PERFECT+")buzz(t,false)
 else chain=0
 index++
}
function down(x,y,t){if(hunt&&!finished){hunt.drag=true;steer(x,t);return}trace.count=0;touch=swipeTools.startSwipe(x,y,t)}
function release(){if(hunt)hunt.drag=false;touch=null;trace.count=0}
function move(x,y,t,live){
 if(hunt&&live&&hunt.drag)return steer(x,t)
 if(!touch)return
 const linked=live&&turnHeld()
 const hit=swipeTools.trackSwipe(touch,x,y,t,linked)
 if(hit)input(hit.dir,hit.at,live,true)
}
function draw(t,live){
 if(live&&battle&&battle.b.mode!=='play')t=battle.b.at
 t=Math.max(0,t)
 c.setTransform(canvas.width/360,0,0,canvas.height/640,0,0)
 function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function text(s,x,y,z,col='#393362'){c.fillStyle=col;c.font='bold '+z+'px sans-serif';c.textAlign='center';c.fillText(s,x,y)}
 c.imageSmoothingEnabled=true
 if(hasHome&&lobby&&!live&&!panel){
  if(cat.track)cat.track(null)
  if(album){rescue.album(c,{rect,box,text});return}
  if(!guide){hub.draw(c,t,{quiet:urban?!cityFX:!camera,rescue});return}
  rails.home(c,t,{urban,cat,notes,multi,selected,rescue,guide,quiet:urban?!cityFX:!camera,best:best(),text})
  return
 }
 const beat=Math.max(0,t-origin)/beatMs, pulse=1-beat%1
 function poly(points,color){c.fillStyle=color;c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.closePath();c.fill()}
 function spark(x,y,r,color){
  poly([[x,y-r],[x+r*.27,y-r*.26],[x+r*.82,y],[x+r*.27,y+r*.26],[x,y+r],[x-r*.27,y+r*.26],[x-r*.82,y],[x-r*.27,y-r*.26]],color)
 }
 const end=live?run.end:previewEnd, remaining=Math.min(duration,Math.max(0,end-t))
 const power=remaining>0&&!panel, ratio=power?remaining/duration:live?run.energy/100:0
 const rainbow=['#ff849a','#ffbd58','#fff186','#66fcd6','#74bcff','#cda7ff']
 const elapsed=duration-remaining
 const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)}
 const mix=power?smooth(elapsed/480)*smooth(Math.min(remaining,live&&chart.durationMs?chart.durationMs-t:Infinity)/710):0
 // Musical phrases are anchored to playback time, independent of score and resonance.
 const phase=beat%1,bar=beat%4
 const kick=Math.exp(-phase*6)*(bar<1?1:.76)
 const phrase=(start,end)=>smooth((beat-start+4)/4)*smooth((end-beat)/1.5)
 const lead=neon?.85:.78,finale=neon?1:.94
 let intensity=0,runDistance=0,activeDrop=first
 for(let j=0;j<rushes.length;j++){
  const start=rushes[j],amp=j===rushes.length-1?finale:lead
  if(beat>=start-2)activeDrop=start
  if(live)intensity=Math.max(intensity,amp*phrase(start,start+spans[j]))
  runDistance+=amp*(ramp(beat-start+4,4)-ramp(beat-start-spans[j]+1.5,1.5))
 }
 // Integrate the speed envelope so the scenery never jumps or reverses on release.
 function ramp(x,width){
  if(x<=0)return 0
  if(x>=width)return x-width/2
  const u=x/width
  return width*u*u*u*(1-u*.5)
 }
 function distance(start){return ramp(beat-start+4,4)-ramp(beat-start-30.5,1.5)}
 const roadBeat=live?beat+1.15*(runDistance):beat
 const outro=live?smooth((chart.durationMs-t)/1000):0
 const onDrums=!chart.kickRanges||chart.kickRanges.some(([start,end])=>beat>=start&&beat<end)
 const accent=live&&onDrums?outro*(chart.audio==='neon.mp3'&&(Math.floor(beat)===31||Math.floor(beat)===95)?0:kick):0
 // One smooth impulse per kick. No camera movement in breaks without a kick.
 const envelope=phase<.10?smooth(phase/.10):1-smooth((phase-.10)/.68)
 // The drop follows the song clock even if the player hits early, late or misses.
 const dropMs=live?t-origin-activeDrop*beatMs:Infinity
 const charge=smooth((dropMs/beatMs+1)/.82)*(1-smooth(dropMs/64))
 const launch=smooth(dropMs/78)*(1-smooth((dropMs-78)/226))
 const burst=dropMs>=0&&dropMs<320
 const push=smooth(dropMs/42)*(1-smooth((dropMs-42)/188))
 const zoom=urban?1+(cityFX ? .024*push+.007*intensity*envelope:0):1+(camera ? .016*push:0)+(camera&&accent>0?outro*envelope*(bar<1?1:.76)*(.011+.019*intensity):0)
 c.save()
 // Shake only the world layer. The boss, chart, guide and cat stay in screen space.
 if(live&&battle&&battle.b.mode==='ready'&&battle.b.phase===3&&(urban?cityFX:camera)){
  const ms=Date.now()-battle.b.started
  const env=smooth((ms-175)/70)*(1-smooth((ms-245)/385))
  if(env>0){
   const dx=1.6*env*Math.cos((ms-245)*.066),dy=.94*env*Math.sin((ms-245)*.091)
   c.translate(180+dx,320+dy);c.scale(1+.011*env,1+.011*env);c.translate(-180,-320)
  }
 }
 if(zoom!==1){
  c.translate(180,300);c.scale(zoom,zoom);c.translate(-180,-300)
 }
 if(multi&&live&&!hunt){
  const skyline=urban?city:bg
  if(skyline&&skyline.width)c.drawImage(skyline,0,0,360,640)
  else rect(0,0,360,640,'#14283d')
  // Leave the city visible below the separated viaducts.
  const abyss=c.createLinearGradient(0,145,0,640)
  abyss.addColorStop(0,'#10112800');abyss.addColorStop(.28,urban?'#111334':'#879ed4')
  abyss.addColorStop(1,urban?'#080e23':'#596896')
  rect(-20,145,400,510,abyss)
  for(let k=0;k<23;k++){
   const x=k*17-9,y=233+(k*53)%196
   rect(x,y,16,650-y,urban?'#151835':'#617db1')
   for(let j=0;j<13;j++)if((j+k)%3!==0)rect(x+4,y+j*18+5,4,4,urban?'#575184':'#9cb6cf')
  }
 }else if(urban){
  // Only the skyline and road participate in the short launch push.
  if(city&&city.width)c.drawImage(city,0,0,360,640)
  else rect(0,0,360,640,'#14283d')
  const fx=cityFX&&(live||power)
  if(fx){
   // Misty rain behind the road, outside the chart column.
   c.save()
   c.lineWidth=.75;c.strokeStyle='#7faeba'
   for(let j=0;j<28;j++){
    const v=(t/(1900+173*(j%6))+j*.38197)%1
    const x=(j%2?272:12)+(j*43%84)-v*9,y=100+v*310
    c.globalAlpha=.22*Math.sin(v*Math.PI)
    c.beginPath();c.moveTo(x,y);c.lineTo(x-1,y+5+j%6);c.stroke()
   }
   // The lit cat on the existing rooftop sign blinks once every 16 beats.
   const blink=smooth(1-Math.abs(beat%16-6.5)/.32)
   if(blink>0){
    c.globalAlpha=blink
    rect(307,161,22,8,'#143340')
    for(const x of [308,323])rect(x,165,6,1.3,'#77bbbf')
   }
   // Low contrast signal bars beside the two signs.
   for(const side of [-1,1])for(let i=0;i<7;i++){
    const amp=.5+.5*Math.cos(beat*Math.PI-i*.77)
    const h=2+amp*(4+4*intensity)
    c.globalAlpha=.53
    rect((side<0?24:304)+i*4,(side<0?251:213)-h,2,h,'#7ebac1')
   }
   c.restore()
  }
  const road=c.createLinearGradient(0,176,0,640)
  road.addColorStop(0,'#462369');road.addColorStop(.32,'#17193f')
  road.addColorStop(.7,'#101432');road.addColorStop(1,'#251847')
  function deck(w,col){poly([[170,176],[190,176],[180+w,640],[180-w,640]],col)}
  deck(255,'#07091d');deck(248,'#52429c');deck(245,'#111637')
  deck(236,'#317399');deck(232,road)
  for(const side of [-1,1]){
   c.save();c.translate(180,176);c.scale(side,1)
   const neonColor=side<0?pink:cyan
   // Keep the high-chroma shapes slim and outside the note path.
   const edge=(u,w,color)=>poly([[10,0],[10.5,0],[u+w,464],[u,464]],color)
   c.globalAlpha=.16;edge(217,37,neonColor)
   c.globalAlpha=.96;edge(232,5,neonColor)
   if(fx){
    c.globalAlpha=.22+.48*mix+.22*intensity
    edge(207,4,neonColor)
    const boost=Math.max(intensity,mix*.64)
    for(let i=0;i<6;i++){
     const v=(roadBeat*.30+i/6)%1,d=100+v*310
     const x=10+.48*d
     c.globalAlpha=Math.sin(v*Math.PI)*(.25+.55*boost)
     poly([[x,d],[x+2,d],[x+13,d+17],[x+13,d+24]],neonColor)
    }
    for(let i=0;i<5;i++){
     const v=(roadBeat*.47+i*.213)%1
     const x=66+i*17+v*48,y=289+v*217
     c.globalAlpha=boost*.63*Math.sin(v*Math.PI)
     poly([[x,y],[x+12,y+54],[x+15,y+54]],i%2?'#b4ffff':neonColor)
    }
   }
   c.globalAlpha=1
   // Painted lanes and recessed lights at the road edge only.
   for(let j=0;j<2;j++){
    const x=198+j*7
    poly([[9,0],[10,0],[x+2,464],[x,464]],'#45447a')
   }
   for(let i=0;i<10;i++){
    const f=((i+(fx?roadBeat*.52:0))%10)/10
    const a=464*f*f,b=464*(f+.044)**2
    const x=10+.494*a,y=10+.494*b
    c.globalAlpha=smooth((a-98)/46)*(fx ? .38+.15*(1+Math.cos(beat*Math.PI*2))*.5+.12*mix:.42)
    poly([[x-1,a],[x+1,a],[y+2,b],[y-2,b]],'#78ffff')
   }
   if(fx){
    // Etched side circuits. Their inner edge stays at least 64 units from centre.
    c.lineJoin='round'
    for(let i=0;i<3;i++){
     const y=159+i*100,x=67+i*38
     const points=[[x,y],[x+10,y+28],[x+10,y+46],[x+25,y+82]]
     c.globalAlpha=.46;c.lineWidth=1.2;c.strokeStyle='#5a64ac';c.beginPath()
     for(const pt of points)c.lineTo(...pt)
     c.stroke()
     rect(x-1.6,y-1.6,3.2,3.2,'#87bcc4')
     rect(x+23,y+80,4,4,'#87bcc4')
     const v=(beat/4+1-i/3)%1
     if(v<.46){
      const u=v/.46,k=Math.min(2,Math.floor(u*3)),f=u*3-k
      const px=points[k][0]*(1-f)+points[k+1][0]*f,py=points[k][1]*(1-f)+points[k+1][1]*f
      c.globalAlpha=(.44+.2*intensity)*Math.sin(Math.PI*u)
      rect(px-1.6,py-2,3.2,4,'#60fffe')
     }
    }
    // A soft travelling wave along the outer rails during resonance and launch.
    const level=Math.max(mix*.66,intensity*.4,launch)
    if(level>0){
     const u=(beat/2)%1
     const head=94+u*270
     const beam=c.createLinearGradient(0,head-90,0,head+32)
     beam.addColorStop(0,'#30ffff00');beam.addColorStop(.72,'#30ffff99');beam.addColorStop(1,'#30ffff00')
     c.globalAlpha=level*Math.sin(Math.PI*u)
     poly([[56,101],[61.7,101],[244,464],[222,464]],beam)
    }
   }
   c.restore()
  }
 }else{
 if(bg&&bg.width)c.drawImage(bg,0,0,360,640)
 else rect(0,0,360,640,'#9de2ff')
 if(mix>0){
  c.save()
  c.globalAlpha=mix
  if(night&&night.width)c.drawImage(night,0,0,360,640)
  else rect(0,0,360,640,'#21135eab')
  // Stagger the streaks along both edges. The road is drawn over them.
  for(let i=0;i<10;i++){
   const f=(elapsed/beatMs*.31+i*.317)%1
   const x=(i%2?354:112)+45*Math.sin(i*17)-115*f
   const y=15+(i*61)%215+116*f
   c.globalAlpha=mix*Math.sin(Math.PI*f)**2
   poly([[x-2,y-2],[x+61,y-46],[x+2,y+2]],rainbow[(i+2)%6])
   poly([[x-1,y-1],[x+38,y-29],[x+1,y+1]],'#fffef4')
   spark(x,y,5+3*pulse,'#fffada')
  }
  c.restore()
 }
 if(intensity>0){
  // Fans of light sweep the sky behind the road, clear of the arrows.
  c.save()
  const swing=Math.sin(beat*Math.PI/2)*.09
  for(const side of [-1,1]){
   const sky=c.createLinearGradient(180,176,180+side*180,300)
   sky.addColorStop(0,'#fffada');sky.addColorStop(.58,side<0?'#64faff':'#ffb9eb');sky.addColorStop(1,'#ffffff00')
   for(let j=0;j<4;j++){
    const a=.06+j*.27+swing,spread=.024+accent*.062
    c.globalAlpha=intensity*(.28+accent*.45)
    poly([[180,176],[180+side*235,176+235*Math.tan(a-spread)],[180+side*235,176+235*Math.tan(a+spread)]],sky)
   }
   for(let j=0;j<8;j++){
    const f=(beat/2+j*.125)%1
    const x=180+side*(65+f*113),y=186+f*(100+(j*47)%180)
    c.globalAlpha=intensity*Math.sin(f*Math.PI)
    spark(x,y,(3+accent*5)*(1+f),j%2?'#ffdf78':'#95fcff')
    spark(x,y,2+accent*4,'#fffef8')
   }
  }
  c.restore()
 }
 function rail(w,col){poly([[170,176],[190,176],[180+w,640],[180-w,640]],col)}
 const fade=c.createLinearGradient(0,176,0,640)
 fade.addColorStop(0,'#759abb');fade.addColorStop(.18,'#456899');fade.addColorStop(.52,'#394d88');fade.addColorStop(1,'#665ea9')
 rail(254,'#6f63b1');rail(248,'#ffd386');rail(242,'#ffffea');rail(235,'#8b7eda');rail(228,fade)
 if(mix>0){
  c.save()
  c.globalAlpha=mix
  rail(254,'#9452da');rail(249,'#e1fcff');rail(242,'#483581')
  const road=c.createLinearGradient(0,176,0,640)
  road.addColorStop(0,'#5375b3');road.addColorStop(.22,'#363e88');road.addColorStop(.58,'#303571');road.addColorStop(1,'#594693')
  rail(228,road)
  for(const side of [-1,1]){
   for(let i=0;i<6;i++){
    const a=180+side*(4+i),b=180+side*(176+8*i)
    c.globalAlpha=mix*(.39+.08*pulse)
    poly([[a,176],[a+side*1.1,176],[b+side*8.6,640],[b,640]],rainbow[side===1?i:5-i])
   }
   for(let i=0;i<5;i++){
    const q=((elapsed/beatMs+i*1.6)%8/8)**2
    const x=180+side*(6+160*q),y=176+464*q
    c.globalAlpha=mix*Math.sin(Math.PI*q)
    spark(x,y,5+9*q,'#fffdec')
   }
  }
  // An activation wave and a gentler pulse every four beats.
  const wave=(elapsed/beatMs)%4
  if(wave<1){
   c.globalAlpha=mix*(1-wave)*.42
   const z=wave**1.5
   rect(170-222*z,176+464*z,20+444*z,2+5*z,'#fffae4')
  }
  c.restore()
 }
 // Perspective LED housings. All lamps hit together, followed by a travelling crest.
 if(live){
  c.save()
  const tones=['#62f9ff','#ff9adf','#ffe177','#9fffd8']
  const hue=tones[Math.floor(beat/4)%4]
  const chase=phase*(1+.18*intensity)
  for(const side of [-1,1]){
   c.save();c.translate(180,176);c.scale(side,1)
   const glow=c.createLinearGradient(0,0,180,-94)
   glow.addColorStop(0,'#ffffff00');glow.addColorStop(.08,hue);glow.addColorStop(.24,'#ffffff00')
   c.globalAlpha=outro*(.08+.2*intensity)+accent*(.28+.3*intensity)
   rect(0,0,180,334,glow)
   for(let j=0;j<13;j++){
    const u=j/13,v=(j+.78)/13
    const y=28+298*u**1.55,b=28+298*v**1.55
    const x=10+.512*y,z=10+.512*b,w=1.6+.015*y
    const crest=Math.max(0,1-Math.abs(u-chase)/(.13+.08*intensity))
    const echo=Math.max(0,1-Math.abs(u-chase+.55)/.12)*intensity
    const light=Math.min(1,accent*1.25+outro*(crest+.7*echo))
    const strip=(width,col)=>poly([[x-width,y],[x+width,y],[z+width,b],[z-width,b]],col)
    c.globalAlpha=.78;strip(w+1.4,'#493980')
    c.globalAlpha=.36+.64*light;strip(w,intensity>.5?hue:mix>.5?'#7ffbff':'#ffcb64')
    c.globalAlpha=light;strip(w*.6,'#fffff0')
    if(light>.25){
     c.globalAlpha=light*(.10+.10*intensity);strip(w*2.15,hue)
     c.globalAlpha=light
     if(j%3===1||crest>.72)spark((x+z)/2,(y+b)/2,w*(1.15+light+intensity),'#fffdec')
    }
   }
   c.restore()
  }
  c.restore()
 }
 // Perspective streaks confined to the margins, with a break at the hit line.
 if(intensity>0){
  c.save()
  const boost=intensity*(camera ? .72 : .32)*(1-.68*charge)
  for(const side of [-1,1]){
   c.save();c.translate(180,176);c.scale(side,1)
   for(let j=0;j<20;j++){
    const near=j>=8
    const f=(roadBeat*(.34+.035*(j%4))+j*.618+(side>0?.13:0))%1
    const slope=near?.185+.026*(j%11):.58+.061*(j%7)
    const start=near?278:Math.max(100,68/slope)
    const end=near?510:Math.min(221,205/slope)
    const d=start+(end-start)*f*f
    const tail=Math.max(start,d-(near?100:64)*(.55+.45*f)*(.8+.34*accent))
    const w=(.65+f*1.6)*(j%3===0?1.32:.78)
    const x=d*slope,y=tail*slope
    const a=boost*smooth(f*3)*smooth((1-f)*6)*(.62+.31*accent)
    c.globalAlpha=a
    poly([[y,tail],[x-w,d],[x+w,d]],j%3===0?'#fff5a9':j%3===1?'#8efaff':'#ffffff')
    if(j%3===0){
     c.globalAlpha=a*.85
     poly([[y+5,tail],[x+4,d],[x+6,d]],'#fff')
    }
   }
   c.restore()
  }
  c.restore()
 }
 // The clouds land on the kick and spring back, independent of note density.
 if(live||power){
  const downbeat=bar<1?1.35:1
  const kick=Math.exp(-phase*7)*downbeat*(1+.32*intensity)
  const hop=Math.sin(Math.PI*phase)*Math.exp(-phase*1.6)
  const squash=kick-.28*hop
  for(const side of [-1,1]){
   const x=180+side*(128+(5+6*intensity)*Math.sin(beat*Math.PI/4)),y=249-(24+23*intensity)*hop+4*Math.sin(beat*Math.PI/2)
   c.save();c.translate(Math.round(x),Math.round(y))
   c.scale(side*(1+.085*squash),1-.16*squash)
   // Stepped cloud silhouette and a lavender underside.
   function puff(p,dy,col){
    rect(-32-p,-15+dy-p,64+2*p,12+2*p,col)
    rect(-28-p,-20+dy-p,56+2*p,20+2*p,col)
    rect(-24-p,-24+dy-p,14+2*p,10+2*p,col)
    rect(12-p,-23+dy-p,10+2*p,10+2*p,col)
    rect(-14-p,-29+dy-p,28+2*p,13+2*p,col)
    rect(-10-p,-33+dy-p,20+2*p,8+2*p,col)
    rect(-6-p,-35+dy-p,12+2*p,6+2*p,col)
   }
   puff(2,1,mix>.5?'#6462bd':'#8275ba')
   puff(0,0,mix>.5?'#b6a1ff':'#bcdcff')
   puff(-1,-4,mix>.5?'#e7eaff':'#fffdf3')
   for(const k of [-1,1]){
    rect(13*k-4,-13,8,4,'#ff9bb9')
    if(phase<.11){
     rect(8*k-3,-17,6,2,'#483974');rect(8*k-1,-19,3,2,'#483974')
    }else rect(8*k-2,-19,4,6,'#483974')
   }
   rect(-2,-12,4,2,'#603e81')
   c.restore()
   const r=5+6*kick
   spark(x+side*25,y-35,r+2,'#a56eb0');spark(x+side*25,y-35,r,'#ffe891')
   spark(x+side*25,y-35,r*.52,'#fff')
   if(phase<.34){
    c.save();c.globalAlpha=1-phase/.34
    for(const k of [-1,1])spark(x+k*(28+phase*38),y+1+phase*13,5*downbeat,'#fffde0')
    c.restore()
   }
  }
 }
 for(let i=0;i<10;i++){
  let u=((roadBeat+i)%10/10)**2,y=176+464*u,w=10+218*u
  if(!live||y>454)rect(180-w,y,w*2,1+2*u,'#ffffff65')
  for(let side of [-1,1]){
   let x=180+side*(w+10*u)
   if(!live){spark(x,y,2+13*u,'#ffb152');spark(x,y,1+9*u,'#fffbe2')}
   if(i%2===0&&(!live||w>85))spark(180+side*w*.76,y,2+5*u,'#fff7ff91')
  }
 }
 for(let i=0;i<(live?4:18);i++)spark((i*131+beat*4)%360,120+(i*71+beat*7)%510,2+2*Math.sin(i+beat),'#fffef2')
 }
 // End the world transform before drawing any gameplay or HUD coordinates.
 c.restore()
 const air=trip&&live?trip.lift(t):0,still=urban?!cityFX:!camera
 if(air)trip.sky(c,t,air,urban,still)
 function banner(str,x,y,size,color='#fff'){
  if(urban){text(str,x,y+1,size,'#0e2031');text(str,x,y,size,color==='#fff5b4'||color==='#fff19a'?'#ff8fd4':'#e2f6ff');return}
  c.font='900 '+size+'px sans-serif';c.textAlign='center';c.lineWidth=4;c.lineJoin='round';c.strokeStyle='#463877';c.strokeText(str,x,y);c.fillStyle=color;c.fillText(str,x,y)
 }
 if(trip&&panel==='result'){trip.result(c,{text,box,rect,run});return}
 if(!trip&&(!battle||!live))banner(battle?'夜翼挑战':hunt&&panel?'星轨寻宝':power?'✦ 星光共鸣 ✦':chart.insomnia?chart.title:hard?(chart.bpm===110?'晴空小步 · 困难':'霓虹跃迁 · 困难'):chart.bpm===128?'霓虹跃迁':'晴空小步',180,47,22,'#fff5c9')
 function box(x,y,w,h,fill,border='#fff3cf'){
  if(urban){
   const active=fill==='#a53766'||fill==='#834986'||fill==='#90508c'
   fill=active?'#351037':'#0d1030';border=active?pink:'#306f92'
   if(y===440||y===55||x===233)border=power?pink:cyan
  }
  rect(x+4,y,w-8,h,border);rect(x,y+4,w,h-8,border)
  rect(x+5,y+2,w-10,h-4,fill);rect(x+2,y+5,w-4,h-10,fill)
 }
 if(hunt&&live){
  const h=hunt,accent=urban?cyan:'#ffdf77',ink=urban?'#111436':'#47356d'
  const dt=Math.max(0,Math.min(200,t-h.stamp));h.stamp=t
  const tx=180+(h.lane-1)*100
  h.x+=(tx-h.x)*(1-Math.exp(-dt/42))
  box(16,20,328,95,'#47356d')
  banner('星轨寻宝',74,50,19)
  banner('背包 '+run.total+'   ·   宝箱 '+h.sets,243,50,15)
  banner('同类三连 +4',85,84,14,'#fff19a')
  for(let k=0;k<3;k++){
   let x=186+k*43
   c.fillStyle=k<h.streak?accent:'#77739b';c.beginPath();c.arc(x,78,17,0,Math.PI*2);c.fill()
   if(k<h.streak){c.save();c.translate(x,78);c.scale(.54,.54);notes.icon(c,h.kind,0,0);c.restore()}
  }
  rect(34,103,292,3,'#635c89');rect(34,103,292*Math.min(1,beat/32),3,accent)
  banner(beat<4?'左右拖动选道 · 接住喜欢的那一列':'金标双份   ·   连收三个同款开宝箱',180,148,15)
  function laneX(l,u){return 180+(l-1)*(29+71*u)}
  for(let l=0;l<3;l++){
   const x=laneX(l,1),top=laneX(l,0)
   c.globalAlpha=h.lane===l ? .22 : .09
   poly([[top-8,192],[top+8,192],[x+36,510],[x-36,510]],h.lane===l?accent:'#fff')
   c.globalAlpha=1
   c.strokeStyle=h.lane===l?accent:'#a6a4c4';c.lineWidth=h.lane===l?5:2
   c.beginPath();c.ellipse(x,494,38,10,0,0,Math.PI*2);c.stroke()
  }
  for(let i=Math.min(index+3,h.rows.length-1);i>=index;i--){
   const row=h.rows[i],u=1-(row.time-t)/(beatMs*5)
   if(u<0)continue
   for(const p of row.items){
    const y=192+302*u,x=laneX(p.lane,u)
    c.save();c.translate(x,y);const scale=.45+.55*u;c.scale(scale,scale)
    c.fillStyle=ink;c.strokeStyle=p.n===2?'#ffcd56':accent;c.lineWidth=3
    c.beginPath();c.arc(0,0,31,0,Math.PI*2);c.fill();c.stroke()
    notes.icon(c,p.id,0,0)
    if(p.n===2){rect(10,-36,30,17,'#ffde81');text('×2',25,-23,14,'#332147')}
    c.restore()
   }
  }
  cat.pace(.86,beat,0,0);cat.draw(c,h.x,594,t,1,false,urban,urban&&cityFX)
  const age=t-h.at
  if(age>=0&&age<550&&h.msg){
   banner(h.msg,180,185,18,'#fff19a')
   if(h.kind>=0)for(let k=0;k<6;k++){
    const a=k*Math.PI/3,r=26+age*.09
    spark(h.x+Math.cos(a)*r,525+Math.sin(a)*r,9*(1-age/550),accent)
   }
  }
  for(let l=0;l<3;l++)banner(['左','中','右'][l],80+100*l,622,16,h.lane===l?'#fff19a':'#fff')
  return
 }
 if(trip&&live){
  trip.draw(c,t,{text,box,rect,cat,urban,quiet:urban&&!cityFX,run})
 }else if(battle&&live){
  if(battle.b.mode==='pick'){battle.overlay(c,box,text,rect);return}
  battle.hud(c,t,box,text,rect,urban&&!cityFX,run)
 }else if(urban&&(live||power)){
  box(29,55,302,55,'#15293d')
  text(live?(auto?'演示  ':'')+'背包  '+run.total:'共鸣预览',90,77,13,'#dcfcff')
  text(live?run.score+' 分':'双倍得分',253,77,14,'#dcfcff')
  for(let i=0;i<16;i++){
   rect(44+i*10,90,8,7,'#272353')
   const fill=Math.max(0,Math.min(1,ratio*16-i))
   if(fill)rect(44+i*10,90,8*fill,7,power?pink:cyan)
  }
  text(power?'共鸣 ×2 · '+Math.ceil(remaining/beatMs)+'拍':'星光 '+run.energy+'%',264,99,13,power?'#ff8bcd':cyan)
  if(live)rect(34,108,292*index/chart.notes.length,2,'#9b95ff')
 }else if(live||power){
  box(29,54,302,56,power?'#5e3989':'#3e346d',power?'#ffe37a':'#bfefff')
  banner(live?(auto?'演示  ':'')+'背包  '+run.total:'共鸣预览',90,76,13)
  banner(live?run.score+' 分':'双倍得分',255,76,14,'#ffed9d')
  rect(44,91,162,9,'#271f50')
  const width=Math.floor(160*ratio)
  if(power){
   for(let i=0;i<6;i++)rect(45+width*i/6,92,width/6,7,rainbow[i])
  }else rect(45,92,width,7,'#ffda5e')
  for(let i=1;i<4;i++)rect(44+40*i,91,2,9,'#413569')
  spark(45+width,95,5+pulse*3,'#fff8be')
  banner(power?'共鸣 ×2 · '+Math.ceil(remaining/beatMs)+'拍':'星光 '+run.energy+'%',267,100,13,'#fff1a2')
  if(live){rect(44,113,272,3,'#443171');rect(44,113,272*index/chart.notes.length,3,'#fff5c2')}
 }
 if(!live&&!panel&&!power){
  box(16,179,202,42,'#514080')
  banner(chart.insomnia?(chart.audio==='pulse.mp3'?'切歌 · Insomnia 鼓点':chart.audio==='sample'?'切歌 · Insomnia 试听':'切歌 · Insomnia 原曲'):'切歌  ·  '+(chart.bpm===128?'霓虹跃迁':'晴空小步')+'  '+chart.bpm,117,205,15,'#fff6b8')
  box(224,179,120,42,hard?'#a53766':'#514080')
  banner(chart.insomnia?(hard?'困难  ':'普通  ')+chart.notes.length:chart.bpm===128?(hard?'困难  144  ⇄':'普通  89  ⇄'):(hard?'困难  ':'普通  ')+chart.notes.length,284,205,15,'#fff5b4')
  box(27,355,146,38,'#564080')
  box(187,355,146,38,'#834986')
  banner('我的背包',100,380,15)
  banner(power?'结束预览':'星光共鸣预览',260,380,15,'#fff19a')
 }
 if(!live&&!power&&!panel){banner(multi?'左右换轨  ·  上下原轨  ·  双箭头任选':'云团  ·  经典单轨',180,73,12);box(43,85,84,28,'#514080');box(233,85,84,28,'#514080');banner('自动演示',85,106,14);banner('手动试拍',275,106,14)}
 if(!live&&!panel&&!power){
  if(t-last>430){
   box(12,133,104,28,'#514080')
   banner(nativeMotor||webMotor?(vibration?'震动 · 开':'震动 · 关'):'震动不可用',64,152,13)
   box(244,133,104,28,'#514080')
   if(urban)banner(cityFX?'特效 · 夜航':'特效 · 极简',296,152,13)
   else banner(camera?'镜头律动 · 开':'镜头律动 · 关',296,152,13)
  }
  box(129,84,102,31,'#643e87')
  banner('节奏校准',180,105,14)
 }
 if(!live&&!panel&&!power){
  box(10,440,94,38,'#514080')
  banner(urban?'‹ 夜航 07 ›':'‹ 云端 ›',57,464,13)
  box(111,440,119,38,'#a53766')
  banner('夜翼 Boss 战',170,464,14,'#fff19a')
  box(237,440,113,38,'#514080')
  banner('星轨寻宝',293,464,14)
 }
 const lineY=422
 const tri=multi&&live
 // Let the visual cue move on while late touch samples are still being
 // resolved. A fork stays visible until its choice is actually committed.
 const currentNote=chart.notes[index]
 const expired=tri&&currentNote&&touch&&!rails.open(index)&&
  t>currentNote.time+windowMs+Math.max(0,bias[turnHeld()?1:0])
 const cue=expired?index+1:index
 const railUI=tri?{urban,trip,air,line:lineY,notes,colors:urban?cityTones:tones,quiet:urban&&!cityFX,
   marked:battle&&battle.b.hp&&battle.marked,text,linked:links,traceAt:trace.at,delta,age:t-last,
   route:links[cue]}:null
 if(tri){rails.draw(c,t,cue,railUI,false)}else{
 if(urban){
  rect(32,419,296,6,'#183145');rect(32,420.5,296,3,'#61f9f0')
  for(const x of [32,328])poly([[x-5,422],[x,415],[x+5,422],[x,429]],'#61f9f0')
 }else{
 rect(30,lineY-6,300,12,'#514080');rect(30,lineY-4,300,8,'#ef9c60');rect(30,lineY-2,300,4,'#fffedd')
 for(let x of [30,330]){
  spark(x,lineY,23,'#473476');spark(x,lineY,19,'#ffbf47');spark(x,lineY,11+pulse*5+accent*4,'#ffffed')
 }
 }
 if(live){
  const next=chart.notes[index]
  if(next){
   const q=(next.time-t)/(hard&&index>0?Math.min(beatMs,next.time-chart.notes[index-1].time):beatMs)
   if(!links[index]&&q>=0&&q<1){
    const tint=colors[names.indexOf(next.direction)]
    for(const side of [-1,1]){
     const x=180+side*(48+96*q)
     if(urban)rect(x-1.5,416,3,12,'#a2faff')
     else{spark(x,lineY,13,tint);spark(x,lineY,7,'#fff')}
    }
   }
  }
  if(!links[index]&&t-trace.at>350&&delta!==null&&Math.abs(delta)>35&&t-last>=0&&t-last<410&&!auto)
    banner(delta===0?'正中':(delta>0?'晚 ':'早 ')+Math.abs(delta)+' ms',180,473,14)
 }
 const active=chart.notes[index],following=chart.notes[index+1]
 const overdue=live&&!auto&&following&&following.time-active.time<300?smooth((t-active.time-38)/77):0
 // The rail shares the exact note projection. Its moving endpoint marks the turn.
 if(live&&hard){
  const rail=urban?'#69fff1':'#fff79f',outline=urban?'#10213b':'#443878'
  const pos=i=>lineY+238*(t-chart.notes[i].time)/chart.previewMs
  const group=links[index]
  c.save();c.lineCap='round';c.lineJoin='round'
  function segment(a,b,x=126){
   for(const w of [7,3]){
    c.strokeStyle=w===7?outline:rail;c.lineWidth=w
    c.beginPath();c.moveTo(x,a);c.lineTo(x,b);c.stroke()
   }
  }
  for(let i=index;i<chart.notes.length&&pos(i)>=lineY-238;i++){
   const g=links[i];if(!g)continue
   const y=pos(i)
   c.globalAlpha=smooth((y-lineY+238)/32)*(i<=index+1?1:.64)
   if(i>index&&i>g.start)segment(pos(i-1),y)
   if(i===index&&i>g.start&&trace.count&&y<lineY)segment(lineY,y)
   for(const r of [7,4.5]){
    c.fillStyle=r===7?outline:rail;c.beginPath();c.arc(126,y,r,0,Math.PI*2);c.fill()
   }
  }
  c.globalAlpha=1
  if(group&&active.time-t<510){
   const q=Math.min(1,Math.max(0,(active.time-t)/234))
   for(const side of [-1,1]){
    const x=180+side*(45+25*q)
    for(const pad of [3,0]){
     const w=8+pad
     poly([[x-side*pad,lineY],[x+side*w,lineY-w],[x+side*w,lineY+w]],pad?outline:rail)
    }
   }
  }
  // Music drives the guide even when the player anticipates, misses or releases.
  const k=routes.findIndex(r=>t>=r.first-1150&&t<r.last+200)
  if(k>=0){
   const route=routes[k],next=routes[k+1],{steps,points,first,last}=route
   const near=next&&next.first-last<740
   const count=steps.length,preview=t<first
   let j=0
   while(j+1<count&&t>=steps[j+1].time)j++
   const age=t-steps[j].time
   const span=j+1<count?steps[j+1].time-steps[j].time:180
   const f=Math.max(0,Math.min(1,age/span))
   const glow=preview?0:1-smooth(age/130)
   const light=urban?'#60fff1':'#ffe686',dim=urban?'#7895b2':'#adabd9'
   c.save();c.translate(65,332)
   const alpha=smooth((t-first+1150)/108)*(near?1:1-smooth((t-last-125)/75))
   c.globalAlpha=alpha
   c.fillStyle=urban?'rgba(9,15,45,.96)':'rgba(55,46,99,.96)'
   c.beginPath();c.moveTo(-36,-73);c.lineTo(36,-73);c.quadraticCurveTo(51,-73,51,-58)
   c.lineTo(51,58);c.quadraticCurveTo(51,73,36,73);c.lineTo(-36,73)
   c.quadraticCurveTo(-51,73,-51,58);c.lineTo(-51,-58);c.quadraticCurveTo(-51,-73,-36,-73);c.fill()
   text(route.title,0,-49,17,'#fff')
   function dot(x,y,r,col){
    c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
   }
   function edge(i,hot){
    const [x,y]=points[i],[X,Y]=points[i+1]
    c.save();c.translate(x,y);c.rotate(Math.atan2(Y-y,X-x))
    c.lineWidth=hot?5:3;c.strokeStyle=hot?light:dim
    c.beginPath();c.moveTo(0,0);c.lineTo(62,0);c.stroke()
    c.beginPath();c.moveTo(26,-6);c.lineTo(34,0);c.lineTo(26,6);c.stroke()
    c.restore()
   }
   for(let h=0;h<Math.min(4,count);h++)edge(h,false)
   edge(j,true)
   const [x,y]=points[j],[X,Y]=points[j+1]
   const [dx,dy]=[(X-x)/62,(Y-y)/62]
   c.save();c.rotate(Math.atan2(dy,dx));c.strokeStyle='#fff';c.lineWidth=5
   c.beginPath();c.moveTo(-11,0);c.lineTo(11,0);c.moveTo(2,-9);c.lineTo(11,0);c.lineTo(2,9);c.stroke();c.restore()
   if(preview&&first-t<beatMs){
    c.strokeStyle=light;c.lineWidth=2
    c.beginPath();c.arc(x,y,7+9*(first-t)/beatMs,0,Math.PI*2);c.stroke()
   }
   if(!preview&&j+1<count){
    c.strokeStyle=light;c.lineWidth=2
    c.beginPath();c.arc(X,Y,6+6*(1-f),0,Math.PI*2);c.stroke()
   }
   dot(x,y,7+glow*4,light);dot(x,y,4+glow*2,'#192448')
   dot(x+(X-x)*f,y+(Y-y)*f,4.7,'#fff')
   for(let h=0;h<count;h++)dot((h-(count-1)/2)*10,47,2.8,h<=j&&!preview?light:dim)
   const soon=near&&next.first-t<1050
   const arrows={UP:'↑',DOWN:'↓',LEFT:'←',RIGHT:'→'}
   const caption=soon?'接'+next.title+' '+arrows[next.steps[0].direction]:
    preview?'起手 '+arrows[steps[0].direction]+' · '+count+' 拍':(j+1)+' / '+count
   text(caption,0,65,12,soon?light:'#fff')
   c.restore()
  }
  if(t>=trace.at&&t-trace.at<350){
   c.globalAlpha=1-smooth((t-trace.at-145)/205)
   banner('连滑完成',180,464,15,rail)
  }
  c.restore()
 }
 if(live)for(let i=chart.notes.length-1;i>=index;i--){
 const n=chart.notes[i],u=1-(n.time-t)/(chart.previewMs||2000);if(u<0)continue
 const size=.77+.23*Math.min(1,u),y=lineY+238*(u-1),id=names.indexOf(n.direction)
 // Promote the first unresolved note only. Blend from the previous rank
 // after hits and misses, completing early when a late swipe leaves little time.
 const rank=i-index
 const handoff=index===0?1:Math.max(smooth((t-last)/76),smooth(1-(chart.notes[index].time-t)/155))
 const focus=rank===0?handoff*(1-overdue):rank===1?overdue*.4:0
 const tier=r=>r===0?1:r===1 ? .79 : r===2 ? (urban ? .68 : .62) : (urban ? .58 : .49)
 const opacity=links[index]&&links[i]&&links[i].start===links[index].start&&rank===1 ? .93:tier(rank+1)+(tier(rank)-tier(rank+1))*handoff
 c.globalAlpha=opacity*smooth(u/.12)*(rank===0?1-.68*overdue:rank===1?1+.1*overdue:1)
 if(battle&&battle.b.hp&&battle.marked[i]){
  spark(238,y,12,'#462d5e');spark(238,y,8,'#ffde84')
 }
 if(notes)notes.draw(c,id,180,y,size,urban?cityTones[id]:tones[id],focus,urban&&live&&!cityFX)
 c.globalAlpha=1
 }
 }
 if(!live&&notes&&!power){
  box(17,235,326,111,'#665298','#45336b')
  banner('‹   '+notes.title+'   ›',180,256,15,'#ffefab')
  for(let id=1;id<=4;id++)notes.draw(c,id,66+(id-1)*76,282,.76,urban?cityTones[id]:tones[id])
  box(23,307,154,34,multi?'#a53766':'#514080')
  box(183,307,154,34,!multi?'#a53766':'#514080')
  banner((multi?'●  ':'')+'三轨分岔',100,329,14)
  banner((!multi?'●  ':'')+'经典单轨',260,329,14)
 }
 const cycle=beat+.5*(rushes.length===2?distance(first)+distance(second):runDistance)
 cat.pace(intensity,cycle,charge,launch)
 const age=battle&&battle.b.mode==='ready'?999:t-last,p=age/(live&&hit===5?125:430),pose=cat.pose(t),plus=grade==='PERFECT+',perfect=plus||grade==='PERFECT'
 const hitX=tri?180+95*rails.row(index-1):180
 if((urban||battle&&live)&&p>=0&&p<1){
  c.save()
  c.globalAlpha=Math.min(1,(1-p)*3)
  c.lineWidth=4;c.font='bold 18px sans-serif';c.textAlign='center';c.strokeStyle='#100c30';c.strokeText(grade||label[hit],180,battle&&live?158:141)
  text(grade||label[hit],180,battle&&live?158:141,18,plus?'#ff94d8':perfect?'#6afff8':'#b0c2d2')
  if(cityFX&&live&&perfect&&age<210){
   const f=age/210
   c.globalAlpha=.68*(1-f*f)
   for(const side of [-1,1]){
    const x=hitX+side*(52+86*(1-(1-f)**2))
    rect(x-6,421,12,2,'#bcdfdf')
    for(const k of [-1,1]){
     rect(x-1,421+k*5,2,2,'#18f4ff')
     if(plus)rect(x-9*side-1,421+k*5,2,2,'#18f4ff')
    }
   }
  }else if(!cityFX&&perfect&&age<150){
   c.globalAlpha=.7*(1-age/150)
   for(const side of [-1,1])rect(hitX+side*(52+age*.24)-9,420,18,4,'#c9e6de')
  }
  c.restore()
 }else if(p>=0&&p<1&&perfect){
  const ink=colors[hit],gold=plus?'#ffb537':'#ffdc6a',white='#fffdec'
  const dx=[0,0,0,-1,1][hit],dy=[0,-1,1,0,0][hit]
  const ease=z=>1-(1-Math.min(z,1))**3
  // Keep the middle of the incoming lane clear, even on a late hit.
  c.save()
  if(live&&age<145){
   const f=age/145
   c.globalAlpha=(1-f)**1.4
   for(const side of [-1,1]){
    const x=hitX+side*(61+67*ease(f))
    spark(x,422,13-5*f,gold);spark(x,422,8-4*f,white)
    if(plus)spark(x+side*9,410-7*f,5,ink)
   }
  }else if(!live&&age<155){
   const q=age/155,spread=ease(q),flash=Math.max(0,1-age/68)
   c.globalAlpha=1-q
   for(const side of [-1,1]){
    const x=180+side*(18+132*spread)
    rect(x-14,416,28,12,ink);rect(x-10,419,20,6,white)
    spark(x,422,12+9*flash,gold);spark(x,422,8+6*flash,white)
   }
   // Sharp, short facets radiate into the margins of the lane.
   if(age<100){
    const f=age/100
    c.globalAlpha=1-f*f
    for(const side of [-1,1])for(let i=0;i<(plus?3:2);i++){
     const inner=18+spread*54,outer=inner+(1-f)*[72,50,37][i]
     const slope=[-.27,.34,-.51][i]
     const y=422+slope*inner
     poly([[180+side*inner,y-5],[180+side*outer,422+slope*outer],[180+side*inner,y+5]],i?gold:ink)
     poly([[180+side*inner,y-2],[180+side*outer,422+slope*outer],[180+side*inner,y+2]],white)
    }
   }
   c.globalAlpha=flash
   rect(45,418,270,8,white)
   spark(180,422,23,gold);spark(180,422,17,white)
   c.globalAlpha=(1-q)**1.4
   for(let i=0;i<(plus?2:1);i++){
    c.beginPath();c.ellipse(180,422,24+spread*(114-i*28),4+spread*(22-i*7),0,0,Math.PI*2)
    c.strokeStyle=i?gold:white;c.lineWidth=3-2*q;c.stroke()
   }
   for(let i=0;i<(plus?8:5);i++){
    const sign=i%2?-1:1,range=(i*17%23)/23
    const h=12+spread*(33+48*range)
    const x=180+sign*h+dx*spread*55
    let y=422+spread*((i*13%43)-21+dy*(14+range*27))+q*q*10
    if(Math.abs(x-180)<46)y=Math.max(415,y)
    const size=(1-q)*(6+range*8)
    c.globalAlpha=Math.min(1,(1-q)*2)
    if(i%3===0){spark(x,y,size*1.6,gold);spark(x,y,size,white)}
    else{
     c.save();c.translate(x,y);c.rotate(sign*(spread*3+i))
     poly([[0,-size],[size*.56,0],[0,size],[-size*.56,0]],i%2?ink:gold)
     poly([[0,-size],[size*.56,0],[0,size*.34]],white)
     c.restore()
    }
   }
  }
  c.restore()
  c.save()
  const zoom=live?1+.055*(1-ease(age/115)):.94+.25*ease(age/33)-.19*ease(Math.max(0,age-33)/82)
  c.translate(180,145-11*p);c.scale(zoom,zoom)
  c.globalAlpha=Math.min(1,(1-p)*4)
  const size=live?21:plus?26:24
  banner(grade,0,2,size,'#dc792d')
  const fill=c.createLinearGradient(0,-22,0,0)
  fill.addColorStop(0,white);fill.addColorStop(.46,'#fffaaf');fill.addColorStop(1,gold)
  banner(grade,0,0,size,fill)
  for(const side of [-1,1]){
   const x=side*(plus?93:79)
   spark(x,-10,10+3*Math.sin(age*.025),gold);spark(x,-10,6,white)
   if(plus)spark(x+side*9,-18,4,white)
  }
  c.restore()
 }else if(p>=0&&p<1){
  if(live&&hit===5){c.save();c.globalAlpha=1-p;banner('MISS',180,145,15,'#efe8ff');c.restore()}
  else banner(grade||label[hit],180,146-15*p,21,'#fff4b6')
  if(live&&hit!==5&&p<.45){
   c.globalAlpha=1-p/.45
   for(let i=0;i<8;i++)spark(180+(i%2?1:-1)*(18+140*p),422+(i%4-2)*15*p,6,colors[hit])
   c.globalAlpha=1
  }
 }
 if(air<.12){
 if(urban){
  if(cityFX&&(live||power)){
   c.save()
   const x=180+pose.x,y=579+pose.y
   const level=Math.max(mix,intensity*.80,launch)
   if(level>0){
    const trail=c.createLinearGradient(0,y,0,643)
    trail.addColorStop(0,'#17fff3');trail.addColorStop(1,'#00c8fb00')
    for(const side of [-1,1]){
     const a=x+side*12,b=180+pose.x*.58+side*34
     const rail=c.createLinearGradient(0,y,0,660)
     rail.addColorStop(0,side<0?pink:cyan);rail.addColorStop(1,side<0?'#ff319900':'#20f4ff00')
     c.globalAlpha=.48*level
     poly([[a-6,y],[a+6,y],[b+9,643],[b-9,643]],rail)
     c.globalAlpha=level*.83
     poly([[a-1.5,y],[a+1.5,y],[b+1,643],[b-1,643]],rail)
    }
   }
   if(charge>0||burst){
    const v=burst?Math.min(1,dropMs/320):0
    const radius=burst?26+134*(1-(1-v)**3):112-86*charge
    c.globalAlpha=burst ? .9*(1-v):.8*charge
    c.strokeStyle=pink;c.lineWidth=2.5
    c.beginPath();c.ellipse(x,593,radius,6+radius*.17,0,0,Math.PI*2);c.stroke()
    for(let i=0;i<12;i++){
     const a=i*Math.PI/6,dx=Math.cos(a),dy=Math.sin(a)*.45
     const h=radius+6+(i%3)*6
     rect(x+dx*h-2,584+dy*h-2,4,4,i%2?cyan:'#ff83c5')
     if(burst)poly([[x+dx*radius,584+dy*radius-3],[x+dx*(h+29),584+dy*(h+29)],[x+dx*radius,584+dy*radius+3]],i%2?pink:cyan)
    }
   }
   // Thin projected landing arcs. Keep the centre clear of extra symbols.
   if(charge>0||burst||power){
    const release=burst?smooth(dropMs/320):0
    const radius=36-12*charge+53*release
    c.strokeStyle='#74ffee';c.lineWidth=1.6
    c.globalAlpha=Math.max(.31*mix,.65*charge,burst ? .68*(1-release):0)
    for(let i=0;i<4;i++){
     const a=i*Math.PI/2+beat*.35
     c.beginPath();c.ellipse(x,594,radius,radius*.21,0,a,a+1.12);c.stroke()
    }
   }
   c.restore()
  }
 }else if(power){
  c.save()
  const strength=Math.min(1,remaining/220,(duration-remaining)/120)
  // Two time-based followers bend the ribbon through a dodge without snapping.
  const dt=t-trailTime
  if(dt<0||dt>200){follow=tail=pose.x}
  else {
  follow+=(pose.x-follow)*(1-Math.exp(-dt/60))
  tail+=(follow-tail)*(1-Math.exp(-dt/85))
  }
  trailTime=t
  const origin=576+pose.y,length=654-origin
  const bottom=tail*.86
  const ribbon=(z,edge)=>{
   const m=1-z
   const x=m*m*pose.x+2*m*z*follow+z*z*bottom+z*6*Math.sin(beat*2.7-z*4)
   const span=12+24*z-12*z*z+2*Math.sin(z*3+beat*3)*z
   return [180+x+edge*span,origin+length*z]
  }
  function band(left,right,col,alpha){
   const grad=c.createLinearGradient(0,origin,0,654)
   grad.addColorStop(0,col);grad.addColorStop(.32,col+'ee')
   grad.addColorStop(.69,col+'91');grad.addColorStop(1,col+'00')
   c.globalAlpha=alpha*strength;c.fillStyle=grad;c.beginPath()
   for(let j=0;j<=12;j++)c.lineTo(...ribbon(j/12,left))
   for(let j=12;j>=0;j--)c.lineTo(...ribbon(j/12,right))
   c.closePath();c.fill()
  }
  band(-1.22,1.22,'#c4f6ff',.18)
  for(let i=0;i<6;i++)band(i/3-1,(i+1)/3-.98,rainbow[i],.96)
  for(const side of [-1,1])band(side-.035,side+.035,'#fffada',.87)
  for(let i=0;i<8;i++){
   const z=(i*.137+beat*.59)%1,side=i%2?1:-1
   const [x,y]=ribbon(z,side*(1.12+.22*(i%3)))
   c.globalAlpha=strength*Math.sin(Math.PI*z)
   spark(x,y,2+(i%3)*1.5,i%3?'#fffadb':'#aafcff')
  }
  c.restore()
 }
 // The launch effects are below the judgement area. No full-screen flash.
 if(!urban&&(charge>0||burst)){
  c.save()
  const tint=power?'#71fcff':'#ffce51'
  const ring=(x,y,r,h,w,col)=>{
   c.beginPath();c.ellipse(x,y,r,h,0,0,2*Math.PI)
   c.strokeStyle=col;c.lineWidth=w;c.stroke()
  }
  if(charge>0){
   const x=180+pose.x,y=592
   c.globalAlpha=charge*.94
   ring(x,y,108-77*charge,17-10*charge,4,tint)
   ring(x,y,108-77*charge,17-10*charge,1.8,'#fff')
   for(let j=0;j<12;j++){
    const a=j*Math.PI/6+charge*1.3,r=28+(1-charge)*(80+j%3*25)
    spark(x+r*Math.cos(a),y-13+r*.32*Math.sin(a),3+4*charge,j%2?tint:'#fff')
   }
  }
  if(burst){
   const f=dropMs/320,z=1-(1-f)**3
   c.globalAlpha=(1-f)**1.5
   ring(180,591,29+170*z,7+34*z,7-5*f,tint)
   ring(180,591,29+170*z,7+34*z,3-2*f,'#fff')
   for(const side of [-1,1]){
    for(let i=0;i<8;i++){
     const x=side*(78+(i*37)%95),y=-84+(i*41)%148
     const tail=18+z*79,tip=24+z*136
     const k=tail/170,h=tip/170
     const w=(1-f)*(i%2?4:8)
     c.globalAlpha=1-f*f
     poly([[180+x*k,588+y*k-w],[180+x*h,588+y*h],[180+x*k,588+y*k+w]],i%2?'#fff':tint)
     spark(180+x*h,588+y*h,8*(1-f),i%2?tint:'#fff')
    }
    // Long tapered peripheral rays, outside the chart column.
    for(let i=0;i<4;i++){
     const x=180+side*(91+i*16),y=258+i*22
     c.globalAlpha=(camera?1:.5)*(1-f)**2
     poly([[x,y],[x+side*(30+58*z),y+105],[x+side*(22+58*z),y+100]],i%2?tint:'#fff')
    }
   }
  }
  c.restore()
 }
 // Alternate short ground trails with the paws. Skip airborne and miss poses.
 if(!urban&&intensity>0&&charge<.5&&pose.row!==1&&pose.row!==5){
  c.save()
  for(const side of [-1,1]){
   const f=(cycle+(side<0?.5:0))%1
   const x=180+pose.x+side*16,y=586
   const dx=side*(15+42*f)-pose.x*.34
   c.globalAlpha=intensity*(1-f)*.94
   poly([[x-5,y],[x+5,y],[x+dx,y+34+64*f]],power?'#71faff':'#ffce67')
   poly([[x-2,y],[x+2,y],[x+dx*.87,y+29+55*f]],'#fff')
   for(let k=0;k<3;k++){
    const u=(f+k*.18)%1
    c.globalAlpha=intensity*(1-u)
    spark(x+side*(12+u*(19+8*k)),y+u*52-10*Math.sin(u*Math.PI),6-3*u,k?'#fff':'#ffe076')
   }
  }
  c.restore()
 }
 }
 cat.draw(c,180,594-(tri&&!air?rails.leap(t)*13:0),t,1,power,urban,urban&&cityFX,air,still)
 if(air)trip.convoy(c,t,air,pose,still)
 if(trip&&live)trip.caught(c,t,pose,urban&&!cityFX)
 // Carry the actual collected item to the current pack, including during dodges.
 if(urban&&cityFX&&!panel&&notes&&notes.icon){
  const [x,y]=pickup.anchor(pose)
  for(let i=parcels.length-1;i>=0;i--){
   const item=parcels[i],v=(t-item.time)/290
   if(v>=1){parcels.splice(i,1);continue}
   if(v<0)continue
   const side=item.id===2?-1:item.id===3?1:item.id===0?-1:1
   const path=u=>[item.x+(x-item.x)*smooth(u)+side*64*Math.sin(u*Math.PI),450+(y-450)*u]
   const [px,py]=path(v)
   c.save();c.globalAlpha=.85
   c.beginPath()
   for(let j=0;j<6;j++)c.lineTo(...path(Math.max(0,v-j*.035)))
   c.strokeStyle=side<0?pink:cyan;c.lineWidth=2;c.stroke()
   c.save();c.translate(px,py)
   const size=.47*(1-smooth((v-.58)/.32))
   if(size>0){c.scale(size,size);notes.icon(c,item.id,0,0)}
   c.restore()
   if(v>.66){
    c.globalAlpha=.95*Math.sin(Math.PI*(v-.66)/.34)
    for(const k of [-1,1]){
     rect(x+k*14-1,y-5,2,10,cyan)
     rect(x+k*10-2,y+7,4,2,pink)
    }
   }
   c.restore()
  }
 }
 if(!urban){
 if(live&&!power&&run.energy>=25){
  const [sx,sy]=pickup.anchor(pose)
  c.save();c.globalAlpha=.35+.4*pulse
  spark(sx,sy,6+run.energy*.07,'#fff68c')
  if(run.energy>=75){spark(sx-16,sy-9,4,'#fff');spark(sx+16,sy+6,4,'#fff')}
  c.restore()
 }
 pickup.draw(t,pose)
 if(perfect&&age>=0&&age<125){
  const [x,y]=pickup.anchor(pose)
  const f=1-age/125
  c.save();c.globalAlpha=f
  spark(x,y,plus?23:17,'#ffcb32');spark(x,y,plus?15:11,'#fffde1')
  if(plus)for(let i=0;i<4;i++)spark(x+Math.cos(i*1.57+.4)*(30-20*f),y+Math.sin(i*1.57+.4)*(26-17*f),4,'#fff')
  c.restore()
 }
 }
 if(power&&!live){
  box(117,600,126,34,'#473578')
  banner('结束预览',180,623,14)
 }
 if(tri){
  const status=rails.stats()
  const summary=trip?'夜航救援    ·    '+run.score+' 分':'三星连线 ×'+status.rings+'    ·    分岔达成 '+status.won+'/'+status.choices
  banner(rails.feedback(cue,t,railUI)||summary,180,624,13)
 }else if(!power)banner(!live&&hasHome&&!panel?'‹  返回首页':pose.rig>.5&&pose.row===0?"冲刺":label[pose.row],180,622,14)
 if(battle&&live)battle.effects(c,t,urban&&!cityFX,pickup.anchor(pose),tri)
 if(tri)rails.draw(c,t,cue,railUI,true)
 if(battle&&live&&battle.b.mode==='ready')battle.overlay(c,box,text,rect)
 if(panel){
  const result=panel==='result',counts=result?run.items:bag
  rect(0,0,360,640,'#20164499')
  box(20,146,320,342,'#443675','#ffe8a1')
  banner(result?(battle?(!battle.b.hp?'夜翼已击破':!battle.b.shield?'护盾耗尽':'夜翼逃走了'):auto?'演示结束':'本局收获'):'我的背包',180,188,24,'#ffec92')
  banner((result&&hunt?'寻宝 · ':result&&hard?'困难 · ':'')+(notes?notes.title:'')+'  ·  共 '+counts.reduce((a,b)=>a+b,0)+' 件',180,216,14)
  for(let i=0;i<4;i++){
   const x=72+i*72
   box(x-31,235,62,85,'#645694','#a398d4')
   if(notes)notes.icon(c,i,x,263)
   banner('×'+counts[i],x,306,14)
  }
  if(result){
   banner(run.score+' 分'+(hunt?'  ·  开启 '+hunt.sets+' 个宝箱':hard?'   ·   连滑完成 '+trace.complete+' 组':''),180,355,hard?17:23,'#ffef9e')
   banner(battle?'剩余敌血 '+battle.b.hp+'  ·  反击 '+battle.b.shots+' 次  ·  护盾 '+battle.b.shield:hunt?'同款三连奖励已计入收获':'星光共鸣 '+run.bursts+' 次   ·   额外 +'+run.bonus+' 分',180,381,14)
   if(!auto&&errors.length){
    box(20,484,320,64,'#443675','#ffe8a1')
    banner(precision(),180,509,14)
    if(report)banner(report,180,533,13,'#ffec92')
   }
   banner(multi&&!hunt?'连线 '+rails.stats().rings+' 次 · 分岔 '+rails.stats().won+'/'+rails.stats().choices+' · 额外 +'+rails.stats().extra:auto?'自动演示不计入背包':saved?'已存入本机背包':'无法写入本机，请检查存储空间',180,407,13)
  }else{
   banner('手动完成一首歌，收集物就会入包',180,354,14)
   banner('星光满格后，接下来 16 拍得分翻倍',180,382,14,'#ffea98')
   banner('切换主题可查看另一组收藏',180,407,13)
  }
  box(79,426,202,42,'#90508c')
  banner(result&&hasHome?'返回首页':'返回练习',180,453,16)
 }

}
return {homeAction,inLobby:()=>!!(lobby&&!panel),shortEnd:t=>!!trip&&trip.shortEnd(t),showHome:()=>{hub.home();guide=false;album=false;lobby=hasHome},settings:()=>{hub.home();guide=false;album=false;lobby=false},setMulti,multi:()=>multi,challenge,battleTap,battleState:()=>battle&&battle.b,defeated:()=>battle&&!battle.b.shield,treasure,huntOver:t=>!!hunt&&t>=32*beatMs,learnRun,precision,finish,menu,canStart:t=>t>=previewEnd,stats:()=>({...run,rescue:trip?trip.stats():null,rail:multi?rails.stats():null,linked:trace.complete,longest:trace.best,items:run.items.slice()}),idle:t=>!panel&&t>=previewEnd&&t-last>430,input,trigger,down,move,release,draw,reset,update}
}
if(typeof module!=='undefined')module.exports=scene

// Each pickup keeps its original palette, but follows the current backpack.
function collectionEffects(c){
 const active=[]
 const styles={
  sugar:['#ff6795','#ffbe36','#3aedda','#ce93ff','#fffde3'],
  juice:['#ffae19','#467aff','#ae48ed','#ff5576']
 }
 function add(t,id,grade,kind,offset,lane=0){
  const count={GOOD:2,GREAT:3,PERFECT:4,'PERFECT+':6}[grade]
  if(!count||id<1||id>4)return
  if(active.length>=3)active.shift()
  active.push({t,id,count,juice:kind==='juice',offset,lane})
 }
 function point(v,side,r,X,Y,start,base){
  // A wide arc around the ears, with a quick launch and a narrow landing.
  const s=v*v*(3-2*v),bend=Math.sin(v*Math.PI)
  return [start+(X-start)*s+side*bend*r,base+(Y-base)*s+Math.sin(v*2*Math.PI)*-8]
 }
 function paint(batch,age,X,Y){
  const {count,id,juice,offset}=batch,plus=count===6
  const tint=juice?styles.juice[id-1]:styles.sugar[id%4]
  const start=180+95*batch.lane,base=460
  c.save()
  if(age<178){
   const s=age/178
   c.globalAlpha=1-s
   for(let i=0;i<count;i++){
    const side=i%2?1:-1,d=(i*7%11)/10
    const x=start+side*(16+s*(40+54*d)),y=base+24*s+40*s*s-36*d*Math.sin(Math.PI*s)
    if(y<454&&Math.abs(x-180)<58)continue
    c.save();c.translate(x,y);c.rotate(side*(s*4+d))
    c.fillStyle=juice?tint:styles.sugar[i%5]
    if(juice){
     c.beginPath();c.ellipse(0,0,3,6,0,0,7);c.fill()
     c.fillStyle='#fff8be';c.fillRect(-1,-4,2,3)
    }else c.fillRect(-2,-5,4,10)
    c.restore()
   }
  }
  for(let i=0;i<count;i++){
   const side=i%2?1:-1,n=i>>1
   const v=(age-n*15)/(296+8*(n%3))
   if(v<0||v>=1)continue
   const radius=74+(n*19%43)+(side===1?12:0)-Math.max(0,side*(X-180))*.38
   const color=juice?(n%3===1?'#ffce57':tint):styles.sugar[(i+id)%5]
   const [x,y]=point(v,side,radius,X,Y,start,base)
   const size=(n===0?6:4)*Math.min(1,(1-v)*7)
   if(n===0){
    c.beginPath()
    for(let j=0;j<=6;j++){
     const [a,b]=point(Math.max(0,v-j*.025),side,radius,X,Y,start,base)
     c.lineTo(a,b)
    }
    c.globalAlpha=.60;c.lineWidth=4;c.strokeStyle=color;c.stroke()
    c.lineWidth=1.5;c.strokeStyle='#fffdea';c.stroke()
   }
   c.save();c.translate(x,y);c.rotate(side*(n+v*5));c.globalAlpha=1
   c.fillStyle=color;c.strokeStyle=juice?'#7b326a':'#843a78';c.lineWidth=1.3
   c.beginPath()
   if(juice&&n%3!==1){
    c.moveTo(0,-size*1.65);c.quadraticCurveTo(size*2,size*.8,0,size)
    c.quadraticCurveTo(-size*2,size*.8,0,-size*1.65)
   }else if(juice){
    c.moveTo(-size,-size);c.lineTo(size,-size*.6);c.lineTo(size*.2,size)
   }else if(n===0||n===3){
    for(let j=0;j<10;j++){
     const r=size*(j%2?.65:1.4)
     c.lineTo(r*Math.cos(j*.628),r*Math.sin(j*.628))
    }
   }else c.rect(-size*.67,-size,size*1.34,size*2)
   c.closePath();c.fill();c.stroke()
   c.fillStyle='#fffde4';c.fillRect(-size*.4,-size*.65,size*.48,size*.66)
   c.restore()
  }
  const f=(age-282)/190
  if(f>=0&&f<1){
   const power=Math.sin(Math.PI*Math.sqrt(f))
   c.globalAlpha=power
   c.beginPath();c.ellipse(X,Y,8+f*24,8+f*24,0,0,7)
   c.strokeStyle=plus?'#fff590':tint;c.lineWidth=2;c.stroke()
   c.translate(X,Y)
   const radius=(plus?19:count>=4?15:10)*power
   for(let k=0;k<2;k++){
    c.beginPath()
    for(let j=0;j<10;j++){
     const r=radius*(j%2?.48:1)*(k?.68:1)
     c.lineTo(Math.sin(j*Math.PI/5)*r,-Math.cos(j*Math.PI/5)*r)
    }
    c.fillStyle=k?'#fffef1':'#ffbd25';c.fill()
   }
   if(plus)for(let j=0;j<6;j++){
    c.fillRect(Math.cos(j*1.047)*(18+f*22)-2,Math.sin(j*1.047)*(18+f*22)-2,4,4)
   }
  }
  c.restore()
 }
 function anchor(pose){
  if(pose.rig>.5)return [116+pose.x+pose.packX,488+pose.y+pose.packY]
  const frame=pose.row*8+pose.frame
  return [116+Math.round(pose.x)+anchors[frame][0],488+Math.round(pose.y)+anchors[frame][1]]
 }
 function draw(t,pose){
  const [X,Y]=anchor(pose)
  for(let i=active.length-1;i>=0;i--){
   const age=t-active[i].t
   if(age<0||age>=472)active.splice(i,1)
   else paint(active[i],age,X,Y)
  }
 }
 // Local star centers in cat.png, indexed by animation row and frame.
 const anchors=[[62, 70], [62, 69], [63, 70], [62, 71], [62, 70], [62, 69], [61, 70], [62, 71], [62, 69], [62, 69], [62, 68], [62, 66], [62, 67], [62, 69], [62, 68], [62, 68], [62, 73], [62, 81], [62, 84], [62, 86], [62, 87], [62, 85], [62, 80], [62, 72], [60, 70], [58, 71], [56, 70], [54, 69], [54, 70], [55, 71], [58, 70], [60, 69], [64, 70], [66, 71], [69, 70], [70, 69], [70, 70], [68, 71], [66, 70], [64, 69], [62, 72], [64, 75], [61, 75], [60, 76], [64, 77], [63, 76], [60, 74], [62, 71]]
 return {draw,add,anchor,clear(){active.length=0}}
}
