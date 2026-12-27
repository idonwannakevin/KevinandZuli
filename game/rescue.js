// Three 32-beat instrumental breaks. All times share the track's audio clock.
function createRescue(chart,storage,sound){
 const key='cloudcat.rescue.v1',beat=60000/chart.bpm,clock=b=>chart.origin+b*beat
 const starts=[32,160,320],names=['奶茶','薄荷','星莓','雪糕','葡萄','焦糖']
 const tones=['#ffb56f','#6ce2cf','#f7a3ba','#e6f5ff','#b2a2ff','#edcc8a']
 const ink='#121a37',ice='#76f6e3',gold='#ffdf8a',white='#f1f6ff',rose='#ff829f'
 const profile={best:0,shortBest:0,seen:0,runs:0,buddy:0}
 try{
  const p=JSON.parse(storage.get(key)||'{}')
  for(const k of Object.keys(profile))if(Number.isSafeInteger(p[k])&&p[k]>=0)profile[k]=p[k]
 }catch(e){}
 if(profile.buddy>6||!(profile.seen&(1<<(profile.buddy-1))))profile.buddy=0
 const count=()=>names.filter((_,i)=>profile.seen&(1<<i)).length
 const offer=i=>[5,133,286].indexOf(chart.gentle?chart.notes[i].id:i)
 const first=[24,144,298].map(id=>chart.gentle?chart.notes.findIndex(n=>n.id===id):id)
 const station=i=>first.findIndex(j=>i>=j&&i<j+24)
 const clamp=v=>Math.min(1,Math.max(0,v))
 function lift(t){
  const b=(t-chart.origin)/beat
  for(const a of starts)if(b>=a-2&&b<a+32){
   const u=clamp(Math.min((b-a+2)/2,(a+32-b)/1.25))
   return u*u*(3-2*u)
  }
  return 0
 }
 let formation=[],lastFrame=-1,burst,st,waves,auto,lastMsg,until,committed,wonMask,capture
 function start(demo,short=false,seed=Math.floor(Math.random()*4294967296)){
  st={short,buddy:profile.buddy,limit:profile.buddy===1?4:3,need:(chart.gentle?12:16)-(profile.buddy===4?4:0),stage:-1,beatHits:0,charge:0,fuel:0,saved:[],cargo:[],gear:[],shield:0,magnet:0,
      strikes:0,pulls:0,missed:0,score:0,seed,settled:false}
  formation=[];lastFrame=-1;burst=null;auto=demo;until=0;capture=null;wonMask=0;committed=false
  st.flightHits=st.flightPerfect=st.dodges=st.catches=0
  waves=[]
  function rand(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed*n/4294967296)}
  const offset=rand(6)
  for(let k=0;k<3;k++){
   // Keep the chart's exact timestamps and directions. Vary which upbeats carry kittens.
   const up=[]
   for(let i=first[k];i<first[k]+24;i++){
    const d=chart.notes[i].direction
    waves[i]={k,cat:-1,storm:d==='LEFT'||d==='RIGHT'}
    if(d==='UP')up.push(i)
   }
   for(let j=0;j<4;j++){
    const a=Math.floor(up.length*j/4),b=Math.floor(up.length*(j+1)/4)
    waves[up[a+rand(b-a)]].cat=(offset+4*k+j)%6
   }
  }
 }
 function retry(id,i){
  for(let j=i+2;j<first[station(i)]+24;j++){
   if(chart.notes[j].direction==='UP'&&waves[j].cat<0){
    waves[j].cat=id;waves[j].retry=true;return true
   }
  }
  return false
 }
 function flightHit(i,g,t,run,lane,dir){
  const w=waves[i],ok=g!=='MISS',perfect=g.startsWith('PERFECT')
  if(st.stage!==w.k){
   st.stage=w.k
   st.shield=st.gear.filter(g=>g===1).length+Number(st.buddy===3)
   st.magnet=st.gear.filter(g=>g===0).length+Number(st.buddy===2)
  }
  if(ok)st.flightHits++
  if(perfect)st.flightPerfect++
  if(w.storm){
   if(ok){
    st.dodges++
    burst={t,x:180+95*(lane-(dir==='RIGHT'?1:-1))}
    return
   }
   if(st.shield){st.shield--;say('护盾挡住雷云',t);return}
   st.strikes++
   if(st.charge){st.charge--;say('雷击 · 牵引 −1',t)}
   else if(st.cargo.length)say(retry(st.cargo.pop(),i)?'失散小猫会再次出现':'遇雷 · 失散 1 只',t)
   else say('按箭头转向躲雷',t)
  }else if(w.cat>=0){
   let how='接到'
   if(!ok){
    if(st.magnet){st.magnet--;how='磁爪接回'}
    else if(st.charge){st.charge--;st.pulls++;how='牵引接回'}
    else{st.missed++;say('错过小猫 · 继续跟拍',t);return}
   }else st.catches++
   st.cargo.push(w.cat)
   capture={t,x:180+95*lane,id:w.cat}
   if(!w.retry&&ok){run.score+=400;st.score+=400}
   say(how+' '+names[w.cat]+(ok&&!w.retry?'  +400':''),t,680)
  }else if(ok){
   st.charge=Math.min(st.limit,st.charge+(st.buddy===5?2:1))
   run.score+=120;st.score+=120
  }
 }
 const say=(s,t,life=810)=>{lastMsg=s;until=t+life}
 function hit(i,dir,g,t,run,lane){
  if(waves[i])return flightHit(i,g,t,run,lane,dir)
  const k=offer(i)
  if(k>=0){
   st.gear[k]=dir==='RIGHT'?1:0
   say((g==='MISS'?'默认 · ':'')+(st.gear[k]?'护盾  +1':'磁爪  +1'),t,1340)
  }
  if(g==='MISS'){st.fuel=Math.max(0,st.fuel-1);return}
  st.beatHits++
  const perfect=g==='PERFECT'||g==='PERFECT+'
  if(perfect&&st.charge<st.limit)st.charge++
  if(st.cargo.length){
   st.fuel+=perfect?2:1
   if(st.fuel>=st.need){
    const id=st.cargo.shift();st.fuel=st.cargo.length?st.fuel-st.need:0
    st.saved.push(id);wonMask|=1<<id;const reward=st.buddy===6?2000:1500;run.score+=reward;st.score+=reward
    say(names[id]+' 到家  +'+reward,t,1180)
   }
  }
 }
 // A single cloud silhouette per depth plane keeps the note region low contrast.
 function sky(c,t,air,urban,quiet){
  if(!air)return
  c.save();c.globalAlpha=air
  const sky=c.createLinearGradient(0,90,0,640)
  const shades=urban?['#11183300','#1a2246','#243960','#49688c']:['#32407500','#53679b','#708eb8','#b9d9eb']
  ;[0,.20,.59,1].forEach((v,i)=>sky.addColorStop(v,shades[i]))
  c.fillStyle=sky;c.fillRect(0,90,360,550)
  const clock=quiet?0:t/beat
  const banks=urban?['#293761','#354c75','#466790','#354f79','#243659']:['#738ac1','#92abd3','#b5d1e7','#a0bfdc','#7795c0']
  for(let j=0;j<5;j++){
   const r=24+j*9,phase=(clock*(.035+j*.009))%1
   const y=[247,348,476,562,646][j]+(1-air)*95
   c.beginPath();c.moveTo(-100,700)
   for(let i=-4;i<11;i++){
    const x=180+(i-3+phase*(j%2?1:-1))*r*1.65
    const h=y+Math.cos(x*.035+j+clock*.23)*r*.28-Math.abs(x-180)*.28
    c.arc(x,h,r*(1+.1*Math.cos(x*.032+j)),Math.PI,Math.PI*2)
   }
   c.lineTo(660,700);c.closePath()
   c.strokeStyle=urban?'#a2dbff42':'#e8faff87';c.lineWidth=3;c.stroke()
   c.fillStyle=banks[j];c.fill()
  }
  c.globalAlpha=air*.45
  for(let i=0;i<14;i++){
   const v=(clock*.087+i*.381)%1,x=180+(i%2?1:-1)*(58+v*122+(i%4)*9)
   c.fillStyle='#c5f4ff';c.fillRect(x,183+v*v*464,2,2+v*5)
  }
  c.restore()
 }
 // Delayed samples of actual lane changes keep followers on the same curve after a miss.
 function convoy(c,t,air,pose,quiet){
  if(!air)return
  const dt=t-lastFrame
  if(dt<0||dt>400)formation.length=0
  lastFrame=t
  if(!formation.length||dt>=12)formation.push({x:pose.x,t})
  while(formation.length>2&&formation[1].t<t-750)formation.shift()
  function past(at){
   let prev=formation[0]
   for(const cur of formation){
    if(cur.t>at)return prev===cur?prev.x:prev.x+(cur.x-prev.x)*(at-prev.t)/(cur.t-prev.t)
    prev=cur
   }
   return prev.x
  }
  const n=st.cargo.length,join=capture?clamp((t-capture.t-120)/240):1,anchor=past(t-215)*.63
  for(let j=n-1;j>=0;j--){
   const age=j===n-1&&capture?t-capture.t:1000
   const f=clamp((age-180)/160)
   if(!f)continue
   const dx=past(t-105-(j%6)*88)
   const wave=quiet?0:Math.sin(t/beat*Math.PI-j*.75)
   const row=Math.floor(j/6),col=j%6,size=Math.min(6,n-row*6)
   const x=180+(row===Math.floor((n-1)/6)?(1-join)*18:0)+anchor+Math.max(-5,Math.min(5,(dx*.63-anchor)*.26))+(col-(size-1)/2)*37
   const y=585+(n>6?row*21-6:col*3)+wave*2+(1-air)*28
   c.save();c.globalAlpha=air*f;c.translate(x,y);c.rotate((pose.x-dx)*.0017)
   c.scale(.73-col*.031,.73-col*.031)
   for(const d of [-1,1]){
    c.fillStyle=ice;c.beginPath();c.moveTo(d*10,4);c.lineTo(d*28,-3-3*wave);c.lineTo(d*22,8);c.lineTo(d*11,10);c.fill()
   }
   kitten(c,0,0,1,st.cargo[j]);c.restore()
  }
 }
 function caught(c,t,pose,quiet){
  if(quiet)return
  if(burst&&t>=burst.t&&t-burst.t<175){
   const p=(t-burst.t)/175
   c.save();c.globalAlpha=(1-p)*.83
   for(const d of [-1,1]){
    c.beginPath();c.moveTo(burst.x+d*(8+24*p),418-8*p)
    c.lineTo(burst.x+d*(20+21*p),411-15*p)
    c.strokeStyle=ice;c.lineWidth=3*(1-p);c.stroke()
   }
   c.restore()
  }
  if(!capture)return
  const u=(t-capture.t)/315
  if(u<0||u>=1)return
  c.save();c.globalAlpha=clamp((1-u)*4)
  kitten(c,capture.x+(180+pose.x-capture.x)*u,422+u*(117+pose.y),.85-.4*u,capture.id)
  c.restore()
 }
 function storm(c,x,y,z){
  c.save();c.translate(x,y);c.scale(z,z)
  c.fillStyle='#803555';c.strokeStyle=rose;c.lineWidth=2
  c.beginPath();c.moveTo(-22,12);c.bezierCurveTo(-48,10,-35,-17,-19,-11);c.bezierCurveTo(-12,-37,16,-27,19,-10);c.bezierCurveTo(44,-13,42,15,21,12);c.closePath();c.fill();c.stroke()
  c.fillStyle=white;c.beginPath();for(const [a,b] of [[1,-15],[-11,3],[-2,3],[-6,19],[11,-3],[3,-3],[8,-15]])c.lineTo(a,b);c.fill();c.restore()
 }
 function finish(){
  if(committed)return
  committed=true
  if(auto)return
  profile.runs++;const record=st.short?"shortBest":"best";profile[record]=Math.max(profile[record],st.saved.length);profile.seen|=wonMask
  try{storage.set(key,JSON.stringify(profile));st.settled=true}catch(e){}
 }
 function kitten(c,x,y,s,id,bounce=0){
  c.save();c.translate(x,y+bounce);c.scale(s,s)
  function oval(x,y,w,h,color){c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=color;c.fill()}
  const col=id<0?'#384766':tones[id]
  for(const side of [-1,1]){
   c.beginPath();c.moveTo(0,-8);c.lineTo(side*15,-21);c.lineTo(side*17,1)
   c.strokeStyle=ink;c.lineWidth=4;c.lineJoin='round';c.stroke();c.fillStyle=col;c.fill()
   c.beginPath();c.moveTo(side*7,-9);c.lineTo(side*13,-16);c.lineTo(side*14,-7);c.fillStyle=id<0?ink:'#f47e99';c.fill()
  }
  oval(0,2,20,15,ink);oval(0,1,18,14,col)
  if(id>=0){
   oval(0,6,10,7,'#ffeed9')
   for(const d of [-1,1]){oval(7*d,1,2.5,3.7,ink);oval(d*7-1,0,1,1,white);oval(12*d,6,3,1.6,'#e77981')}
   oval(0,5,2,1.5,ink)
   for(let i=-1;i<=1;i++)oval(i*5,-9,1.7,i?2.3:3.8,'#44355066')
  }
  c.restore()
 }
 function draw(c,t,ui){
  const {text,box,rect,cat,urban,quiet,run}=ui,k=starts.findIndex(b=>t>=clock(b)-120&&t<clock(b+32)-130)
  const label=(s,x,y,size,color=white)=>text(s,x,y,size,color)
  const stamp=(t-chart.origin)/beat,osc=Math.sin(stamp*Math.PI)
  const next=starts.find(b=>b>stamp)
  const soon=next&&next-stamp<5

  c.save()
  box(13,13,334,95,ink)
  label(st.short?'单站速救':'夜航救援   '+Math.max(1,k+1,st.stage+1)+' / 3',80,39,15,ice)
  label('到家 '+st.saved.length+(st.short?'/4':'/12'),201,39,15,gold)
  label('同行 '+st.cargo.length,298,39,14)
  label('牵引',46,66,13)
  for(let j=0;j<st.limit;j++)rect(69+j*16,55,12,10,j<st.charge?ice:'#394962')
  if(k>=0)label('磁爪 ×'+st.magnet+'    护盾 ×'+st.shield,237,66,13)
  else if(st.cargo.length){
   label('送回家',158,66,12);rect(188,56,131,8,'#324464');rect(188,56,131*st.fuel/st.need,8,gold)
  }else label(run.score+' 分',252,66,14)
  const landing=k>=0&&stamp>starts[k]+28
  const msg=landing&&t>=until?'准备落地  ·  继续跟拍':k<0&&soon?'准备起飞  ·  不松手，继续跟拍':t<until?lastMsg:k>=0?'左右躲雷  ·  金色上滑接猫  ·  其余跟箭头':st.cargo.length?'命中蓄力送回家  ·  Perfect 双倍进度':'跟着箭头滑  ·  Perfect 储存牵引'
  label(msg,180,92,13,t<until||soon||landing?gold:white)
  c.globalAlpha=1-lift(t)
  for(let j=0;j<Math.min(4,st.cargo.length);j++)kitten(c,29+j*23,133,.51,st.cargo[j],quiet?0:osc*1.3)
  c.restore()
 }
 function result(c,ui){
  const {box,text,rect,run}=ui
  const n=st.saved.length
  rect(0,0,360,640,'#060a20e6')
  box(18,97,324,419,ink)
  text(auto?'救援演示结束':n===(st.short?4:12)?'全员到家':n>=8?'星港重逢':n>=4?'小队归航':n?'点亮第一盏灯':'夜航未竟',180,152,25,gold)
  text('送达 '+n+(st.short?' / 4':' / 12')+'    ·    '+run.score+' 分',180,188,16,white)
  for(let i=0;i<6;i++){
   const x=81+(i%3)*99,y=234+Math.floor(i/3)*79
   const now=wonMask&(1<<i),seen=profile.seen&(1<<i)
   kitten(c,x,y,1.09,now||seen?i:-1)
   text(now||seen?names[i]:'?',x,y+34,13,now?gold:'#92a4bb')
  }
  text(auto?'演示不写入图鉴':st.settled?'图鉴 '+count()+'/6    ·    最佳送达 '+(st.short?profile.shortBest:profile.best)+' 只':'无法写入本机图鉴',180,382,14,ice)
  text('飞行 Perfect '+st.flightPerfect+'/'+(st.short?24:72)+'   ·   躲雷 '+st.dodges+'   ·   接猫 '+st.catches,180,411,13,white)
  box(79,426,202,42,'#90508c')
  text('返回首页',180,453,16,white)
  text('换条航线，再接一队小猫',180,493,13,white)
 }
 const abilities=['牵引上限 +1','磁爪 +1','护盾 +1','护送更快','青星补两格','送达多 500 分']
 let viewed=-1
 function choose(x,y){
  if(y>498)return false
  const col=Math.floor((x-21)/106),row=Math.floor((y-171)/120)
  if(col>=0&&col<3&&row>=0&&row<2){
   const i=col+3*row
   viewed=i
   if(profile.seen&(1<<i)){
    profile.buddy=profile.buddy===i+1?0:i+1
    try{storage.set(key,JSON.stringify(profile))}catch(e){}
   }
  }
  return true
 }
 function album(c,ui){
  const {text,rect,box}=ui
  rect(0,0,360,640,'#090e26d9')
  text('星港猫舍',180,80,27,ice)
  text('已送回 '+count()+' / 6 种  ·  点选一只搭档出航',180,114,14,white)
  for(let j=0;j<6;j++){
   const x=74+(j%3)*106,y=219+Math.floor(j/3)*120,seen=profile.seen&(1<<j)
   const active=profile.buddy===j+1
   box(x-47,y-48,94,109,active?'#834986':ink,active?gold:ice)
   kitten(c,x,y-12,1.13,seen?j:-1)
   text(seen?names[j]:'未遇见',x,y+22,14,active?gold:white)
   text(abilities[j],x,y+44,11,seen?ice:'#98a0bb')
  }
  const buddy=profile.buddy-1
  text(viewed>=0&&!(profile.seen&(1<<viewed))?'先把它送回家，就能邀请它同行':buddy>=0?names[buddy]+' 同行  ·  '+abilities[buddy]:'点亮的猫咪可带入下一局',180,449,15,gold)
  text('整曲最佳 '+profile.best+'/12    ·    单站最佳 '+profile.shortBest+'/4',180,477,13,white)
  box(65,516,230,49,'#90508c');text('返回首页',180,547,17,white)
 }
 return {album,choose,companion:()=>profile.buddy?names[profile.buddy-1]:'',shortEnd:t=>st.short&&t>=clock(96),isShort:()=>st.short,start,offer,wave:i=>waves[i],lift,sky,convoy,caught,storm,hit,draw,finish,result,
  stats:()=>({...st,saved:st.saved.slice(),cargo:st.cargo.slice()}),count,profile,kitten}
}
if(typeof module!=='undefined')module.exports=createRescue
