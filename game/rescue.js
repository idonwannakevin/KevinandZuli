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
 const offer=i=>[5,133,286].indexOf(i)
 const omitted=i=>i>=24&&i<48||i>=144&&i<168||i>=298&&i<322
 const where=t=>starts.findIndex(b=>t>=clock(b)&&t<clock(b+29))
 let st,waves,slot,auto,from,at,drag,lock,prior,lastMsg,until,committed,wonMask,capture
 function start(demo,short=false,seed=Math.floor(Math.random()*4294967296)){
  st={short,buddy:profile.buddy,limit:profile.buddy===1?4:3,need:profile.buddy===4?12:16,stage:-1,beatHits:0,charge:0,fuel:0,saved:[],cargo:[],gear:[],shield:0,magnet:0,
      strikes:0,pulls:0,missed:0,score:0,seed,settled:false}
  slot=0;from=0;at=-999;prior=-1;drag=null;lock=-1;auto=demo;until=0;capture=null;wonMask=0;committed=false
  waves=[]
  function rand(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed*n/4294967296)}
  const offset=rand(6)
  for(let k=0;k<3;k++){
   let pos=0,n=0
   const cats=[[1,4,7,10],[1,3,7,10],[0,4,7,11]][k]
   for(let j=0;j<12;j++){
    const cat=cats.includes(j)
    const step=rand(3)
    pos=pos===0?(rand(2)?1:-1):step===0&&j>0?pos:0
    const bad=[-1,0,1].filter(l=>l!==pos)
    const storm=bad[rand(2)]
    waves.push({k,j,t:clock(starts[k]+4+j*2),safe:pos,storm,
     double:k>0&&!cat&&(j===5||j===9||k===2&&j===2),
     cat:cat?(offset+4*k+n++)%6:-1})
   }
  }
 }
 const say=(s,t,life=810)=>{lastMsg=s;until=t+life}
 function hit(i,dir,g,t,run){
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
 function x(t){
  const v=Math.max(0,Math.min(1,(t-at)/128))
  return from+(slot*102-from)*v*v*(3-2*v)
 }
 function steer(l,t){
  l=Math.min(1,Math.max(-1,l))
  if(l!==slot){from=x(t);slot=l;at=t}
 }
 function nextCat(t){return waves.find(w=>!w.done&&w.cat>=0&&w.t>=t-50&&w.t-t<=beat*4)}
 function input(d,t){
  if(auto||where(t)<0)return
  if(d==='LEFT'||d==='RIGHT')steer(slot+(d==='LEFT'?-1:1),t)
  if(d==='UP'){
   const target=nextCat(t)
   if(!target||lock===target.t||!st.charge)return
   st.charge--;lock=target.t;say('牵引锁定',t,540)
   if(sound)sound.play('GREAT')
  }
 }
 function pointer(px,py,t,down){
  if(down||!drag){drag={x:px,y:py};return}
  const dx=px-drag.x,dy=py-drag.y
  if(dy<-19&&-dy>Math.abs(dx)*1.15){input('UP',t);drag={x:px,y:py};return}
  if(Math.abs(dx)>=23){
   input(dx>0?'RIGHT':'LEFT',t)
   drag={x:px,y:py}
  }
  if(py>drag.y)drag.y=py
 }
 function danger(w,l){return l===w.storm||w.double&&l!==w.safe}
 function update(t,run){
  if(!Number.isFinite(t))return
  const k=where(t)
  if(k!==prior){
   prior=k;drag=null;lock=-1;slot=0;from=0;at=-999;until=0
   if(k>=0){
    st.stage=k;st.shield=st.gear.filter(g=>g===1).length+Number(st.buddy===3);st.magnet=st.gear.filter(g=>g===0).length+Number(st.buddy===2)
    if(st.gear[k]===1)for(const w of waves)if(w.k===k){w.safe*=-1;w.storm*=-1}
   }
  }
  if(k<0)return
  for(const w of waves){
   if(w.done||w.k!==k)continue
   if(auto&&t>=w.t-300)steer(w.safe,t)
   if(t<w.t)continue
   w.done=true
   const crash=danger(w,slot)
   let msg=''
   if(crash){
    if(st.shield){st.shield--;msg='护盾挡住雷云'}
    else if(st.charge){st.charge--;st.strikes++;msg='雷击 · 牵引 −1'}
    else if(st.cargo.length){
     const lost=st.cargo.pop();st.strikes++
     const back=waves.find(v=>v.k===k&&v.j>w.j&&v.cat<0)
     if(back){back.cat=lost;back.retry=true;msg='失散小猫再次出现'}
     else msg='遇雷 · 失散 1 只'
    }else{st.strikes++;msg='避开红色雷云'}
   }
   if(w.cat>=0){
    const pull=lock===w.t
    const magnet=!crash&&!pull&&slot!==w.safe&&Math.abs(slot-w.safe)===1&&st.magnet>0
    if(slot===w.safe||pull||magnet){
     if(magnet)st.magnet--
     if(pull)st.pulls++
     st.cargo.push(w.cat);capture={t:w.t,x:180+w.safe*102}
     if(!w.retry){run.score+=400;st.score+=400}
     msg=(msg?msg+' · ':'')+(magnet?'磁爪接到':pull?'牵引接到':'接到')+names[w.cat]
     if(sound&&t-w.t<120)sound.play('PERFECT+')
    }else{st.missed++;if(!msg)msg='小猫错过了'}
   }else if(slot===w.safe){
    st.charge=Math.min(st.limit,st.charge+(st.buddy===5?2:1));run.score+=120;st.score+=120
    if(sound&&t-w.t<120)sound.play('GOOD')
   }
   if(msg)say(msg,t,740)
  }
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
  const {text,box,rect,cat,urban,quiet,run}=ui,k=where(t)
  const label=(s,x,y,size,color=white)=>text(s,x,y,size,color)
  const stamp=(t-chart.origin)/beat,osc=Math.sin(stamp*Math.PI)
  const next=starts.find(b=>b>stamp)
  const soon=next&&next-stamp<5
  const pickup=nextCat(t)
  c.save()
  box(13,13,334,95,ink)
  label(st.short?'单站速救':'夜航救援   '+Math.max(1,st.stage+1)+' / 3',80,39,15,ice)
  label('到家 '+st.saved.length+(st.short?'/4':'/12'),201,39,15,gold)
  label('同行 '+st.cargo.length,298,39,14)
  label('牵引',46,66,13)
  for(let j=0;j<st.limit;j++)rect(69+j*16,55,12,10,j<st.charge?ice:'#394962')
  if(k>=0)label('磁爪 ×'+st.magnet+'    护盾 ×'+st.shield,237,66,13)
  else if(st.cargo.length){
   label('送回家',158,66,12);rect(188,56,131,8,'#324464');rect(188,56,131*st.fuel/st.need,8,gold)
  }else label(run.score+' 分',252,66,14)
  const msg=t<until?lastMsg:k>=0&&stamp>starts[k]+26?'回到跑道  ·  准备跟拍':k>=0?'左右拖动驾驶  ·  上滑牵引小猫':soon?'准备飞行  ·  左右拖动躲雷云':st.cargo.length?'命中蓄力送回家  ·  Perfect 双倍进度':'跟着箭头滑  ·  Perfect 储存牵引'
  label(msg,180,92,13,t<until||soon?gold:white)
  if(k<0){
   if(st.cargo.length){
    for(let j=0;j<Math.min(4,st.cargo.length);j++)kitten(c,29+j*23,133,.51,st.cargo[j],osc*1.3)
   }
   c.restore();return
  }
  const remain=starts[k]+32-stamp
  const band=c.createLinearGradient(0,124,0,578)
  band.addColorStop(0,ink+'20');band.addColorStop(.22,ink+'dc');band.addColorStop(1,ink+'c7')
  for(const l of [-1,0,1]){
   const x=180+l*102
   c.fillStyle=band;c.fillRect(x-49,145,98,429)
   c.fillStyle=slot===l?'#73ffff22':'#a2c2ff09';c.fillRect(x-48,155,96,405)
   c.fillStyle=slot===l?ice:'#536b89';c.fillRect(x-43,485,86,3)
  }
  label(remain<7?'准备跟拍  '+Math.ceil(remain):'飞行区  ·  接猫，避开红色雷云',180,139,15,white)
  for(const w of waves){
   if(w.done||w.k!==k)continue
   const p=1-(w.t-t)/(beat*4)
   if(p<0)continue
   const y=182+304*p
   for(const l of [-1,0,1]){
    const xx=180+l*102
    if(danger(w,l)){
     c.save();c.translate(xx,y);c.scale(.82+.18*p,.82+.18*p)
     c.fillStyle='#91304e';c.strokeStyle=rose;c.lineWidth=2
     c.beginPath();c.moveTo(-22,12);c.bezierCurveTo(-48,10,-35,-17,-19,-11);c.bezierCurveTo(-12,-37,16,-27,19,-10);c.bezierCurveTo(44,-13,42,15,21,12);c.closePath();c.fill();c.stroke()
     c.fillStyle=white;c.beginPath();for(const [a,b] of [[1,-15],[-11,3],[-2,3],[-6,19],[11,-3],[3,-3],[8,-15]])c.lineTo(a,b);c.fill();c.restore()
    }else if(w.safe===l){
     if(w.cat>=0){
      const locked=lock===w.t
      if(locked){
       c.beginPath();c.moveTo(180+x(t),506);c.lineTo(xx,y);c.strokeStyle=ice;c.lineWidth=2;c.stroke()
      }
      c.beginPath();c.arc(xx,y,27+2*p,0,Math.PI*2);c.strokeStyle=locked?ice:gold;c.lineWidth=2;c.stroke()
      kitten(c,xx,y,1.12,w.cat)
      if(w.retry)label('再接',xx,y+45,13,gold)
     }else{
      c.fillStyle=ice;c.beginPath();for(const [a,b] of [[0,-13],[4,-4],[12,0],[4,4],[0,13],[-4,4],[-12,0],[-4,-4]])c.lineTo(xx+a,y+b);c.fill()
     }
    }
   }
  }
  cat.pace(.63,stamp,0,0)
  c.save();c.translate(180+x(t),565+3*osc)
  for(const side of [-1,1]){
   c.fillStyle=ice;c.beginPath();c.moveTo(side*10,-12);c.lineTo(side*52,-33);c.lineTo(side*42,-10);c.lineTo(side*11,2);c.fill()
   c.fillStyle='#68fcff65';c.fillRect(side*27-3,-8,6,22+osc*5)
  }
  c.restore()
  cat.draw(c,180+x(t),554+3*osc,t,.85,false,urban,!quiet)
  for(let j=0;j<st.cargo.length;j++){
   const end=180+(j-(st.cargo.length-1)/2)*27
   const p=!quiet&&capture&&j===st.cargo.length-1?Math.min(1,(t-capture.t)/290):1
   if(p<1)kitten(c,capture.x+(end-capture.x)*p,486+101*p-38*Math.sin(Math.PI*p),1.11-.5*p,st.cargo[j])
   else kitten(c,end,587,.61,st.cargo[j],osc*2)
  }
  label(pickup&&st.charge&&lock!==pickup.t?'↑ 上滑锁定  ·  可跨轨救援':'左右拖动换轨   ·   青星补充牵引',180,622,14,ice)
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
  text('牵引 '+st.pulls+' 次   ·   遇雷 '+st.strikes+' 次   ·   待送 '+st.cargo.length+' 只',180,411,13,white)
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
 return {album,choose,companion:()=>profile.buddy?names[profile.buddy-1]:'',shortEnd:t=>st.short&&t>=clock(96),isShort:()=>st.short,start,offer,omitted,where,hit,input,update,pointer,release:()=>{drag=null},draw,finish,result,
  stats:()=>({...st,saved:st.saved.slice(),cargo:st.cargo.slice()}),count,profile,kitten}
}
if(typeof module!=='undefined')module.exports=createRescue
