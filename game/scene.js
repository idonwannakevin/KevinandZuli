function scene(canvas,img,chart,cat,bg,sound,notes){
const c=canvas.getContext('2d'),names=['RUN','UP','DOWN','LEFT','RIGHT','MISS'],label=['奔跑','跳跃','滑铲','左闪','右闪','失误'],colors=['#fff','#ffcf55','#55e5fc','#bf9aff','#ff95b4','#fff']
let hit=0,last=-999,index=0,auto=true,grade='',touch=null
const pickup=collectionEffects(c)
function trigger(name,t,g='',offset=0){cat.play(name,t);hit=names.indexOf(name);last=t;grade=g;pickup.add(t,hit,g,notes&&notes.effect,offset);if(sound&&g)sound.play(g)}
function reset(a){pickup.clear();touch=null;auto=a;index=0;trigger('RUN',0);last=-999}
function update(t){
 while(index<chart.notes.length){
 const n=chart.notes[index]
 if(t<n.time+(auto?0:181))break
 trigger(auto?n.direction:'MISS',auto?n.time:t,auto?(index%2?'PERFECT+':'PERFECT'):'MISS');index++
 }
}
function input(dir,t,live){
 if(!live)return trigger(dir,t)
 if(auto)return
 update(t)
 const n=chart.notes[index];if(!n||Math.abs(n.time-t)>180)return
 index++
 const error=Math.abs(n.time-t)
 const ok=n.direction===dir
 trigger(ok?dir:'MISS',t,ok?['PERFECT+','PERFECT','GREAT','GOOD'][chart.windowsMs.findIndex(w=>error<=w)]:'方向错误',t-n.time)
}
function down(x,y){touch={x,y}}
function move(x,y,t,live){if(!touch)return
 const dx=x-touch.x,dy=y-touch.y;if(Math.max(Math.abs(dx),Math.abs(dy))<18)return
 touch=null;input(Math.abs(dx)>Math.abs(dy)?dx>0?'RIGHT':'LEFT':dy>0?'DOWN':'UP',t,live)}
function draw(t,live){
 c.setTransform(canvas.width/360,0,0,canvas.height/640,0,0)
 function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function text(s,x,y,z,col='#393362'){c.fillStyle=col;c.font='bold '+z+'px sans-serif';c.textAlign='center';c.fillText(s,x,y)}
 c.imageSmoothingEnabled=true
 if(bg&&bg.width)c.drawImage(bg,0,0,360,640)
 else rect(0,0,360,640,'#9de2ff')
 const beat=t*110/60000, pulse=1-beat%1
 function poly(points,color){c.fillStyle=color;c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.closePath();c.fill()}
 function spark(x,y,r,color){
  poly([[x,y-r],[x+r*.27,y-r*.26],[x+r*.82,y],[x+r*.27,y+r*.26],[x,y+r],[x-r*.27,y+r*.26],[x-r*.82,y],[x-r*.27,y-r*.26]],color)
 }
 function rail(w,col){poly([[170,176],[190,176],[180+w,640],[180-w,640]],col)}
 const fade=c.createLinearGradient(0,176,0,640)
 fade.addColorStop(0,'#ffedcc');fade.addColorStop(.2,'#e9ccef');fade.addColorStop(.6,'#ab9dEA');fade.addColorStop(1,'#7875cd')
 rail(254,'#6f63b1');rail(248,'#ffd386');rail(242,'#ffffea');rail(235,'#8b7eda');rail(228,fade)
 for(let i=0;i<10;i++){
  let u=((beat+i)%10/10)**2,y=176+464*u,w=10+218*u
  rect(180-w,y,w*2,1+2*u,'#ffffff65')
  for(let side of [-1,1]){
   let x=180+side*(w+10*u)
   spark(x,y,2+13*u,'#ffb152');spark(x,y,1+9*u,'#fffbe2')
   if(i%2===0)spark(180+side*w*.76,y,2+5*u,'#fff7ff91')
  }
 }
 for(let i=0;i<18;i++)spark((i*131+beat*4)%360,120+(i*71+beat*7)%510,2+2*Math.sin(i+beat),'#fffef2')
 function banner(str,x,y,size,color='#fff'){
  c.font='900 '+size+'px sans-serif';c.textAlign='center';c.lineWidth=4;c.lineJoin='round';c.strokeStyle='#463877';c.strokeText(str,x,y);c.fillStyle=color;c.fillText(str,x,y)
 }
 banner('晴空小步',180,49,23,'#fff5c9')
 banner(live?(auto?'自动演示':'手动试拍')+'   '+index+' / '+chart.notes.length:'云团  ·  动作练习',180,73,12)
 if(live){rect(93,84,174,5,'#614a94');rect(94,85,172*index/chart.notes.length,3,'#ffed90')}
 else{rect(43,85,84,28,'#51408099');rect(233,85,84,28,'#51408099');banner('自动演示',85,106,14);banner('手动试拍',275,106,14)}
 rect(30,416,300,12,'#514080');rect(30,418,300,8,'#ef9c60');rect(30,420,300,4,'#fffedd')
 for(let x of [30,330]){
  spark(x,422,23,'#473476');spark(x,422,19,'#ffbf47');spark(x,422,11+pulse*5,'#ffffed')
 }
 if(live)for(let i=chart.notes.length-1;i>=index;i--){
 const n=chart.notes[i],u=1-(n.time-t)/2000;if(u<0)continue
 const y=422+238*(u-1),w=26+u*54,id=names.indexOf(n.direction)
 if(notes)notes.draw(c,id,180,y,.48+.52*u,colors[id])
 }
 if(!live&&notes){
  rect(17,235,326,111,'#45336bf0')
  rect(20,238,320,105,'#665298')
  banner('‹   '+notes.title+'   ›',180,261,17,'#ffefab')
  for(let id=1;id<=4;id++)notes.draw(c,id,66+(id-1)*76,309,.77,colors[id])
  banner('轻点切换音符主题',180,332,12)
 }
 const age=t-last,p=age/430,pose=cat.pose(t),plus=grade==='PERFECT+',perfect=plus||grade==='PERFECT'
 if(p>=0&&p<1&&perfect){
  const ink=colors[hit],gold=plus?'#ffb537':'#ffdc6a',white='#fffdec'
  const dx=[0,0,0,-1,1][hit],dy=[0,-1,1,0,0][hit]
  const ease=z=>1-(1-Math.min(z,1))**3
  // Keep the middle of the incoming lane clear, even on a late hit.
  c.save()
  if(age<240){
   const q=age/240,spread=1-(1-q)**2,flash=Math.max(0,1-age/105)
   c.globalAlpha=1-q
   for(const side of [-1,1]){
    const x=180+side*(18+132*spread)
    rect(x-14,416,28,12,ink);rect(x-10,419,20,6,white)
    spark(x,422,12+9*flash,gold);spark(x,422,8+6*flash,white)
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
  const zoom=.8+.36*ease(age/62)-.16*ease(Math.max(0,age-62)/120)
  c.translate(180,145-11*p);c.scale(zoom,zoom)
  c.globalAlpha=Math.min(1,(1-p)*4)
  const size=plus?26:24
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
  banner(grade||label[hit],180,146-15*p,21,'#fff4b6')
  if(live&&hit!==5&&p<.45){
   c.globalAlpha=1-p/.45
   for(let i=0;i<8;i++)spark(180+(i%2?1:-1)*(18+140*p),422+(i%4-2)*15*p,6,colors[hit])
   c.globalAlpha=1
  }
 }
 cat.draw(c,180,594,t)
 pickup.draw(t,pose)
 if(perfect&&age>=0&&age<125){
  const x=180+pose.x*.89,y=558+pose.y+(pose.row===2?17*Math.sin(Math.PI*age/360):0)
  const f=1-age/125
  c.save();c.globalAlpha=f
  spark(x,y,plus?23:17,'#ffcb32');spark(x,y,plus?15:11,'#fffde1')
  if(plus)for(let i=0;i<4;i++)spark(x+Math.cos(i*1.57+.4)*(30-20*f),y+Math.sin(i*1.57+.4)*(26-17*f),4,'#fff')
  c.restore()
 }
 banner(label[pose.row],180,622,14)
}
return {idle:t=>t-last>430,input,trigger,down,move,draw,reset,update}
}
if(typeof module!=='undefined')module.exports=scene

// Each pickup keeps its original palette, but follows the current backpack.
function collectionEffects(c){
 const active=[]
 const styles={
  sugar:['#ff6795','#ffbe36','#3aedda','#ce93ff','#fffde3'],
  juice:['#ffae19','#467aff','#ae48ed','#ff5576']
 }
 function add(t,id,grade,kind,offset){
  const count={GOOD:3,GREAT:5,PERFECT:8,'PERFECT+':12}[grade]
  if(!count||id<1||id>4)return
  if(active.length>=3)active.shift()
  active.push({t,id,count,juice:kind==='juice',offset})
 }
 function point(v,side,r,X,Y,start,base){
  // A wide arc around the ears, with a quick launch and a narrow landing.
  const s=v*v*(3-2*v),bend=Math.sin(v*Math.PI)
  return [start+(X-start)*s+side*bend*r,base+(Y-base)*s+Math.sin(v*2*Math.PI)*-8]
 }
 function paint(batch,age,X,Y){
  const {count,id,juice,offset}=batch,plus=count===12
  const tint=juice?styles.juice[id-1]:styles.sugar[id%4]
  const start=160-offset*.005,base=393+offset*.11
  c.save()
  if(age<178){
   const s=age/178
   c.globalAlpha=1-s
   for(let i=0;i<count;i++){
    const side=i%2?1:-1,d=(i*7%11)/10
    const x=start+side*(16+s*(40+54*d)),y=base+24*s+40*s*s-36*d*Math.sin(Math.PI*s)
    if(y<405&&Math.abs(x-180)<43)continue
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
   const radius=(plus?19:count>=8?15:10)*power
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
 function draw(t,pose){
  const frame=pose.row*8+pose.frame
  const X=116+Math.round(pose.x)+anchors[frame][0],Y=488+Math.round(pose.y)+anchors[frame][1]
  for(let i=active.length-1;i>=0;i--){
   const age=t-active[i].t
   if(age<0||age>=472)active.splice(i,1)
   else paint(active[i],age,X,Y)
  }
 }
 // Local star centers in cat.png, indexed by animation row and frame.
 const anchors=[[62, 70], [62, 69], [63, 70], [62, 71], [62, 70], [62, 69], [61, 70], [62, 71], [62, 69], [62, 69], [62, 68], [62, 66], [62, 67], [62, 69], [62, 68], [62, 68], [62, 73], [62, 81], [62, 84], [62, 86], [62, 87], [62, 85], [62, 80], [62, 72], [60, 70], [58, 71], [56, 70], [54, 69], [54, 70], [55, 71], [58, 70], [60, 69], [64, 70], [66, 71], [69, 70], [70, 69], [70, 70], [68, 71], [66, 70], [64, 69], [62, 72], [64, 75], [61, 75], [60, 76], [64, 77], [63, 76], [60, 74], [62, 71]]
 return {draw,add,clear(){active.length=0}}
}
