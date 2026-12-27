// Project the authored swipe path onto three lanes. Alternatives only mirror
// the horizontal pair of an isolated four-note phrase, never a trace.
function makeRails(chart,links){
 const a=chart.notes,beat=60000/chart.bpm,dx=d=>(d==='RIGHT')-(d==='LEFT')
 const gates=[],fork=[],base=[]
 let x=0,last=-Infinity
 for(let i=0;i<a.length;i++){
  const n=a[i],d=dx(n.direction)
  if(!x&&d&&n.time>4900&&n.time-last>11500&&i+3<a.length&&
    !dx(a[i-1]&&a[i-1].direction)&&!dx(a[i+1].direction)&&dx(a[i+2].direction)===-d&&!dx(a[i+3].direction)&&
    a.slice(i,i+4).every((v,j)=>!links[i+j]&&(!j||v.time-a[i+j-1].time>=370))&&
    !(chart.cuts||[]).some(t=>t>=n.time-900&&t<a[i+3].time)){
   const g={start:i,number:gates.length+1}
   gates.push(g);last=n.time
   for(let j=0;j<4;j++)fork[i+j]=g
  }
  x=Math.max(-1,Math.min(1,x+d));base.push(x)
 }
 const paintCache={}
 let from,to,at,state,flash,chosen,unlit,ringAt
 function reset(){
  from=to=0;at=ringAt=-Infinity;flash=null;chosen={};unlit=0
  state={left:0,right:0,rings:0,extra:0,won:0,choices:gates.length}
 }
 reset()
 function row(i){
  const g=fork[i],side=g&&chosen[g.start]&&chosen[g.start].side
  return side&&i<g.start+2?side:base[i]||0
 }
 function direction(i){
  const g=fork[i]
  if(g&&chosen[g.start]&&i===g.start+2)return chosen[g.start].side===1?'LEFT':'RIGHT'
  return a[i]&&a[i].direction
 }
 const open=i=>!!fork[i]&&fork[i].start===i
 function accept(i,dir){return open(i)?!!dx(dir):direction(i)===dir}
 function bot(i){return open(i)?(fork[i].number%2?'LEFT':'RIGHT'):direction(i)}
 function offset(t){
  const v=Math.max(0,Math.min(1,(t-at)/174))
  return 94*(from+(to-from)*v*v*(3-2*v))
 }
 function hit(i,dir,grade,t,run,trip){
  const g=fork[i],good=grade!=='MISS',stamp=a[i].time
  if(open(i)){
   const side=good?dx(dir):dx(a[i].direction)
   chosen[i]={side,when:t,hits:0,perfect:0,valid:good}
   if(good)state[side<0?'left':'right']++
  }
  const target=row(i)
  if(good&&target!==to){from=offset(t)/94;to=target;at=t}
  if(flash&&stamp>flash.until)flash=null
  if(good){
   if(stamp-ringAt>8*beat+15)unlit=0
   if(!unlit)ringAt=stamp
   unlit|=1<<(target+1)
   if(unlit===7){unlit=0;state.rings++;state.extra+=800;run.score+=800;ringAt=stamp
    if(!g)flash={text:'三星连线  +800',until:stamp+690}}
  }
  if(g){
   const q=chosen[g.start]
   if(good)q.hits++
   if(grade.startsWith('PERFECT'))q.perfect++
   if(i===g.start+3&&q.valid&&!(trip&&trip.offer(g.start)>=0)){
    let msg='路线结束'
    if(q.side<0&&q.hits>=3){
     state.won++
     if(run.end>=stamp){run.end+=beat*2;msg='共鸣延长  2 拍'}
     else if(run.energy+25>=100){run.energy=0;run.bursts++;run.end=stamp+16*beat;msg='星光共鸣  ×2'}
     else {run.energy+=25;msg='星光  +25%'}
    }else if(q.side>0&&q.perfect>=3){
     state.won++;state.extra+=2500;run.score+=2500;msg='金轨  +2500'
    }else msg=q.side>0?'金轨  '+q.perfect+'/3 Perfect':'青轨  '+q.hits+'/3 命中'
    flash={text:msg,until:stamp+940}
   }
  }
 }
 function draw(c,t,i,ui,overlay){
  const {urban,line,notes,colors,quiet,marked,text,linked,route,traceAt,delta,age}=ui
  const cyan=urban?'#65f9ed':'#8bfff3',gold='#ffe188',ink=urban?'#101835':'#392950'
  const fade=v=>Math.min(1,Math.max(0,v))
  const Y=j=>line+(t-a[j].time)*238/chart.previewMs
  const X=(l,y)=>180+l*(72+23*fade((y-184)/238))
  const id=d=>['','UP','DOWN','LEFT','RIGHT'].indexOf(d)
  function path(points,color,w,fill=false){
   c.beginPath();for(const [x,y] of points)c.lineTo(x,y)
   if(fill){c.fillStyle=color;c.fill()}else{c.strokeStyle=color;c.lineWidth=w;c.stroke()}
  }
  function dot(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
  function pill(x,y,w,h,col){
   c.fillStyle=col;c.beginPath()
   c.arc(x+w/2-h/2,y,h/2,-Math.PI/2,Math.PI/2)
   c.arc(x-w/2+h/2,y,h/2,Math.PI/2,Math.PI*1.5);c.fill()
  }
  function caption(s,x,y,w,color,size=12){
   pill(x,y,w,23,ink);text(s,x,y+4,size,color)
  }
  const arrow={LEFT:'←',RIGHT:'→',UP:'↑',DOWN:'↓'}
  c.save();c.lineJoin='round';c.lineCap='round'
  const g=fork[i],gate=open(i),next=row(i)
  if(!overlay){
  for(let l=-1;l<=1;l++){
   const x=X(l,line),top=X(l,184),lit=i<a.length&&(gate?l!==0:l===next)
   c.globalAlpha=urban?.97:.83
   const col=gate&&l===1?gold:cyan
   const key=ink+col+lit
   if(!paintCache[key]){
   const grad=c.createLinearGradient(0,178,0,520)
   grad.addColorStop(0,ink+'00');grad.addColorStop(.2,ink+'ef');grad.addColorStop(.75,ink+'fa');grad.addColorStop(1,ink+'00')
   const edge=c.createLinearGradient(0,184,0,480)
   edge.addColorStop(0,'#75cfff00');edge.addColorStop(.31,lit?col+'83':'#95bcf84a');edge.addColorStop(.81,lit?col+'bd':'#95bcf889');edge.addColorStop(1,'#95bcf800')
   paintCache[key]={grad,edge}
   }
   const {grad,edge}=paintCache[key]
   path([[top-34,180],[top+34,180],[x+46,422],[180+l*106+51,520],[180+l*106-51,520],[x-46,422]],grad,0,true)
   c.globalAlpha=1
   for(const side of [-1,1])path([[top+side*34,184],[x+side*46,422],[180+l*106+side*51,490]],edge,1.4)
   c.globalAlpha=lit?.18:.05
   path([[top,201],[x,420]],col,lit?3:1.5)
   c.globalAlpha=lit?.65:.32
   for(let k=0;k<4;k++){
    const y=207+(((quiet?0:t/beat)+k)*55%220)
    if(y>404)continue
    const xx=X(l,y)
    for(const side of [-1,1])path([[xx+side*27,y],[xx+side*31,y+3]],col,1.2)
   }
   c.globalAlpha=1
   const litStar=t-ringAt<=8*beat+15&&(unlit&(1<<(l+1)))
   path([[x-32,line],[x+32,line]],ink,8)
   path([[x-32,line],[x+32,line]],lit?col:'#8497ba',lit?4:2)
   const r=lit?7:5
   for(const side of [-1,1]){
    const a=x+side*37
    path([[a-r,line-r],[a,line],[a-r,line+r]].map(([xx,y])=>[a+(a-xx)*side,y]),lit?col:'#8396b8',2)
   }
   const wave=state.rings&&unlit===0?fade(1-(t-ringAt)/330):0
   const s=litStar?6:3+wave*3
   const y=line+10
   path([[x,y-s],[x+s*.31,y-s*.31],[x+s,y],[x+s*.31,y+s*.31],[x,y+s],[x-s*.31,y+s*.31],[x-s,y],[x-s*.31,y-s*.31]],litStar||wave>0?gold:'#8193ae',0,true)
   if(wave&&!quiet){
    c.globalAlpha=wave*.77
    path([[x-32,y+4],[x+32,y+4]],gold,1.5)
    c.globalAlpha=1
   }
  }
  c.globalAlpha=1
  // Never show the unchosen return direction. Both paths share the vertical note.
  let end=i
  while(end<a.length&&Y(end)>=184){
   const f=fork[end]
   if(ui.trip&&ui.trip.isShort()&&end>=80)break
   if(f&&end>=f.start+2&&!chosen[f.start])break
   end++
  }
  function laneX(j,y){
   const f=fork[j]
   if(f&&j===f.start+1){
    const q=chosen[f.start]
    if(!q)return 180
    return 180+(X(q.side,y)-180)*fade((t-q.when)/117)
   }
   return X(row(j),y)
  }
  for(let j=i;j<end;j++){
   const y=Y(j),x=laneX(j,y)
   if(open(j))continue
   if(j===i||!open(j-1)){
    const y0=j===i?line:Y(j-1),x0=j===i?180+to*95:laneX(j-1,y0)
    const solid=linked[j]&&linked[j]===linked[j-1]
    c.globalAlpha=solid?.88:j===i?.65:.35
    const p=[[x0,y0],[x0+(x-x0)*.5,(y+y0)*.5],[x,y]]
    path(p,ink,solid?7:5);path(p,solid?cyan:'#bcd2ee',solid?3:1.8)
   }
  }
  for(let j=end-1;j>=i;j--){
   const y=Y(j),x=laneX(j,y),focus=j===i,rank=j-i
   const z=(focus?.94:rank===1?.83:.75)*(.87+.13*fade((y-184)/238))
   c.globalAlpha=fade((y-184)/29)*(focus?1:rank===1?.81:.53)*(focus?1-.66*fade((y-429)/18):1)
   const wave=ui.trip&&ui.trip.wave(j)
   if(wave&&wave.storm&&!open(j))ui.trip.storm(c,X(row(j-1),y),y,.77*z)
   if(open(j)){
    const a=X(-1,y),b=X(1,y)
    path([[a,y],[b,y]],'#bdcadb',1.5)
    for(const l of [-1,1]){
     const xx=X(l,y),col=l===1?gold:cyan
     pill(xx,y,74,36,ink);pill(xx,y,69,31,col)
     text(ui.trip&&ui.trip.offer(j)>=0?(l===1?'护盾 →':'← 磁爪'):l===1?'高分 →':'← 充能',xx,y+5,14,ink)
    }
    if(wave)ui.trip.storm(c,180,y,.64)
    else caption('任选',180,y,48,'#fff',12)
   }else{
    const k=id(direction(j))
    const cat=wave&&wave.cat>=0
    if(notes)notes.draw(c,k,x,y,z,cat?gold:wave&&k===1?cyan:colors[k],focus?1:0,quiet,cat?ui.trip:null,wave)

   }
   if(marked&&marked[j]){
    const sx=open(j)?180:x+35,sy=y-14
    dot(sx,sy,8,ink);text('★',sx,sy+4,12,gold)
   }
  }
  c.globalAlpha=1
  if(i<a.length){
   const dy=line-Y(i)
   if(dy>0&&dy<90){
    for(const l of gate?[-1,1]:[next]){
     const x=X(l,line),w=11+dy*.24
     path([[x-w,line],[x+w,line]],'#fff',2)
    }
   }
  }
  c.restore();return
  }
  // Hints stay in the gutter beneath the line, outside all three note columns.
  if(route){
   const r=route,j=Math.min(r.steps.length-1,Math.max(0,i-r.start))
   const col=cyan
   pill(180,458,258,32,ink)
   text(r.title,89,463,13,col)
   const pitch=Math.min(29,152/r.steps.length)
   for(let k=0;k<r.steps.length;k++){
    const x=211+(k-(r.steps.length-1)/2)*pitch
    if(k===j)dot(x,458,11,col)
    text(arrow[r.steps[k].direction],x,464,17,k===j?ink:k<j?'#8794ac':'#fff')
   }
  }else if(g&&ui.trip&&ui.trip.offer(g.start)>=0){
   if(gate)caption('磁爪补救   ←   任选   →   护盾挡雷',180,459,266,'#fff')
   else caption('装备随队  ·  继续跟拍',180,459,184,cyan)
  }else if(gate){
   caption('←  3 命中   +25% 星光',103,459,144,cyan)
   caption('3 Perfect   +2500  →',257,459,144,gold)
  }
  else if(g&&chosen[g.start]&&chosen[g.start].valid){
   const q=chosen[g.start]
   caption(q.side<0?'青轨   命中 '+q.hits+' / 3':'金轨   Perfect '+q.perfect+' / 3',180,459,165,q.side<0?cyan:gold)
  }else if(t-traceAt<370)caption('连滑完成',180,459,103,cyan)
  else if(flash&&t<flash.until)caption(flash.text,180,459,158,gold)
  else if(delta!=null&&Math.abs(delta)>35&&age>=0&&age<350)caption((delta>0?'晚 ':'早 ')+Math.abs(delta)+' ms',180,459,94,'#fff')
  else if(i<4)caption('左右换轨  ·  上下原轨  ·  任意位置滑',180,459,239,'#fff')
  c.restore()
 }
 function home(c,t,ui){
  const {urban,cat,notes,multi,quiet,best,text,selected,rescue}=ui
  const cyan='#77f6ee',gold='#ffe29c',white='#f4f8ff',ink='#0b142c'
  const beatTime=t/beat,phase=beatTime%1,bump=(1-phase)**3
  function poly(p,color,w){
   c.beginPath();for(const [x,y] of p)c.lineTo(x,y)
   if(w){c.strokeStyle=color;c.lineWidth=w;c.stroke()}else{c.closePath();c.fillStyle=color;c.fill()}
  }
  function cut(x,y,w,h,bg,r=10){
   poly([[x+r,y],[x+w,y],[x+w,y+h-r],[x+w-r,y+h],[x,y+h],[x,y+r]],bg)
  }
  function btn(x,y,w,h,bg,edge){
   cut(x,y,w,h,edge);cut(x+1,y+1,w-2,h-2,bg,9)
  }
  function title(value,x,y,z,color,weight=700){
   c.fillStyle=color;c.textAlign='center';c.font=weight+' '+z+'px system-ui,sans-serif';c.fillText(value,x,y)
  }
  c.save()
  const shade=c.createLinearGradient(0,0,0,640)
  shade.addColorStop(0,'#090e28ef');shade.addColorStop(.35,urban?'#080c2222':'#080c2255')
  shade.addColorStop(.58,'#0d1632d9');shade.addColorStop(1,'#090e23')
  c.fillStyle=shade;c.fillRect(0,0,360,640)
  title(urban?'C L O U D C A T     /     0 7':'C L O U D C A T     /     0 1',180,33,11,cyan)
  title(selected?'夜 航 救 援':'INSOMNIA',180,86,selected?38:46,white,900)
  title(selected?'INSOMNIA    /    Craig David    ·    03:27':'Craig David     ·     125.4 BPM     ·     03:27',180,110,13,'#d3daef',550)
  for(const l of [-1,0,1]){
   if(!selected&&!multi&&l!==0)continue
   const x=180+l*103,y=180
   const color=l===1?gold:cyan
   c.globalAlpha=.65
   poly([[180+l*32-14,y],[180+l*32+14,y],[x+45,359],[x-45,359]],ink)
   c.globalAlpha=.55
   for(const sign of [-1,1])poly([[180+l*32+sign*14,y],[x+sign*45,359]],color,1)
   c.globalAlpha=1
   const step=(beatTime*.5+(l===0?.66:0))%1
   const u=quiet?.36:step*step
   const cx=180+l*(32+71*u),cy=y+u*179
   c.globalAlpha=quiet?.9:Math.min(1,step*5,(1-step)*6)
   if(l&&selected)rescue.kitten(c,cx,cy,.75+.4*u,l>0?1:0)
   else if(l)notes.draw(c,l===1?4:3,cx,cy,.49+.33*u,color,.6,quiet)
   c.globalAlpha=1
   poly([[x-32,358],[x+32,358]],color,2+bump)
  }
  cat.pace(0,beatTime,0,0)
  cat.draw(c,180,344,t,1.27,false,urban,!quiet)
  const active=selected?0:multi?1:2
  for(let i=0;i<3;i++){
   btn(24+i*106,378,100,40,i===active?cyan:ink,i===active?cyan:'#45506e')
   title(['夜航救援','三轨分岔','经典单轨'][i],74+i*106,403,14,i===active?ink:white)
  }
  if(selected){
   title('跟拍充能  ·  飞行接猫  ·  护送回家',180,444,15,white)
   title('全程跟拍不松手，左右躲雷，金色 ↑ 接猫',180,469,13,cyan)
   btn(24,483,178,32,ink,'#4a577e')
   title('猫舍 '+rescue.count()+'/6   ·   '+(rescue.companion()||'选择搭档')+'  ›',113,504,13,gold)
   btn(211,483,125,32,ink,'#4a577e')
   title('单站速救  46s',273,504,13,cyan)
  }else{
  title(multi?'左右换轨，上下原轨。双箭头只选一边。':'单指随处滑动，箭头中心到线时转向。',180,446,14,white)
  if(multi){
   title('←  3 命中  +25% 星光',99,474,13,cyan)
   title('3 Perfect  +2500  →',261,474,13,gold)
  }else title('连滑时跟着点亮的箭头画圈，无需抬手',180,474,13,cyan)
  title(best?'个人最佳   '+best+' 分':multi?'8 拍内点亮三轨   +800 分':'困难   ·   '+a.length+' 个音符',180,505,13,'#bfcae0',500)
  }
  btn(24,524,193,53,cyan,cyan)
  title(selected?'整曲救援   ›':'开始挑战   ›',120,558,19,ink)
  btn(225,524,111,53,'#321e45','#ff97d8')
  title('Boss 战',280,557,17,'#ffb9e1')
  title('自动演示',94,611,14,white)
  title('练习与设置',264,611,14,white)
  poly([[180,599],[180,613]],'#48526b',1)
  c.restore()
 }
 return {home,reset,hit,accept,bot,offset,draw,row,direction,open,gates,stats:()=>({...state})}
}
if(typeof module!=='undefined')module.exports=makeRails
