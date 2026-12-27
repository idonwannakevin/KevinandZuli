// Music encounters observe resolved notes. They never score a gesture themselves.
function createBattle(chart,transport){
 const beat=60000/chart.bpm,notes=chart.notes
 const cuts=chart.difficulty==='hard'?[18047,40547]:chart.bpm===128?[17812,40312]:[17455,39818]
 const stops=cuts.map(time=>time+290)
 const skills=[
  ['脉冲利爪','每次命中额外造成 1 点伤害'],
  ['星核过载','每 3 次 Perfect 反击一次，原为 4 次'],
  ['棱镜护盾','立即增加 4 点护盾'],
  ['荆棘装甲','挡住标记攻击时反弹 5 点伤害'],
  ['月光修复','每次蓄满反击，恢复 1 点护盾'],
  ['雷鸣回响','每次蓄满反击额外造成 6 点伤害'],
  ['疾风连爪','每连续命中 5 次，追加 7 点伤害']
 ]
 const max=Math.round(notes.length*4.25),life=Math.ceil(notes.length*.064)
 const b={hp:max,max,shield:life,charge:0,combo:0,shots:0,phase:0,picked:[],offered:[],mode:'play',at:0,flash:-999,log:'',counter:4}
 const marked=notes.map((n,i)=>{
  const phase=n.time>stops[1]?2:n.time>stops[0]?1:0
  return (i+1)%(5-phase)===0
 })
 function offer(t){
  b.mode='pick';b.at=t
  const pool=skills.map((_,i)=>i).filter(i=>!b.picked.includes(i))
  b.offered=[]
  while(b.offered.length<3)b.offered.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0])
  if(b.phase)transport.pause()
 }
 offer(0)
 function tap(x,y){
  if(b.mode!=='pick')return false
  if(x>=30&&x<=330&&y>=205&&y<463&&(y-205)%86<76){
   const id=b.offered[Math.floor((y-205)/86)]
   b.picked.push(id)
   if(id===1)b.counter=3
   if(id===2)b.shield+=4
   b.phase++;b.flash=-999;b.log=''
   if(b.phase===1){b.mode='play';transport.resume(true)}
   else {b.mode='ready';b.until=Date.now()+beat*2}
  }
  return true
 }
 function hold(t){
  if(b.mode==='ready'&&Date.now()>=b.until){b.mode='play';transport.resume(false);return true}
  if(b.mode!=='play')return true
  if(b.hp&&b.shield&&b.phase<3&&t>=stops[b.phase-1]){
   offer(t);return true
  }
  return false
 }
 const attacks=notes.map((n,i)=>marked[i]?{time:n.time,i}:null).filter(Boolean)
 let shot=null,block=null,hitAt=-Infinity,downAt=Infinity,previousHP=max
 const blue='#53fff3',rose='#ff4d9d'
 function resolve(i,g,t,origin=[180,555]){
  if(!b.hp||!b.shield||b.mode!=='play')return
  if(marked[i])block={i,t,miss:g==='MISS'}
  const has=id=>b.picked.includes(id)
  if(g==='MISS'){
   b.combo=0
   if(marked[i]){b.shield--;b.log='破盾 −1';b.flash=t}
   return
  }
  const perfect=g==='PERFECT+'||g==='PERFECT'
  let damage=2+Number(perfect)+Number(has(0))
  b.combo++
  if(has(6)&&b.combo%5===0)damage+=7
  if(has(3)&&marked[i])damage+=5
  if(perfect)b.charge++
  const burst=b.charge>=b.counter
  if(burst){
   b.charge=0;b.shots++;damage+=has(5)?12:6
   if(has(4))b.shield=Math.min(life+(has(2)?4:0),b.shield+1)
  }
  previousHP=b.hp
  b.hp=Math.max(0,b.hp-damage)
  // Damage is authoritative at judgement. Only the displayed loss waits for contact.
  if(burst){
   const until=(stops[b.phase-1]||Infinity)-t
   const flight=Math.min(315,Math.max(145,until-65))
   shot={start:t,end:t+flight,origin,damage,loss:previousHP-b.hp}
  }else hitAt=t
  if(!b.hp)downAt=burst?shot.end:t
  b.flash=t;b.log=(burst?'反击 ':marked[i]?'格挡 ':'')+'−'+damage
 }
 // Poll the same timestamps as the flight renderer, never use wall-time timers.
 let nextBlade=0
 function feedback(t,emit){
  if(b.mode!=='play'||!Number.isFinite(t))return
  if(shot&&!shot.landed&&t>=shot.end){
   shot.landed=true
   if(t-shot.end<105)emit('IMPACT',t)
  }
  if(block&&!block.sent&&t>=block.t){
   block.sent=true
   if(t-block.t<100)emit(block.miss?'BREAK':'GUARD',t)
  }
  if(shot&&!shot.sent&&t>=shot.start){
   shot.sent=true
   if(t-shot.start<100)emit('LAUNCH',t)
  }
  while(nextBlade<attacks.length&&t>=attacks[nextBlade].time-375){
   const a=attacks[nextBlade++]
   if(b.hp&&b.shield&&t-a.time+375<90)emit('BLADE',t)
  }
 }
 function contactSoon(t,windowMs=380){return shot&&!shot.landed&&shot.end>=t&&shot.end-t<windowMs}
 function bladeSoon(t){
  const next=attacks[nextBlade]
  return b.hp&&next&&next.time-375-t<190&&next.time-375>=t
 }
 function stroke(c,pts,color,width){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath()
  for(const p of pts)c.lineTo(p[0],p[1])
  c.stroke()
 }
 function ring(c,x,y,r,color,w){
  c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke()
 }
 function flare(c,x,y,r,color){
  c.save();c.translate(x,y);c.fillStyle=color;c.beginPath()
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4,d=i%2?r*.24:r
   c.lineTo(Math.cos(a)*d,Math.sin(a)*d)
  }
  c.closePath();c.fill();c.restore()
 }
 function face(c,x,y,size,hit,clock,fold=0,sweep=0,recoil=0){
  c.save();c.translate(x,y);c.scale(size,size)
  c.rotate(-.27*recoil+.1*sweep)
  const poly=(pts,color)=>{c.fillStyle=color;c.beginPath();for(const p of pts)c.lineTo(...p);c.closePath();c.fill()}
  for(const s of [-1,1]){
   c.save();c.scale(s,1)
   c.translate(13,0);c.rotate(-.82*fold+.62*sweep-.35*recoil)
   const tip=-15+5*Math.sin(clock*6.283),reach=27+6*sweep
   poly([[0,-5],[reach,tip],[reach-5,3],[15,1],[12,11],[4,6],[1,15]],hit?'#fff':sweep>.3?rose:'#9b78ff')
   poly([[1,0],[reach-4,tip+6],[18,-1],[9,4]],'#45277a')
   stroke(c,[[2,-4],[reach,tip]],fold>.1?'#ff8dcc':'#c6b7ff',2)
   c.restore()
  }
  poly([[-21,-24],[-8,-15],[8,-15],[21,-24],[20,5],[13,17],[0,21],[-13,17],[-20,5]],hit?'#fff':'#ff68b1')
  poly([[-17,-14],[-9,-9],[9,-9],[17,-14],[16,5],[9,14],[-9,14],[-16,5]],hit?'#676bc8':'#1b1745')
  for(const s of [-1,1]){
   if(recoil>.25)stroke(c,[[s*12,-3],[s*5,1],[s*12,5]],'#fff',3)
   else poly([[s*3,2],[s*14,-4],[s*11,5],[s*5,6]],fold+sweep>.1?'#ff518d':'#62fff3')
  }
  poly([[-4,8],[4,8],[0,13]],'#f272b9')
  flare(c,0,-12,4+fold*5,hit?'#fff':fold>.2?rose:blue)
  c.restore()
 }
 function telegraph(t){
  if(!b.hp||b.mode!=='play')return null
  return attacks.find(a=>a.time>=t-225&&a.time-t<=660&&(!block||block.i!==a.i))
 }
 function hud(c,t,box,text,rect){
  box(12,13,336,101,'#26214a')
  const attack=telegraph(t),left=attack?attack.time-t:Infinity
  const fold=Math.max(0,Math.min((660-left)/250,(left-310)/100))
  const sweep=left<=390?Math.max(0,1-Math.abs(310-left)/120):0
  const age=t-b.flash,impact=shot?t-shot.end:Infinity
  const heavy=impact>=0&&impact<310
  const normal=t>=hitAt&&t-hitAt<135
  const kick=heavy?Math.sin(Math.PI*Math.min(1,impact/180))*Math.exp(-impact/190):normal ? .28*(1-(t-hitAt)/135):0
  const hp=b.hp+(impact<0?shot.loss:0)
  c.save()
  if(t>downAt+280)c.globalAlpha=.35
  face(c,50+5*sweep-10*kick,54+7*sweep-14*kick+2*fold,.94+fold*.08,heavy?impact<105:normal&&t-hitAt<55,t/beat,fold,sweep,kick)
  if(fold>0){
   c.globalAlpha=fold
   ring(c,50,53,35-10*fold,rose,2)
   for(let j=0;j<4;j++)flare(c,50+30*Math.cos(t*.01+j*Math.PI/2),53+30*Math.sin(t*.01+j*Math.PI/2),4,rose)
  }
  c.restore()
  text(hp?'夜翼  ·  '+b.phase+'/3':'夜翼已击破',143,39,14,'#ffe3f4')
  text(hp+' / '+max,282,39,13,'#fff')
  rect(94,49,232,8,'#574065')
  if(heavy)rect(94,49,232*(hp+shot.loss*(1-impact/310))/max,8,'#fff')
  rect(94,49,232*hp/max,8,'#ff61aa')
  text('盾 '+b.shield,48,96,15,block&&block.miss&&t-block.t<260?rose:'#71fff7')
  text('反击',111,95,13,'#d7eaff')
  for(let k=0;k<b.counter;k++)rect(132+k*16,85,12,10,k<b.charge?blue:'#564f81')
  const label=block&&block.miss&&t-block.t<200?'破盾 −1':heavy?'重击 −'+shot.damage:!hp?'胜利冲刺':impact<0?'反击发射':age<300?b.log:left<390?'刃光来袭':'★ 漏接扣盾'
  text(label,266,96,13,heavy||impact<0?blue:'#ffe49e')
  rect(94,67,232,2,'#514577');rect(94,67,232*Math.min(1,t/chart.durationMs),2,'#70b7d9')
 }
 // A rounded polyline parameterised by segment time, outside the chart column.
 function path(knots,u){
  u=Math.max(0,Math.min(1,u))
  let i=1
  while(i<knots.length-1&&knots[i][0]<u)i++
  const a=knots[i-1],z=knots[i],f=(u-a[0])/(z[0]-a[0])
  return [a[1]+(z[1]-a[1])*f,a[2]+(z[2]-a[2])*f]
 }
 function bolt(c,track,u,tint,quiet){
  c.save();c.lineCap='round';c.lineJoin='round'
  const head=path(track,u)
  for(const [w,color,alpha] of [[11,tint,.19],[5,tint,.88],[1.8,'#fff',1]]){
   if(quiet&&w>6)continue
   const pts=[]
   for(let i=0;i<=18;i++)pts.push(path(track,u-(18-i)*.014))
   c.globalAlpha=alpha;stroke(c,pts,color,w)
  }
  c.globalAlpha=1
  flare(c,...head,quiet?7:12,tint);flare(c,...head,7,'#fff')
  c.restore()
 }
 function effects(c,t,quiet){
  if(b.mode!=='play')return
  c.save()
  // Hard exclusion for scrolling notes, judgement text, left guide and hit line.
  c.beginPath()
  c.rect(0,0,360,122);c.rect(0,122,93,55)
  c.rect(260,122,100,278);c.rect(337,400,23,50);c.rect(0,450,360,190)
  c.clip()
  c.lineCap='round';c.lineJoin='round'
  const a=telegraph(t)
  if(a&&a.time-t<=375){
   const u=Math.min(1,1-(a.time-t)/375)
   const track=[[0,54,52],[.08,77,20],[.14,106,13],[.45,302,13],[.51,340,36],[.62,342,132],[.72,302,206],[1,293,373]]
   bolt(c,track,u,rose,quiet)
   const [x,y]=path(track,u)
   if(u>.56){
    c.save();c.translate(x,y);c.rotate(-.21)
    for(let i=0;i<(quiet?1:b.phase);i++){
     c.strokeStyle=i?'#ff79be':'#ffcee7';c.lineWidth=i?2:4
     c.beginPath();c.arc(0,-24-9*i,25,.5,2.64);c.stroke()
    }
    c.restore()
   }
  }
  if(block&&t>=block.t&&t-block.t<260){
   const u=(t-block.t)/260,x=293,y=375
   c.globalAlpha=1-u
   if(!block.miss){
    stroke(c,[[x-24,y-12],[x,y-22],[x+24,y-12],[x+18,y+9],[x,y+21],[x-18,y+9],[x-24,y-12]],blue,3)
    stroke(c,[[x-9,y],[x-2,y+7],[x+10,y-7]],'#fff',3)
   }else{
    for(const s of [-1,1])stroke(c,[[x+5*s,y-20],[x+20*s,y-12],[x+(18+u*18)*s,y+13]],rose,3)
   }
   for(let i=0;i<(quiet?3:7);i++){
    const angle=Math.PI*(1+i/6),r=12+u*35
    flare(c,x+Math.cos(angle)*r,y+Math.sin(angle)*r,5*(1-u),i%2?rose:'#fff')
   }
   c.globalAlpha=1
  }
  if(shot&&t>=shot.start){
   const [x,y]=shot.origin,u=(t-shot.start)/(shot.end-shot.start)
   if(u<1){
    const track=[[0,x,y],[.14,298,y-18],[.2,333,482],[.25,347,454],[.36,347,397],[.52,322,240],[.61,297,157],[.68,260,118],[.87,89,118],[.92,77,99],[.96,73,71],[1,50,54]]
    bolt(c,track,u,blue,quiet)
    if(u<.36){
     c.globalAlpha=1-u/.36
     ring(c,x,y,10+u*68,blue,3);flare(c,x,y,20,'#fff')
    }
   }else if(t-shot.end<300){
    const p=(t-shot.end)/300
    c.globalAlpha=(1-p)**1.4
    ring(c,50,54,10+Math.sqrt(p)*35,blue,3-2*p)
    for(let i=0;i<(quiet?4:10);i++){
     const v=i*2.4,r=(21+25*p)*(i%2 ? .83:1)
     const ray=d=>[50+Math.cos(v)*d,54+Math.sin(v)*d]
     stroke(c,[ray(r-10),ray(r)],i%2?blue:'#fff',3)
    }
    if(p<.44){
     c.translate(50,54);c.rotate(-.65);c.scale(1.7,.67)
     flare(c,0,0,24*(1-p),blue);flare(c,0,0,16*(1-p),'#fff')
    }
   }
  }
  c.restore()
 }
 function overlay(c,box,text,rect){
  if(b.mode==='ready'){
   box(112,127,136,42,'#342856')
   text('准备  '+Math.max(1,Math.ceil((b.until-Date.now())/beat)),180,155,19,'#fff')
   return
  }
  if(b.mode!=='pick')return
  rect(0,0,360,640,'rgba(9,8,33,.88)')
  face(c,180,60,1.55,false,Date.now()/1100)
  text(b.phase?'第 '+(b.phase+1)+' 阶段  ·  技能升级':'夜翼来袭  ·  选择初始技能',180,122,21,'#fff')
  text('命中攻击，Perfect 蓄力反击',180,153,15,'#6fffee')
  text('★ 音符照常滑，漏接扣盾。曲终前击破夜翼',180,179,13,'#ffdaed')
  b.offered.forEach((id,j)=>{
   const y=205+j*86
   box(30,y,300,76,'#332957','#81dbec')
   text('0'+(j+1),58,y+44,18,'#79f8ee')
   c.save();c.textAlign='left'
   c.font='bold 17px sans-serif';c.fillStyle='#ffcee6';c.fillText(skills[id][0],88,y+30)
   c.font='13px sans-serif';c.fillStyle='#fff';c.fillText(skills[id][1],88,y+55,231);c.restore()
  })
  text(b.phase?'选好后倒数两拍，按住屏幕准备接回':'点选一项开战 · 本局还有两次随机升级',180,491,14,'#fff')
  if(b.picked.length)text('已装备  '+b.picked.map(i=>skills[i][0]).join('  ·  '),180,528,13,'#84f7eb')
  text('退出挑战',180,589,15,'#e1dbfa')
 }
 return {b,marked,tap,hold,resolve,feedback,contactSoon,bladeSoon,hud,overlay,effects}
}
if(typeof module!=='undefined')module.exports=createBattle
