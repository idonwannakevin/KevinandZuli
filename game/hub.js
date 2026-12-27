// Preserve the track clock and the complete flight phrases. Each dense loop
// becomes two opposite strokes that return the finger to its starting point.
function normalMix(source){
 const n=source.notes,notes=[]
 for(let i=0;i<n.length;){
  if(i+3<n.length&&n[i+3].time-n[i].time<900){
   const prev=notes.length&&notes[notes.length-1].direction
   const next=n[i+4]&&n[i+4].direction
   const [a,b]=[[0,2],[1,3],[2,0],[3,1]].find(([a,b])=>n[i+a].direction!==prev&&n[i+b].direction!==next)
   notes.push({time:n[i].time,direction:n[i+a].direction,id:i},{time:n[i+2].time,direction:n[i+b].direction,id:i+2})
   i+=4
  }else{notes.push({...n[i],id:i});i++}
 }
 return {...source,notes,difficulty:'normal',previewMs:1440,windowsMs:[35,80,130,165],gentle:true}
}
// Fill two-beat spaces with balanced eighth-note turns, preserving the
// source accents and leaving the two encounter pauses clear.
function sunnyMix(source){
 const notes=[],cuts=[17455,39818],half=30000/source.bpm
 const dirs=['RIGHT','DOWN','LEFT','UP'],vx=[1,0,-1,0],vy=[0,1,0,-1]
 let x=0,y=0,turn=0
 source.notes.forEach((n,i)=>{
  notes.push(n)
  const d=dirs.indexOf(n.direction),next=source.notes[i+1]
  x+=vx[d];y+=vy[d]
  if(!next||next.time-n.time<half*3.9||cuts.includes(n.time))return
  for(const delta of turn%2?[3,1]:[1,3]){
   const k=(d+delta)%4,back=(k+2)%4
   if(Math.abs(x+vx[k])>1||Math.abs(y+vy[k])>1||dirs[back]===next.direction)continue
   notes.push({time:Math.round(n.time+2*half),direction:dirs[k]},{time:Math.round(n.time+3*half),direction:dirs[back]})
   turn++;break
  }
 })
 return {...source,difficulty:'hard',windowsMs:[35,80,105,130],previewMs:1260,cuts,notes}
}
function makeHub(){
 const songs=['Insomnia','霓虹跃迁','晴空小步'],meta=['Craig David   /   03:27','128 BPM   /   01:02','110 BPM   /   01:03']
 let page=0,mode=0,song=0,hard=1,pet=-1e6,taps=0
 function tap(x,y,t,sound){
  if(!page){
   if(y>=168&&y<=412&&x>59&&x<304){
    pet=t;taps++;if(sound&&sound.play)sound.play('GREAT')
   }else if(y>=464&&y<=536&&x>41&&x<319)page=1
   else if(y>=552&&y<=621)return x<128?'album':x<232?'guide':'settings'
   return 'handled'
  }
  if(y<90&&x<100)page=0
  else if(y>=115&&y<265){
   song=Math.floor((y-115)/50)
   if(song&&mode===0)mode=1

  }else if(y>=299&&y<=346)hard=+(x>=180)
  else if(y>=387&&y<=487){
   mode=(y<436?0:2)+(x>=180?1:0)
   if(mode===0)song=0
  }else if(y>=526&&y<585&&x>=21&&x<=339){
   const action=mode===3?'boss':mode===0?'rescue':'start'
   return config(action)
  }else if(y>=585&&y<634){
   if(mode===0&&x>180)return config('short')
   if(mode!==3)return config(mode===0?'tour':'auto')
   return 'guide'
  }
  return 'handled'
 }
 function config(action){
  page=0
  return {song,hard,multi:mode!==2,action}
 }
 function draw(c,t,{quiet,rescue}){
  const ink='#0b152d',white='#f3fbff',mint='#87f6e1',gold='#ffe4a8',soft='#bed0ed'
  function rect(x,y,w,h,col,r=0){
   c.fillStyle=col
   if(!r)return c.fillRect(x,y,w,h)
   c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.fill()
  }
  function txt(s,x,y,size,color=white,weight=700,align='center'){
   c.font=weight+' '+size+'px system-ui,sans-serif';c.textAlign=align;c.fillStyle=color;c.fillText(s,x,y)
  }
  function oval(x,y,w,h,col){c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=col;c.fill()}
  function line(a,col,w=1){
   c.beginPath();for(const [x,y] of a)c.lineTo(x,y)
   if(w){c.lineCap='round';c.lineJoin='round';c.strokeStyle=col;c.lineWidth=w;c.stroke()}
   else{c.closePath();c.fillStyle=col;c.fill()}
  }
  function star(x,y,r,col){line([[x,y-r],[x+r*.23,y-2],[x+r*.8,y],[x+r*.23,y+2],[x,y+r],[x-r*.23,y+2],[x-r*.8,y],[x-r*.23,y-2]],col,0)}
  function button(x,y,w,h,s,on=false,z=15){
   rect(x,y,w,h,on?mint:'#334667',13);rect(x+1,y+1,w-2,h-2,on?mint:'#172644',12)
   txt(s,x+w/2,y+h/2+z*.36,z,on?ink:white)
  }
  function cta(y,s){rect(46,y+5,268,56,'#299caa',24);rect(46,y,268,56,mint,24);txt(s,180,y+35,20,ink,850);line([[277,y+22],[283,y+28],[277,y+34]],ink,2.7)}
  c.save()
  const bg=c.createLinearGradient(0,0,0,640)
  bg.addColorStop(0,'#0c1534');bg.addColorStop(.42,page?'#142344':'#364274');bg.addColorStop(.65,'#192e50');bg.addColorStop(1,'#080f24')
  rect(0,0,360,640,bg)
  if(page){
   txt('‹  首页',46,57,14,mint);txt('出发准备',180,60,22)
   txt('选择音乐',23,103,14,soft,600,'left')
   for(let i=0;i<3;i++){
    const y=116+i*50,on=song===i
    rect(21,y,318,44,on?mint:'#1d3050',11)
    for(let k=0;k<5;k++){const h=[10,20,14,24,9][k];rect(34+k*4,y+22-h/2,2,h,on?ink:soft)}
    txt(songs[i],65,y+28,16,on?ink:white,750,'left')
    txt(meta[i],324,y+27,11,on?ink:soft,550,'right')
   }
   txt('难度',23,291,14,soft,600,'left')
   button(21,302,155,42,'普通',!hard);button(184,302,155,42,'困难',hard)

   txt('模式',23,377,14,soft,600,'left');if(song)txt('救援将切换到 Insomnia',336,377,11,soft,500,'right')
   ;['夜航救援','三轨公路','经典单轨','Boss 战'].forEach((s,i)=>button(21+163*(i%2),388+49*Math.floor(i/2),155,42,s,i===mode))
   txt(['躲雷接猫，护送回家','光环合拢时按中央箭头滑，↔ 左右任选','沿中央判定线连续转向','连续 Perfect 蓄力反击'][mode],180,508,13,gold)
   cta(527,mode===3?'迎战夜翼':'开始挑战')
   if(mode===0){txt('自动演示',99,615,14,soft);txt('单站速救 · 46s',256,615,14,mint)}
   else txt(mode===3?'玩法指南':'自动演示',180,615,14,soft)
   c.restore();return
  }
  const clock=quiet?0:t/1000,b=Math.sin(clock*2.7),u=Math.max(0,Math.min(1,(t-pet)/1000)),pop=Math.sin(u*Math.PI),kind=taps%3
  for(let i=0;i<60;i++)oval((i*103+21)%360,(i*71+42)%375,.5+i%2*.5,.5+i%2*.5,'#c7e9ff88')
  for(const [x,y,r] of [[48,92,7],[291,162,9],[51,244,10],[322,306,6],[91,179,5]])star(x,y,r+b,gold)
  for(let j=0;j<2;j++)for(let i=0;i<17;i++){
   const h=35+(1+Math.cos(32*i+j))*47+j*32,x=i*24-8
   rect(x,413-h,23,h,j?'#172749':'#24365b')
   for(let k=0;k<h/16;k++)if((i+k)%3)rect(x+4,420-h+k*14,7,3,k%3?'#466193':'#75ceca')
  }
  for(const d of [-1,1])for(let i=0;i<4;i++)oval(180+d*(85+i*39),437-i*17,56,41,'#24365b')
  const fog=c.createLinearGradient(0,415,0,500);fog.addColorStop(0,'#1a2b4a');fog.addColorStop(1,'#1a2b4a00');rect(0,415,360,85,fog)
  txt('C L O U D C A T',180,64,12,mint)
  txt('云 团 夜 航',180,127,42,'#228591',900);txt('云 团 夜 航',180,123,42,white,900)
  oval(180,402,123,18,'#0e1937');oval(180,397,116,14,'#54759a');oval(180,395,112,12,'#273b60')
  oval(180,393,71-13*pop,9,'#0a142d')
  const out='#291f40',fur='#fff2d6',orange='#ffac62',shade='#efa66c',pink='#ff9d98'
  c.save();c.translate(180,304-2*b-31*pop);c.rotate(pop*(kind===1?-.10:.045))
  const tail=[]
  for(let i=0;i<=19;i++){const f=i/19;tail.push([36+54*Math.sin(f*2.1)+f*16*Math.sin(clock*2.1+f),65-67*f*f])}
  line(tail,out,28);line(tail,orange,21);line(tail.slice(16),fur,19)
  rect(-54,-11,108,93,out,33);rect(-50,-9,100,87,'#33486a',32)
  oval(0,44,40,40,out);oval(0,43,36,36,fur)
  for(const d of [-1,1]){
   oval(d*29,79,22,14,out);oval(d*29,78,18,11,fur)
   const paw=d===1&&(kind===1||kind===0)?pop:kind===2?pop:0
   c.save();c.translate(d*(42+paw*13),51-paw*33)
   oval(0,0,17,20,out);oval(0,-1,14,17,fur)
   if(paw>.15){oval(0,3,7,5,pink);for(let i=-1;i<=1;i++)oval(i*6,-5,2.1,2.7,pink)}
   c.restore()
  }
  line([[21,15],[66,22],[82,14+4*b],[69,40],[25,32]],'#19bdbf',0)
  rect(-51,4,102,25,out,12);rect(-48,7,96,18,'#24ced0',9)
  oval(0,26,12,12,out);oval(0,26,9,9,gold);star(0,26,6,'#dd843e')
  c.save();c.translate(0,-46+2*b);c.rotate(.04*Math.sin(clock*1.6)+pop*(kind===2?.18:-.05))
  for(const d of [-1,1]){
   c.save();c.scale(d,1);c.translate(51,-35);c.rotate(.1*Math.max(0,Math.sin(clock*4+d))**12+pop*.21)
   const ear=[[ -34,-5],[2,-43],[12,-42],[22,-26],[25,18]]
   line(ear,out,8);line(ear,orange,0);line([[-12,-7],[7,-30],[15,0]],pink,0);c.restore()
  }
  oval(0,0,84,66,out);oval(0,0,80,62,orange)
  oval(-25,11,54,46,fur);oval(25,11,54,46,fur);oval(0,22,72,37,fur)
  for(let i=-1;i<=1;i++)line([[i*16,-56],[i*14,-42-(i?3:-4)]],'#e37f43',7)
  const blink=Math.max(0,1-Math.abs(clock%3.8-3.57)/.105)
  for(const d of [-1,1]){
   const x=d*35,shut=blink>.55||pop>.36&&(kind!==1||d===1)
   if(shut){c.beginPath();c.arc(x,10,10,3.55,5.88);c.lineWidth=5;c.strokeStyle=out;c.stroke()}
   else{
    oval(x,4,13,16,out);oval(x,11,8,6,'#85537a');oval(x-4,-2,5,5,'#fff');oval(x+5,8,2,2,'#fff')
   }
   oval(d*54,21,11,5,pink)
   for(let i=0;i<2;i++)line([[d*64,13+10*i],[d*87,8+17*i]],out,2.5)
  }
  if(pop>.35)oval(0,27,8,8,'#bd5366')
  for(const d of [-1,1]){c.beginPath();c.arc(d*6,17,6,0,Math.PI);c.strokeStyle=out;c.lineWidth=2.8;c.stroke()}
  oval(0,15,5,3.5,'#bd6567');c.restore();c.restore()
  if(pop>.01)for(let i=0;i<3;i++){
   const x=180+(i===1?112:-103)+i*8,y=260-85*u+22*i
   c.save();c.globalAlpha=pop;c.translate(x,y);c.scale(pop,pop)
   if(kind===1)star(0,0,12,gold)
   else{oval(-4,0,6,6,pink);oval(4,0,6,6,pink);line([[-10,1],[10,1],[0,12]],pink,0)}
   c.restore()
  }
  txt(u<1?['喵呜～','击个掌！','呼噜噜…'][kind]:'摸摸小猫',180,445,13,soft)
  cta(470,'开始游戏')
  for(let i=0;i<3;i++)txt(['猫舍 '+rescue.count()+'/6','玩法指南','设置'][i],80+100*i,588,14,soft)
  c.restore()
 }
 return {draw,tap,home:()=>{page=0}}
}
const cloudHub=makeHub()
if(typeof module!=='undefined')module.exports={cloudHub,normalMix,sunnyMix}
