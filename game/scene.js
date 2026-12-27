function scene(canvas,img,chart,cat,bg,sound){
const c=canvas.getContext('2d'),names=['RUN','UP','DOWN','LEFT','RIGHT','MISS'],label=['奔跑','跳跃','滑铲','左闪','右闪','失误'],colors=['#fff','#ffcf55','#55e5fc','#bf9aff','#ff95b4','#fff']
let hit=0,last=-999,index=0,auto=true,grade='',touch=null
function trigger(name,t,g=''){cat.play(name,t);hit=names.indexOf(name);last=t;grade=g;if(sound&&g)sound.play(g)}
function reset(a){auto=a;index=0;trigger('RUN',0);last=-999}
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
 trigger(ok?dir:'MISS',t,ok?['PERFECT+','PERFECT','GREAT','GOOD'][chart.windowsMs.findIndex(w=>error<=w)]:'方向错误')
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
 c.save();c.translate(180,y);c.scale(w/80,w/80)
 function gem(z,color){poly([[-40+z,-z],[-40+z,-29],[-26,-49+z],[26,-49+z],[40-z,-29],[40-z,-z]],color)}
 gem(0,'#382862');gem(3,colors[id])
 poly([[-36,-6],[-24,-18],[24,-18],[36,-6]],'#55359042')
 poly([[-34,-30],[-24,-44],[24,-44],[18,-39],[-21,-39]],'#ffffffa8')
 rect(-36,-5,72,3,'#fff')
 c.translate(0,-24);c.rotate([0,0,Math.PI,-Math.PI/2,Math.PI/2][id])
 poly([[-18,0],[0,-18],[18,0],[11,7],[6,2],[6,15],[-6,15],[-6,2],[-11,7]],'#302053')
 c.restore()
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
   for(let i=0;i<(plus?20:14);i++){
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
 if(perfect&&age>=0&&age<260){
  const x=180+pose.x*.89,y=558+pose.y+(pose.row===2?17*Math.sin(Math.PI*age/360):0)
  const f=1-age/260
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
