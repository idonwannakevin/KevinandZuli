function createCat(image,bpm=110){
 const stride=60000/bpm
 let action='RUN',start=0
 const clips={RUN:[0,stride],UP:[1,425],DOWN:[2,360],LEFT:[3,325],RIGHT:[4,325],MISS:[5,300]}
 function play(name,ms){action=clips[name]?name:'RUN';start=ms}
 function pose(ms){
 let [row,duration]=clips[action], t=Math.max(0,ms-start)/duration
 if(t>=1||row===0){row=0;t=ms/stride%1}
 const k=Math.sin(t*Math.PI)
 return {row,frame:Math.floor(t*8),x:74*k*((row===4)-(row===3)),y:row===1?-46*k:0}
 }
 function draw(c,x,y,ms,scale=1,power=false){
  const p=pose(ms), age=ms-start, u=age/clips[action][1]
  const pi=Math.PI, sin=Math.sin, cos=Math.cos, white='#fffbe6'
  const dot=(x,y,r,col)=>{c.fillStyle=col;c.fillRect(Math.round(x-r),Math.round(y-r),Math.ceil(2*r),Math.ceil(2*r))}
  function glint(x,y,r,col){
   c.fillStyle=col
   c.fillRect(Math.round(x-r),Math.round(y-1),Math.ceil(r*2),2)
   c.fillRect(Math.round(x-1),Math.round(y-r*1.25),2,Math.ceil(r*2.5))
   dot(x,y,r*.45,col);dot(x,y,1.25,white)
  }
  function ring(rx,ry,dy,col,width){
   c.strokeStyle=col;c.lineWidth=width;c.beginPath()
   c.ellipse(0,dy,rx,ry,0,0,2*pi);c.stroke()
  }
  function sprite(frame,row,dx,dy){
   c.drawImage(image,128*frame,128*row,128,128,Math.round(dx)-64,Math.round(dy)-106,128,128)
  }
  c.save();c.translate(x,y);c.scale(scale,scale);c.imageSmoothingEnabled=false
  c.fillStyle='#47317d57';c.beginPath();c.ellipse(p.x,0,29+p.y*.26,5,0,0,2*pi);c.fill()
  c.save()
  if(p.row===0){
   // One soft trail per footfall, timed to the running cycle.
   for(let i=0;i<2;i++){
    const phase=(ms/stride+.5*i)%1,side=i?1:-1
    c.globalAlpha=.78*(1-phase)
    glint(side*(14+21*phase),1+16*phase,4-2*phase,'#ffec9e')
    dot(side*(21+28*phase),10*phase,2.3-phase,'#d4fffb')
    dot(side*(16+12*phase),3+21*phase,1.6,white)
   }
  }
  if(action==='UP' && age>=0 && age<575){
   // Liftoff and landing share a ground anchor.
   for(const delay of [0,385]){
    const v=(age-delay)/(delay?190:305)
    if(v<0||v>=1)continue
    c.globalAlpha=1-v
    ring(14+70*v,3+11*v,0,'#ffbf41',5)
    ring(14+70*v,3+11*v,-1,white,2)
    for(let i=0;i<10;i++){
     const a=i*pi/5
     glint(cos(a)*(22+64*v),sin(a)*9-32*sin(pi*v)*(i%3+1)/3,5,'#ffe477')
    }
   }
   if(u<1){
    c.globalAlpha=sin(pi*u)
    for(let i=0;i<6;i++){
     let q=(i/6+u)%1
     glint((i%2?1:-1)*(30+16*q),p.y-20+58*q,3+3*q,'#ffe274')
    }
   }
  }
  if(p.row===2){
   const power=sin(pi*u)
   c.globalAlpha=power
   for(const side of [-1,1]){
    for(let i=0;i<3;i++){
     let a=side*(19+12*i),b=a+side*(18+29*power)
     c.fillStyle=i===1?white:'#69f7ff'
     c.beginPath();c.moveTo(a,-34+i*7);c.lineTo(a+side*9,-27+i*7);c.lineTo(b,10-i*4);c.fill()
    }
    for(let i=0;i<8;i++){
     const v=(u*2+i/8)%1
     dot(side*(23+v*58),-20+30*v+(i%3)*4,1+v*2,i%2?'#65edff':white)
    }
   }
   ring(50+12*power,6,0,'#8ffaff',2)
  }
  if(p.row===3||p.row===4){
   const color=p.row===3?'#ce98ff':'#ff82c5'
   // Sample earlier positions so the trail follows both legs of a dodge.
   for(let i=3;i>=1;i--){
    if(age<32*i)continue
    const past=pose(ms-32*i)
    c.globalAlpha=(4-i)*.085*Math.min(1,(1-u)*5)
    sprite(past.frame,past.row,past.x,0)
   }
   const dir=Math.sign(p.x||1),power=sin(pi*u)
   c.globalAlpha=power
   for(let i=0;i<6;i++){
    const h=-73+i*12,tail=p.x-dir*(65+21*(i%3))
    c.fillStyle=i%2?white:color
    c.beginPath();c.moveTo(tail,h);c.lineTo(p.x,h-3);c.lineTo(p.x,h+3);c.fill()
    glint(tail,h,3+i%3,color)
   }
   c.strokeStyle=color;c.lineWidth=4;c.beginPath()
   c.moveTo(p.x+dir*14,-84);c.quadraticCurveTo(p.x+dir*75,-42,p.x+dir*28,-9);c.stroke()
  }
  if(p.row===5){
   c.globalAlpha=sin(pi*u)
   for(let i=0;i<8;i++){
    const side=i%2?1:-1,dx=side*(38+u*(28+i*4)),dy=-90+i*9+45*u*u
    c.fillStyle=i%3?'#ff9d9c':'#ffe5e0'
    c.beginPath();c.moveTo(dx,dy-7);c.lineTo(dx+side*7,dy+1);c.lineTo(dx,dy+5);c.fill()
   }
   ring(27+30*u,6,0,'#ffabb1',2)
  }
  c.restore()
  if(power){c.shadowColor='#ffef78';c.shadowBlur=15;c.shadowOffsetX=0;c.shadowOffsetY=0}
  sprite(p.frame,p.row,p.x,p.y)
  c.restore()
 }
 return {play,pose,draw}
}
if(typeof module!=='undefined')module.exports=createCat
