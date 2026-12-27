// Music encounters observe resolved notes. They never score a gesture themselves.
function createBattle(chart,transport){
 const beat=60000/chart.bpm,notes=chart.notes
 const cuts=chart.cuts|| (chart.difficulty==='hard'?[18047,40547]:chart.bpm===128?[17812,40312]:[17455,39818])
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
   else {b.mode='ready';b.started=Date.now();b.until=b.started+beat*2;b.pulses=0}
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
  if(!b.hp){
   downAt=burst?shot.end:t
   if(!burst&&shot&&shot.end>t)shot.end=t
  }
  b.flash=t;b.log=(burst?'反击 ':marked[i]?'格挡 ':'')+'−'+damage
 }
 // Poll the same timestamps as the flight renderer, never use wall-time timers.
 let nextBlade=0,broken=false,absorbed=false
 function feedback(t,emit){
  if(b.mode!=='play'||!Number.isFinite(t))return
  if(!broken&&t>=downAt){
   broken=true
   if(t-downAt<150)emit('SHATTER',t)
  }
  if(!absorbed&&t>=downAt+1370){
   absorbed=true
   if(t-downAt-1370<150)emit('ABSORB',t)
  }
  if(shot&&!shot.landed&&t>=shot.end){
   shot.landed=true
   if(shot.end!==downAt&&t-shot.end<105)emit('IMPACT',t)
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
 function absorbing(t){return t>=downAt+945&&t<downAt+1370}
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
 const forms=['','夜翼','双刃','狂暴']
 function ease(x){x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
 function morph(){
  return b.mode==='ready'?Math.max(0,Math.min(1,1-(b.until-Date.now())/(2*beat))):1
 }
 // The flying body is articulated about the shoulders and wing knuckles.
 function creature(c,t,fold,sweep,kick,flash,quiet){
  const age=t-downAt
  if(age>280)return
  const transition=morph(),unlock=ease((transition-.15)/.55)
  const armor=b.phase===2?unlock:b.phase===3?1:0
  const rage=b.phase===3?unlock:0
  const surge=quiet?0:Math.sin(transition*Math.PI)**3
  const phase=(t/beat+2*(transition-1))*Math.PI*2
  const fall=Math.min(1,Math.max(0,age/280))
  const flap=quiet?0:Math.sin(phase)+.23*rage*Math.sin(phase*2)
  const ink='#100e32',shell=flash?'#fff':rose,edge=flash?'#fff':'#c8afff'
  const poly=(pts,col)=>{
   c.fillStyle=col;c.beginPath();for(const pt of pts)c.lineTo(...pt);c.closePath();c.fill()
  }
  c.save()
  c.beginPath();c.rect(0,56,360,81);c.clip()
  const dive=quiet?0:sweep*rage
  const mantle=rage>.55?'#ff346c':blue
  c.translate(180+(quiet?0:5*Math.sin(phase*.25)+14*dive-7*fold*rage),96+flap*2+4*sweep+3*dive-5*fold*rage-7*kick)
  c.scale(1+armor*.05+rage*.06+.1*dive+.055*surge,1+.03*dive)
  c.scale(1-.78*fall,1-.7*fall)
  c.globalAlpha=1-fall*fall
  c.rotate(-kick*.15+.075*dive)
  c.lineJoin='round'
  for(const sign of [-1,1]){
   c.save();c.scale(sign,1)
   // Two independent crescent blades unfold from the shoulder sockets.
   if(armor>0){
    c.save();c.globalAlpha*=armor
    c.scale(.48+.52*armor,1)
    c.translate(-9*fold+6*sweep,flap*2)
    const tip=116+rage*12
    poly([[19,6],[59,2],[97,-3],[tip,0],[94,20],[72,27],[82,15],[38,23]],ink)
    poly([[29,8],[91,0],[tip-5,1],[92,16],[78,22],[89,10],[44,19]],rage>.55?'#a22258':'#207fa1')
    poly([[33,11],[tip-6,1],[88,10],[48,17]],mantle)
    stroke(c,[[91,16],[tip-4,2],[tip+7,-7]],edge,1.8)
    poly([[26,12],[42,18],[31,29],[16,21]],ink)
    poly([[21,17],[37,18],[30,25]],mantle)
    if(rage>0){
     c.globalAlpha*=rage
     // Long dorsal lances, a second pair of talons and powered vents.
     const reach=125+6*flap+5*dive
     poly([[24,-10],[55,-26],[88,-20],[reach,-32],[98,-9],[59,-5]],ink)
     poly([[36,-12],[56,-23],[88,-17],[reach-3,-30],[93,-10]],'#b62165')
     stroke(c,[[58,-22],[88,-17],[reach-3,-30]],'#ff769e',2.4)
     poly([[45,17],[78,14],[104,26],[77,24],[57,31]],ink)
     poly([[51,18],[78,17],[98,24],[74,21],[59,28]],'#ff3976')
     if(!quiet)for(let k=0;k<3;k++){
      const d=(t/520+k/3)%1
      c.globalAlpha=(1-fall*fall)*rage*(1-d)*.75
      stroke(c,[[109+22*d,6-8*k],[118+22*d,3-8*k]],'#ff739b',2)
     }
    }
    c.restore()
   }
   c.translate(14,1);c.rotate(-.08*flap-.22*fold+.16*sweep+.13*dive);c.scale(1+.13*rage,1)
   // Serrated flight feathers swivel below the upper armour.
   c.save();c.translate(30,-16);c.rotate(-.24*flap-.24*fold+.47*sweep)
   for(let k=2;k>=0;k--){
    const x=52-11*k,y=13+10*k
    poly([[-6,1],[x,-6+7*k],[x-11,y],[x-18,y-6],[1,24]],ink)
    poly([[0,6],[x-4,-3+7*k],[x-12,y-3],[x-18,y-9],[3,23]],k===1?'#7351ce':'#452980')
    stroke(c,[[x-5,1+7*k],[x-13,y-5]],k===b.phase-1?blue:edge,2)
   }
   poly([[-3,-5],[27,-5],[61,-14],[44,1],[20,5],[0,6]],ink)
   poly([[0,-3],[26,-3],[56,-11],[32,0],[6,3]],shell)
   c.restore()
   poly([[-4,-3],[29,-24],[42,-14],[27,13],[7,19]],ink)
   poly([[0,-1],[29,-20],[36,-14],[21,10],[4,14]],'#542c97')
   poly([[1,2],[30,-16],[18,6],[7,10]],'#ad7ef6')
   stroke(c,[[1,-3],[28,-21],[34,-17]],shell,3)
   stroke(c,[[5,12],[23,7],[30,-5]],blue,1.6)
   ring(c,30,-15,5,ink,4);ring(c,30,-15,4,edge,2)
   // Claws and split tail fins.
   poly([[-13,17],[0,9],[7,23],[0,21],[-2,31]],ink)
   poly([[-8,16],[-1,13],[3,20],[-1,18],[-3,25]],shell)
   poly([[-9,15],[-1,24],[-11,36+flap*2]],'#9764dd')
   c.restore()
  }
  poly([[-18,4],[0,-8],[18,4],[12,24],[0,34],[-12,24]],ink)
  poly([[-14,7],[0,4],[14,7],[8,22],[0,30],[-8,22]],'#643da9')
  poly([[-12,10],[0,15],[12,10],[7,21],[0,25],[-7,21]],'#211444')
  if(armor>0){
   c.save();c.globalAlpha*=armor
   for(const sign of [-1,1]){
    c.save();c.scale(sign,1)
    poly([[13,-11],[29,-28],[43,-24],[33,-15],[30,1],[16,10]],ink)
    poly([[19,-10],[30,-24],[39,-23],[30,-15],[26,1],[20,4]],mantle)
    if(rage>0){
     c.globalAlpha*=rage
     poly([[3,-17],[15,-32],[19,-22],[39,-31],[23,-10]],ink)
     poly([[9,-17],[15,-28],[18,-18],[34,-27],[21,-12]],'#ff456f')
    }
    c.restore()
   }
   c.restore()
  }
  // Helmet, luminous visor and ear inserts.
  poly([[-27,-29],[-10,-19],[0,-23],[10,-19],[27,-29],[23,5],[12,15],[0,19],[-12,15],[-23,5]],ink)
  poly([[-24,-25],[-9,-16],[0,-20],[9,-16],[24,-25],[20,3],[10,12],[0,15],[-10,12],[-20,3]],shell)
  poly([[-20,-18],[-10,-11],[0,-14],[10,-11],[20,-18],[17,2],[8,9],[0,12],[-8,9],[-17,2]],flash?'#6050a4':ink)
  for(const sign of [-1,1]){
   if(kick>.25)stroke(c,[[sign*13,-7],[sign*6,-2],[sign*13,1]],'#fff',3)
   else poly([[sign*3,-3],[sign*16,-9],[sign*12,0],[sign*6,2]],fold+sweep>.1?rose:blue)
  }
  poly([[-4,4],[4,4],[0,8]],'#ffadcf')
  if(rage>0){
   c.save();c.globalAlpha*=rage
   poly([[-10,-16],[0,-32],[10,-16],[0,-9]],ink)
   poly([[-6,-17],[0,-28],[6,-17],[0,-12]],'#ff3261')
   for(const sign of [-1,1]){
    poly([[sign*3,-3],[sign*19,-10],[sign*13,1],[sign*6,2]],'#ff345e')
    stroke(c,[[sign*6,-1],[sign*14,-5]],'#fff1e0',1.8)
    poly([[sign*6,8],[sign*14,5],[sign*9,15]],'#fff4dc')
   }
   ring(c,0,20,10+fold*2,'#ff315d',2.6)
   c.restore()
  }
  flare(c,0,-15,4,'#fff')
  flare(c,0,20,8+fold*5+rage*3,fold>.1?rose:mantle);flare(c,0,20,4,'#fff')
  if(fold>0)ring(c,0,20,18-6*fold,rose,2)
  if(surge>.01){
   c.globalAlpha=surge*.9
   for(const sign of [-1,1]){
    const x=sign*(34+transition*98)
    flare(c,x,-5,9,mantle);stroke(c,[[x,-5],[x*.65,1]],mantle,2)
   }
  }
  c.restore()
 }
 function hud(c,t,box,text,rect,quiet,run){
  if(run&&t-downAt>=1780){
   box(10,6,340,50,'#26214a')
   text('✦ 夜翼已击破',72,36,14,'#ffec99')
   text('背包 '+run.total,177,36,14,'#7dfaf1')
   text(run.score+' 分',283,36,14,'#fff')
   rect(20,54,320*Math.min(1,t/chart.durationMs),2,'#70b7d9')
   return
  }
  const attack=telegraph(t),left=attack?attack.time-t:Infinity
  const fold=Math.max(0,Math.min((660-left)/250,(left-310)/100))
  const sweep=left<=390?Math.max(0,1-Math.abs(310-left)/120):0
  const age=t-b.flash,impact=shot?t-shot.end:Infinity
  const heavy=impact>=0&&impact<310
  const normal=t>=hitAt&&t-hitAt<135
  const kick=heavy?Math.sin(Math.PI*Math.min(1,impact/180))*Math.exp(-impact/190):normal ? .28*(1-(t-hitAt)/135):0
  const hp=b.hp+(impact<0?shot.loss:0)
  creature(c,t,fold,sweep,kick,t>=downAt|| (heavy?impact<85:normal&&t-hitAt<35),quiet)
  box(10,6,340,50,'#26214a')
  text(hp?forms[b.phase]+' '+b.phase+'/3':'已击破',51,26,13,'#ffe3f4')
  text(hp+' / '+max,304,26,12,'#fff')
  rect(89,17,172,8,'#574065')
  if(heavy)rect(89,17,172*(hp+shot.loss*(1-impact/310))/max,8,'#fff')
  rect(89,17,172*hp/max,8,'#ff61aa')
  text('盾 '+b.shield,48,46,13,block&&block.miss&&t-block.t<260?rose:'#71fff7')
  text('反击',104,46,12,'#d7eaff')
  for(let k=0;k<b.counter;k++)rect(124+k*14,37,11,8,k<b.charge?blue:'#564f81')
  const label=b.mode==='ready'?'形态切换':!hp?(t-downAt<1370?'夜翼破碎':'星光入包'):block&&block.miss&&t-block.t<200?'破盾 −1':heavy?'重击 −'+shot.damage:impact<0?'反击发射':age<300?b.log:left<390?(b.phase===3?'狂暴爪击':b.phase===2?'双刃齐发':'刃光来袭'):'★ 漏接扣盾'
  text(label,276,46,13,heavy||impact<0?blue:'#ffe49e')
  rect(20,54,320*Math.min(1,t/chart.durationMs),2,'#70b7d9')
  if(t>downAt+320){
   c.save();c.globalAlpha=Math.min(1,(t-downAt-320)/150)
   c.font='bold 18px sans-serif';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#211739'
   const msg=t-downAt<1500?'✦ 夜翼击破 ✦':'✦ 胜利冲刺 ✦'
   c.strokeText(msg,180,102);text(msg,180,102,18,'#fff3af')
   c.restore()
  }
 }
 function victory(c,t,pack,quiet){
  const age=t-downAt
  if(age<0||age>1780)return
  const [px,py]=pack
  const count=quiet?8:21
  c.save()
  if(age<330){
   const f=age/330
   c.globalAlpha=(1-f)**2
   stroke(c,[[180-90*f,97],[180+90*f,97]],blue,4)
   flare(c,180,97,32*(1-f),'#fff')
   c.globalAlpha=1
  }
  for(let i=0;i<count;i++){
   const k=i/(count-1),angle=i*2.4,r=24+(i*19%59)
   const delay=30+(i*17%95),dt=age-delay
   if(dt<0)continue
   const x0=180+Math.sin(angle)*r,y0=96+16*Math.cos(angle)
   const x1=180+Math.sin(angle)*(r+39),y1=96+32*Math.cos(angle)
   const offset=200+310*k,duration=1050-100*k
   const f=(dt-offset)/duration
   if(f>=1)continue
   const tint=i%5===0?'#ff8bcd':i%2?blue:'#ffedac'
   if(f<0){
    const u=1-(1-dt/offset)**3
    c.save();c.translate(x0+(x1-x0)*u,y0+(y1-y0)*u);c.rotate(angle+u*3)
    const w=4+3*(1-u)
    if(u<.88){
     c.fillStyle=tint;c.beginPath();c.moveTo(-w,-3);c.lineTo(w*1.6,0);c.lineTo(0,5);c.closePath();c.fill()
    }else flare(c,0,0,w,tint)
    c.restore()
   }else{
    // Fly out through the upper sky, around the line, then home to the live pack anchor.
    const lane=285+42*k
    const points=[[0,x1,y1],[.22,266+32*k,80+42*k],[.32,lane,146],[.55,315+18*k,314],[.66,346,396],[.72,346,451],[.82,308,490+32*k],[.91,px+(300-px)*.58,py+18*Math.sin(angle)],[1,px,py]]
    const pos=u=>path(points,u)
    const [x,y]=pos(f)
    if(!quiet){
     c.globalAlpha=.48;stroke(c,[pos(f-.028),pos(f-.014),[x,y]],tint,1.8)
     c.globalAlpha=1
    }
    flare(c,x,y,4+i%4,tint);flare(c,x,y,2.4,'#fff')
   }
  }
  if(age>1190){
   const u=(age-1190)/590,s=Math.sin(Math.PI*u)
   c.globalAlpha=s
   ring(c,px,py,12+16*u,blue,2.5)
   for(let i=0;i<5;i++){
    const a=6.283*i/5+u*.85
    flare(c,px+24*Math.cos(a),py+24*Math.sin(a),6*s,'#fff4aa')
   }
   flare(c,px,py,12*s,'#fff')
  }
  c.restore()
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
 function effects(c,t,quiet,pack=[180,555],tri=false){
  if(b.mode!=='play')return
  c.save()
  // Hard exclusion for scrolling notes, judgement text, left guide and hit line.
  c.beginPath()
  c.rect(0,57,360,78)
  if(tri){c.rect(321,135,39,265);c.rect(340,400,20,84);c.rect(0,484,360,156)}
  else{c.rect(260,135,100,265);c.rect(337,400,23,50);c.rect(0,450,360,190)}
  c.clip()
  c.lineCap='round';c.lineJoin='round'
  const a=telegraph(t)
  if(a&&a.time-t<=375){
   const u=Math.min(1,1-(a.time-t)/375)
   const track=[[0,180,116],[.20,263,78],[.38,323,96],[.5,340,142],[.72,tri?339:302,206],[1,tri?340:293,373]]
   if(b.phase>=2&&!quiet){
    // All blades converge on the same beat at the same guard point.
    const count=b.phase===3?2:1
    for(let k=0;k<count;k++){
     const side=k===0?-1:1,pts=[]
     for(let q=0;q<=14;q++){
      const v=Math.max(0,u-q*.021),[x,y]=path(track,v)
      pts.push([Math.min(354,Math.max(v>.45?269:0,x+side*22*Math.sin(v*Math.PI))),y+side*9*Math.sin(v*Math.PI)])
     }
     stroke(c,pts,b.phase===3?'#ae245e':'#165f82',5)
     stroke(c,pts,b.phase===3?'#ff7395':blue,2)
     flare(c,...pts[0],6,'#fff')
    }
    if(b.phase===3){
     const f=Math.min(1,u*2.7)
     c.globalAlpha=.72*(1-f)
     for(const side of [-1,1])for(let q=0;q<3;q++){
      const x=180+side*(45+62*f),y=81+q*15
      stroke(c,[[x,y],[x+side*35,y+7]],'#ff437a',3)
     }
     c.globalAlpha=1
    }
   }
   bolt(c,track,u,b.phase===3?'#ff326c':rose,quiet)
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
   const u=(t-block.t)/260,x=tri?340:293,y=375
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
    const track=[[0,x,y],[.14,298,y-18],[.2,333,482],[.25,347,454],[.36,347,397],[.52,tri?340:322,240],[.61,tri?331:297,157],[.76,270,121],[1,180,110]]
    bolt(c,track,u,blue,quiet)
    if(u<.36){
     c.globalAlpha=1-u/.36
     ring(c,x,y,10+u*68,blue,3);flare(c,x,y,20,'#fff')
    }
   }else if(t-shot.end<300){
    const p=(t-shot.end)/300
    c.globalAlpha=(1-p)**1.4
    ring(c,180,105,10+Math.sqrt(p)*35,blue,3-2*p)
    for(let i=0;i<(quiet?4:10);i++){
     const v=i*2.4,r=(21+25*p)*(i%2 ? .83:1)
     const ray=d=>[180+Math.cos(v)*d,105+Math.sin(v)*d]
     stroke(c,[ray(r-10),ray(r)],i%2?blue:'#fff',3)
    }
    if(p<.44){
     c.save();c.translate(180,105);c.rotate(-.65);c.scale(1.7,.67)
     flare(c,0,0,24*(1-p),blue);flare(c,0,0,16*(1-p),'#fff');c.restore()
    }
   }
  }
  c.globalAlpha=1;victory(c,t,pack,quiet)
  c.restore()
 }
 function overlay(c,box,text,rect){
  if(b.mode==='ready'){
   c.save();c.font='bold 17px sans-serif';c.lineWidth=4;c.strokeStyle='#161338';c.textAlign='center'
   c.strokeText((b.phase===3?'狂暴觉醒':'双刃展开')+'   ·   '+Math.max(1,Math.ceil((b.until-Date.now())/beat)),180,157);c.restore()
   text((b.phase===3?'狂暴觉醒':'双刃展开')+'   ·   '+Math.max(1,Math.ceil((b.until-Date.now())/beat)),180,157,17,b.phase===3?'#ffacca':'#85ffff')
   return
  }
  if(b.mode!=='pick')return
  rect(0,0,360,640,'rgba(9,8,33,.88)')
  face(c,180,60,1.55,false,Date.now()/1100)
  text(b.phase?(b.phase===2?'终章 · 狂暴觉醒':'二阶段 · 双刃展开'):'夜翼来袭  ·  选择初始技能',180,122,21,'#fff')
  text(b.phase?'多道刃光，仍只滑一次':'命中攻击，Perfect 蓄力反击',180,153,15,'#6fffee')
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
 return {b,marked,tap,hold,resolve,feedback,contactSoon,absorbing,bladeSoon,hud,overlay,effects}
}
if(typeof module!=='undefined')module.exports=createBattle
