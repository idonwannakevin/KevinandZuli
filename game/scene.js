function scene(canvas,img,chart,cat){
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
 const sky=c.createLinearGradient(0,0,0,640);sky.addColorStop(0,'#78c9ff');sky.addColorStop(.46,'#ffefd6');sky.addColorStop(1,'#b1a6ef');rect(0,0,360,640,sky)
 for(let i=0;i<12;i++){
 const x=((i*107+t*.008)%480)-80,y=65+i*29
 for(let j=0;j<5;j++)rect(x+18*j,y-[0,10,20,10,0][j],23,15+[0,10,20,10,0][j],'#fffafa')
 }
 function path(w,col){c.fillStyle=col;c.beginPath();c.moveTo(155,182);c.lineTo(205,182);c.lineTo(180+w,640);c.lineTo(180-w,640);c.fill()}
 path(258,'#fff');path(243,'#ad9bd9');path(236,'#dfd3fc')
 for(let i=0;i<7;i++){let f=((t/545+i)%7/7)**2;rect(155-210*f,182+458*f,50+420*f,2,'#f6eaff')}
 text('云团  ·  晴空小步',180,37,20)
 text(live?(auto?'自动演示':'手动试拍')+'    '+index+' / 74':'动作练习   ·   向任意方向滑动',180,66,13)
 rect(33,418,294,10,'#69548d');rect(33,419,294,5,'#fff9e4')
 for(let x of [29,331])text('✦',x,431,25)
 if(live)for(let i=chart.notes.length-1;i>=index;i--){
 const n=chart.notes[i],u=1-(n.time-t)/2000;if(u<0)continue
 const y=422+238*(u-1),w=26+u*54,id=names.indexOf(n.direction)
 rect(180-w/2,y-w*.65,w,w*.65,'#453568');rect(183-w/2,y-w*.65+3,w-6,w*.65-8,colors[id])
 text(['','↑','↓','←','→'][id],180,y-9,w*.56)
 }
 const p=(t-last)/430
 if(p>=0&&p<1){text(grade||label[hit],180,138-16*p,24);for(let i=0;i<10;i++)rect(180+Math.cos(i*.628)*110*p,537+Math.sin(i*.628)*52*p,6,6,colors[hit])}
 cat.draw(c,180,594,t)
 text(label[cat.pose(t).row],180,625,14)
}
return {input,trigger,down,move,draw,reset,update}
}
if(typeof module!=='undefined')module.exports=scene
