function scene(canvas,img,chart,cat,bg){
const c=canvas.getContext('2d'),names=['RUN','UP','DOWN','LEFT','RIGHT','MISS'],label=['奔跑','跳跃','滑铲','左闪','右闪','失误'],colors=['#fff','#ffcf55','#55e5fc','#bf9aff','#ff95b4','#fff']
let hit=0,last=-999,index=0,auto=true,grade='',touch=null
function trigger(name,t,g=''){cat.play(name,t);hit=names.indexOf(name);last=t;grade=g}
function reset(a){auto=a;index=0;trigger('RUN',0);last=-999}
function update(t){
 while(index<chart.notes.length){
 const n=chart.notes[index]
 if(t<n.time+(auto?0:181))break
 trigger(auto?n.direction:'MISS',auto?n.time:t,auto?'AUTO':'MISS');index++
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
 const p=(t-last)/430,pose=cat.pose(t)
 if(p>=0&&p<1){
 banner(grade==='AUTO'?label[hit]:grade||label[hit],180,146-15*p,21,'#fff4b6')
 c.globalAlpha=1-p
 for(let i=0;i<14;i++){
 let x=180+Math.cos(i*.449)*(20+97*p),y=(live?422:530)+Math.sin(i*.449)*53*p
 spark(x,y,9,colors[hit]);spark(x,y,5,'#fff')
 }
 c.globalAlpha=1
 }
 if(pose.row===1||pose.row===2){
 for(let i=0;i<7;i++)spark(180+(i-3)*15,589+Math.cos(t*.024+i)*4,5,'#fff9dc')
 }
 cat.draw(c,180,594,t,1,!live&&t-last>750)
 if(grade.startsWith('PERFECT')&&p>=0&&p<.6)spark(180+pose.x,559+pose.y,14*(1-p),'#fffadb')
 banner(label[pose.row],180,622,14)
}
return {input,trigger,down,move,draw,reset,update}
}
if(typeof module!=='undefined')module.exports=scene
