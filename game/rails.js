// Project the authored swipe path onto three lanes. Alternatives only mirror
// the horizontal pair of an isolated four-note phrase, never a trace.
function makeRails(chart,links){
 const a=chart.notes,beat=60000/chart.bpm,dx=d=>(d==='RIGHT')-(d==='LEFT')
 const gates=[],fork=[],base=[]
 let x=0,last=-Infinity
 for(let i=0;i<a.length;i++){
  const n=a[i],d=dx(n.direction)
  if(!x&&d&&n.time>4900&&(n.time-last>11500||chart.gentle&&n.id===286)&&i+3<a.length&&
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
  return 102*(from+(to-from)*v*v*(3-2*v))
 }
 function hit(i,dir,grade,t,run,trip){
  const g=fork[i],good=grade!=='MISS',stamp=a[i].time
  if(open(i)){
   const side=good?dx(dir):dx(a[i].direction)
   chosen[i]={side,when:t,hits:0,perfect:0,valid:good}
   if(good)state[side<0?'left':'right']++
  }
  const target=row(i)
  if(good&&target!==to){from=offset(t)/102;to=target;at=t}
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
 // A branch is a decision, not a prediction. Never expose its default side.
 function preview(i,trip){
  const steps=[]
  for(let j=i;j<Math.min(i+4,a.length);j++){
   if(trip&&trip.isShort()&&trip.shortEnd(a[j].time))break
   if(j>i&&a[j].time-a[j-1].time>beat*2.15)break
   if(open(j)){steps.push({index:j,choice:true});break}
   steps.push({index:j,lane:row(j),dir:direction(j)})
  }
  return steps
 }
 function feedback(i,t,ui){
  const g=fork[i],q=g&&chosen[g.start]
  if(q&&q.valid&&!(ui.trip&&ui.trip.offer(g.start)>=0))
   return q.side<0?'青轨   命中 '+q.hits+' / 3':'金轨   Perfect '+q.perfect+' / 3'
  if(flash&&t<flash.until)return flash.text
  if(t-ui.traceAt<370)return '连滑完成'
  if(!links[i]&&ui.delta!=null&&Math.abs(ui.delta)>35&&ui.age>=0&&ui.age<350)
   return (ui.delta>0?'晚 ':'早 ')+Math.abs(ui.delta)+' ms'
  return ''
 }
 // This clock is derived only from chart timestamps. Early input never
 // accelerates the next cue, and long rests never stretch a beat indefinitely.
 function approach(i,t){
  if(!a[i])return 0
  const gap=i?a[i].time-a[i-1].time:beat
  const span=Math.max(1,Math.min(beat*1.5,gap))
  return Math.max(0,Math.min(1,1-(a[i].time-t)/span))
 }
 function draw(c,t,i,ui,overlay){
  const {urban,line,notes,colors,quiet,marked,text,route}=ui
  const cyan=urban?'#65f9ed':'#8bfff3',gold='#ffe188',ink=urban?'#101835':'#392950'
  const fade=v=>Math.min(1,Math.max(0,v))
  const Y=j=>line+(t-a[j].time)*238/chart.previewMs
  const X=(l,y)=>180+l*(62+33*fade((y-184)/238)+8*fade((y-422)/185))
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
  const steps=ui.steps||(ui.steps=preview(i,ui.trip))
  const visible=steps.length>0&&a[i].time-t<=chart.previewMs+160
  c.save();c.lineJoin='round';c.lineCap='round'
  const gate=open(i),next=row(i)
  const progress=approach(i,t)
  const wave=visible&&ui.trip&&ui.trip.wave(i)
  const accent=wave&&wave.cat>=0?gold:cyan
  // The final few pixels merge into the fixed centre arrow. Y is unchanged.
  function project(l,y){
   const u=fade((y-line+77)/77)
   return 180+(X(l,y)-180)*(1-u*u*(3-2*u))
  }
  if(!overlay){
  // Three raised decks. The camera, decks, note centres and jump
  // endpoints use the same cross-sections at the horizon, line and feet.
  const air=ui.air||0,clock=quiet?0:(t-(chart.origin||0))/beat
  const depth=y=>fade((y-184)/456)
  const width=y=>24+depth(y)*18
  const edge=(l,y,d,inset=0)=>[X(l,y)+d*(width(y)-inset),y]
  const sections=[184,422,607,640]
  const pulse=Math.pow(1-((clock%1+1)%1),3)
  for(let l=-1;l<=1;l++){
   const x=X(l,line),lit=visible&&(gate?l!==0:l===next)
   const col=gate&&l===1?gold:cyan
   const key=ink+col+lit
   if(!paintCache[key]){
    const grad=c.createLinearGradient(0,177,0,640)
    grad.addColorStop(0,urban?'#31345a':'#5e69a0')
    grad.addColorStop(.42,urban?'#192241':'#3e5287')
    grad.addColorStop(1,urban?'#1a2344':'#384479')
    paintCache[key]=grad
   }
   function strip(d,w,z){
    return sections.map(y=>edge(l,y,d,w)).concat(sections.slice().reverse().map(y=>edge(l,y,d,z)))
   }
   c.globalAlpha=1-air
   for(const d of [-1,1])path(strip(d,-5,2),'#0a142d',0,true)
   const deck=sections.map(y=>edge(l,y,-1)).concat(sections.slice().reverse().map(y=>edge(l,y,1)))
   path(deck,paintCache[key],0,true)
   const top=X(l,184)
   path([[top-23,184],[top-18,173],[top+18,173],[top+23,184]],urban?'#292d53':'#556092',0,true)
   path([[top-18,173],[top+18,173]],lit?col:'#809bc4',1.5)
   for(const d of [-1,1])path([[top+d*19,174],[top+d*24,184]],'#8195b7',2)
   c.globalAlpha=(1-air)*.46
   for(let j=0;j<10;j++){
    const u=((j+clock*.63+10)%10)/10,y=184+456*u*u
    path([edge(l,y,-1,4),edge(l,y,1,4)],'#63749a',.6)
    if(u>.75){
     const x=X(l,y)
     path([[x-8,y+5],[x,y],[x+8,y+5]],'#8da6c2',2)
    }
   }
   for(const d of [-1,1]){
    c.globalAlpha=1-air
    path(strip(d,0,4),urban?'#405077':'#94afd1',0,true)
    path(sections.map(y=>edge(l,y,d,0)),lit?'#7ca9bb':'#7884a2',lit?1.35:1)
    path(sections.map(y=>edge(l,y,d,7)),'#9ccbe23c',1)
    for(let j=0;j<8;j++){
     const v=((j+clock*.49+8)%8)/8,y=185+447*v*v,h=3+v*13
     c.globalAlpha=(1-air)*(lit?.42+.10*pulse:.23)
     path([edge(l,y,d,2),edge(l,y+h,d,2)],lit?col:'#c6dfff',1.8+v)
    }
   }
   if(air>0){
    c.globalAlpha=air*.21
    path(deck,ink,0,true)
   }
   c.globalAlpha=1
  }
  c.globalAlpha=1
  // Never show the unchosen return direction. Both paths share the vertical note.
  let end=i
  while(end<a.length&&Y(end)>=184){
   const f=fork[end]
   if(ui.trip&&ui.trip.isShort()&&ui.trip.shortEnd(a[end].time))break
   if(f&&end>f.start&&!chosen[f.start])break
   end++
  }
  function laneX(j,y){return project(row(j),y)}
  function ribbon(x0,y0,x1,y1,rank,color){
   const h=y0-y1
   if(h<=2)return
   const bend=Math.min(h*.40,48),w=rank<2?3:2
   const alpha=fade((y1-184)/28)
   const start=[.40,.33,.23,.13][rank],finish=[.72,.60,.34,.19][rank]
   c.globalAlpha=alpha*(start+(finish-start)*progress)
   c.beginPath();c.moveTo(x0,y0)
   c.bezierCurveTo(x0,y0-bend,x1,y1+bend,x1,y1)
   c.strokeStyle=ink;c.lineWidth=w+2;c.stroke()
   c.strokeStyle=color;c.lineWidth=w;c.stroke()
   // Illuminate only the travelled fraction of the incoming curve.
   if(rank===0&&progress>0){
    c.save();c.beginPath();c.rect(0,y1,360,h*progress);c.clip()
    c.globalAlpha=alpha;c.beginPath();c.moveTo(x0,y0)
    c.bezierCurveTo(x0,y0-bend,x1,y1+bend,x1,y1)
    c.strokeStyle=color;c.lineWidth=4;c.stroke();c.restore()
   }
  }
  for(let k=steps.length-1;k>=0;k--){
   const j=i+k
   if(j>=end)continue
   const y=Y(j),py=k?Math.min(line,Y(j-1)):line
   if(open(j)){
    for(const l of [-1,1]){
     const px=k?laneX(j-1,py):X(l,line)
     ribbon(px,py,X(l,y),y,k,l===1?gold:cyan)
    }
   }else{
    const x=laneX(j,y)
    ribbon(k?laneX(j-1,py):180,py,x,y,k,k===0?accent:k===1?cyan:'#badfe8')
   }
  }
  for(let j=end-1;j>=i;j--){
   const y=Y(j),x=laneX(j,y),focus=j===i,rank=j-i
   const dissolve=fade((line-y-35)/31)
   if(!dissolve)continue
   const z=(focus?.85:rank===1?.76:.68)*(.87+.13*fade((y-184)/238))*(.60+.40*dissolve)
   c.globalAlpha=fade((y-184)/29)*(focus?.83:rank===1?.66:rank===2?.45:rank===3?.32:.21)*dissolve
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
    if(notes)notes.draw(c,k,x,y,z,cat?gold:wave&&k===1?cyan:colors[k],focus?.42:0,quiet,cat?ui.trip:null,wave)

   }
   if(marked&&marked[j]){
    const sx=open(j)?180:x+35,sy=y-14
    dot(sx,sy,8,ink);text('★',sx,sy+4,12,gold)
   }
  }
  c.restore();return
  }
  // One fixed focal point at judgement height. The shrinking time interval
  // is encoded by a filling rim, not by flashing or a change of arrow size.
  const y=line
  function arrowAt(x,dir,col,r,w){
   c.save();c.translate(x,y)
   c.rotate({UP:0,DOWN:Math.PI,LEFT:-Math.PI/2,RIGHT:Math.PI/2}[dir])
   path([[0,r],[0,-r]],col,w)
   path([[-r*.79,-r*.23],[0,-r],[r*.79,-r*.23]],col,w)
   c.restore()
  }
  path([[29,y],[331,y]],ink,6)
  path([[29,y],[331,y]],'#8193b6',1.8)
  // Carry the three-road collection state on the same baseline.
  for(let k=0;k<3;k++){
   const lit=t-ringAt<=8*beat+15&&(unlit&(1<<k))
   dot(16+k*7,y,2.1,lit?gold:'#778aa9')
  }
  if(visible){
   const col=accent
   const left=gate?(ui.trip&&ui.trip.offer(i)>=0?'← 磁爪':'← 充能'):['左路','中路','右路'][next+1]
   if(gate){
    const equip=ui.trip&&ui.trip.offer(i)>=0
    caption(left,104,y,82,cyan,14)
    caption(equip?'护盾 →':'高分 →',256,y,82,gold,14)
   }else{
    caption(left,129,y,43,col,13)
    if(route)caption(route.title,69,y,61,'#bdcde5',12)
    for(let k=1;k<steps.length;k++){
     const step=steps[k],x=193+34*k
     dot(x,y,13,ink)
     if(step.choice){text('↔',x,y+5,16,gold);break}
     arrowAt(x,step.dir,['', '#e4effa','#b6c8dd','#899fbe'][k],7,2.4)
    }
   }
   dot(180,y,25,ink)
   dot(180,y,21.5,'#405574')
   dot(180,y,18,ink)
   if(progress>0){
    c.beginPath();c.arc(180,y,20,-Math.PI/2,Math.PI*(2*progress-.5))
    c.lineWidth=3.5;c.strokeStyle=col;c.stroke()
   }
   if(gate)text('↔',180,y+7,22,col)
   else arrowAt(180,steps[0].dir,col,10,3.8)
  }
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
  if(ui.guide){
   c.fillStyle='#060c20ef';c.fillRect(0,0,360,640)
   title('玩法指南',180,73,28,white)
   const tips=[['01   跟着鼓点转向','按住屏幕任意位置，箭头中心到线时','向箭头方向滑一小段。连续转向不用抬手。'],
    ['02   飞行救援','左右滑躲开红色雷云，金色 ↑ 上滑接猫。','起飞和落地时仍然看同一条判定线。'],
    ['03   四拍预览','盯住判定线中央，光环合拢时按箭头滑。','右侧小箭头预告后续方向，↔ 左右任选。'],
    ['04   护送回家','落地后跟拍送猫回家，Perfect 进度翻倍。','在猫舍选一只搭档，下局救援获得加成。']]
   tips.forEach(([h,a,b],i)=>{
    const y=100+i*98
    btn(15,y,330,89,'#142241','#344b70')
    title(h,180,y+25,16,cyan);title(a,180,y+51,13,white,500);title(b,180,y+72,13,white,500)
   })
   btn(55,518,250,50,cyan,cyan);title('返回首页',180,550,17,ink)
  }
  c.restore()
 }
 return {approach,preview,feedback,leap:t=>Math.abs(from-to)>.08?Math.sin(Math.PI*Math.min(1,Math.max(0,(t-at)/174))):0,home,reset,hit,accept,bot,offset,draw,row,direction,open,gates,stats:()=>({...state})}
}
if(typeof module!=='undefined')module.exports=makeRails
