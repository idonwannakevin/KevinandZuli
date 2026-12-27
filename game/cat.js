function createCat(base,bpm=110,nightSkin=null){
 let image=base
 const stride=60000/bpm
 let action='RUN',start=0
 const clips={RUN:[0,stride],UP:[1,425],DOWN:[2,360],LEFT:[3,325],RIGHT:[4,325],MISS:[5,300]}
 let wind=0,cycle=0,carry=null,load=0,thrust=0
 const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)}
 function pace(strength,clock,charge=0,launch=0){wind=strength;cycle=clock;load=charge;thrust=launch}
 let clipMs=stride,track=null
 function play(name,ms,untilNext=Infinity){
  const prev=name!=='RUN'&&ms>=start?pose(ms):null
  carry=prev&&(wind>0||prev.row>0)?{jump:prev.jump,slide:prev.slide,bank:prev.bank}:null
  action=clips[name]?name:'RUN';start=ms
  clipMs=Math.min(clips[action][1],untilNext)
  if(action==='RUN')wind=0
 }
 function pose(ms){
  let row=clips[action][0], t=Math.max(0,ms-start)/clipMs
  if(t>=1||row===0){row=0;t=ms/stride%1}
  const blend=smooth((wind-.08)/.61),fade=carry?1-smooth((ms-start)/Math.min(105,clipMs*.34)):0
  const k=Math.sin(t*Math.PI),a=k*(1-fade)
  const jump=(row===1?a:0)+(carry?carry.jump*fade:0)
  const slide=(row===2?a:0)+(carry?carry.slide*fade:0)
  const bank=a*((row===4)-(row===3))+(carry?carry.bank*fade:0)
  const rig=row===5?blend*load*smooth((t-.3)/.45):blend
  // Let a slide flow into the crouch without applying its full depth twice.
  const brace=load*(1-slide)*(1-jump)*(1-.8*Math.abs(bank))
  const drive=thrust*(1-.9*jump)*(1-.65*slide)
  return {row,frame:Math.floor(t*8),x:track?track(ms)+7*bank:74*bank,y:-46*jump-18*drive,brace,drive,jump,slide,bank,wind,cycle,rig,
   packX:64+bank*11+1.6*Math.sin(cycle*2*Math.PI),packY:71+16*brace-4*drive+slide*20-jump*3+1.9*Math.cos(cycle*4*Math.PI)}
 }
 // Articulated rear-view sprint. Coordinates are local to the 128px sprite cell.
 function sprint(c,p,ms){
  const ink='#281b49',fur='#fff3d4',shade='#f6bea4',orange='#ff9652'
  const {jump,slide,bank,brace,drive}=p,w=p.wind,phase=p.cycle*Math.PI*2
  const swing=Math.sin(phase),gust=Math.sin(phase-.65)
  const gait=(1-brace)*(1-jump)*(1-slide)*(1-.68*Math.abs(bank))
  const bob=gait*(1.9*Math.cos(2*phase)-1.9)
  const hip=79+9*brace-2*drive+bob+slide*12-jump*3
  const shoulder=65+16*brace-4*drive+bob+slide*20-jump*3
  const sway=bank*11+gait*1.6*swing
  function line(points,width,color){
   c.beginPath();for(const [x,y] of points)c.lineTo(Math.round(x),Math.round(y))
   c.lineWidth=width;c.strokeStyle=color;c.stroke()
  }
  function limb(points,width){
   line(points,width+5,ink);line(points,width,shade);line(points,width-4,fur)
  }
  function patch(points,color){
   c.fillStyle=color;c.beginPath();for(const [x,y] of points)c.lineTo(Math.round(x),Math.round(y))
   c.closePath();c.fill()
  }
  c.save();c.translate(Math.round(p.x)-64,Math.round(p.y)-106)
  c.lineCap='round';c.lineJoin='round'
  // Wind pulls the tail towards the camera, with increasing lag towards its tip.
  const tail=[]
  for(let n=0;n<9;n++){
   const v=n/8
   tail.push([74+v*(32+6*Math.sin(phase*.5-v*1.6)-bank*12)+9*Math.sin(v*Math.PI)-6*v*v*v,
    hip+v*(1+18*w-12*slide)+Math.sin(v*Math.PI)*10+v*7*Math.sin(phase-v*2.7)])
  }
  line(tail,17,ink);line(tail,12,orange)
  line(tail.slice(2,4),12,'#ffda9d');line(tail.slice(5,7),12,'#ffb461');line(tail.slice(7),12,fur)
  for(const side of [-1,1]){
   const step=side*swing*gait,lift=Math.max(0,step)
   const footX=64+side*(11+brace*6+lift*5+slide*14+jump*4)-bank*14
   const footY=97-17*lift-13*jump-5*Math.abs(bank)-3*slide+bob*.45
   limb([[64+side*9,hip-3],[64+side*(12+brace*11)-bank*7,hip+5-brace*7],[footX,footY]],13)
   if(lift+jump>.35||slide>.45){
    line([[footX-2,footY+1],[footX+2,footY+1]],5,'#ee8796')
    for(let i=-1;i<=1;i++){c.fillStyle='#ff9da5';c.fillRect(Math.round(footX)+3*i-1,Math.round(footY)-4,2,2)}
   }
  }
  limb([[64,hip-5],[64+sway,shoulder-3]],31)
  for(const side of [-1,1]){
   const pump=side*swing*gait
   limb([[64+sway+side*12,shoulder],[64+sway+side*(19+8*jump),shoulder+3],
    [64+sway+side*(24+brace*5+drive*6+12*jump+5*Math.abs(bank))-bank*8,shoulder+6+brace*4+drive*10+11*pump-13*jump-7*slide]],11)
  }
  c.save();c.translate(64+sway,shoulder);c.rotate(.19*bank+.035*swing*gait)
  // Two scarf ribbons stream behind the shoulder.
  for(let i=0;i<2;i++){
   const r=[[11,-7],[26,-4+i*6],[36,1+i*6+gust*3],[49-i*5,3+i*8+5*Math.sin(phase-1.6)]]
   const tone=image===nightSkin?(i?'#9b2069':'#0486ac'):(i?'#008da8':'#12dbc9')
   line(r,9,ink);line(r,5,tone)
   if(image===nightSkin){
    line(r.map(([x,y])=>[x,y-2]),1.2,'#4cfaf6')
    const [a,b]=r[2], [ex,ey]=r[3]
    for(const f of [.18,.52]){
     const x=a+(ex-a)*f,y=b+(ey-b)*f
     patch([[x-1,y-2],[x+1,y-2],[x,y+2],[x-2,y+2]],'#fff4fc')
    }
   }
   const [tx,ty]=r[3]
   patch([[tx-2,ty-5],[tx+12,ty+3],[tx,ty+5]],ink)
   patch([[tx-2,ty-3],[tx+7,ty+2],[tx,ty+2]],tone)
  }
  // Fold each ear back independently, then mask the original upright tips.
  c.save();c.translate(0,-7);c.scale(1-.04*w,1-.115*w-.13*brace+.04*drive-.18*slide+.1*jump)
  for(const side of [-1,1]){
   c.save();c.scale(side,1)
   const tip=34+3*w+side*gust*2,h=-45+9*w+4*brace+5*drive+3*Math.sin(phase+side*.6)
   const ear=[[10,-34],[tip-3,h-2],[tip+1,h],[tip-1,h+9],[27,-14],[17,-19]]
   patch(ear,ink);patch([[15,-32],[tip-1,h+1],[tip-4,h+10],[26,-18]],orange)
   patch([[17,-32],[tip-2,h+1],[tip-7,h+5]],'#ffe59d')
   c.restore()
  }
  c.beginPath()
  for(const [x,y] of [[26,42],[41,24],[51,15],[63,7],[73,15],[84,24],[96,42],[image===nightSkin?79:100,55],[26,55]])c.lineTo(x-62,y-55)
  c.closePath();c.clip();c.drawImage(image,0,0,100,55,-62,-55,100,55)
  c.restore()
  // Use the same collar and pack as the active running sheet.
  c.save();c.translate(-62,-62);c.beginPath()
  for(const [x,y] of [[40,59],[46,54],[78,54],[82,61],[81,76],[76,84],[48,84],[43,78],[43,64]])c.lineTo(x,y)
  c.closePath();c.clip();c.drawImage(image,40,54,43,31,40,54,43,31)
  c.restore();c.restore();c.restore()
 }
 // Rotate the whole glider about the harness, independent of the note lanes.
 function glide(c,x,y,ms,scale,night,roll,flap,spread=1,ground=null){
  const skin=night&&nightSkin&&nightSkin.width===1024?nightSkin:base
  c.save();c.translate(x,y);c.rotate(roll);c.scale(scale,scale)
  const edge=night?'#64f6f8':'#ffe18d'
  for(const side of [-1,1]){
   c.save();c.globalAlpha=smooth(spread*2);c.scale(side*(.28+.72*spread),1);c.rotate(.15*flap+.52*(1-spread))
   function panel(points,col,w){
    c.beginPath();for(const a of points)c.lineTo(a[0],a[1]);c.closePath()
    c.lineJoin='round';c.fillStyle=col;c.fill()
    if(w){c.strokeStyle='#152646';c.lineWidth=w;c.stroke()}
   }
   panel([[14,8],[43,4],[76,-15],[65,6],[52,10],[57,11],[47,23],[20,21]],edge,3)
   panel([[24,12],[51,5],[67,-6],[61,3],[40,13],[50,13],[46,18],[26,18]],night?'#3788bc':'#ec9360')
   panel([[30,9],[46,5],[69,-9],[60,-1]],'#f4ffff')
   c.fillStyle='#caffff';c.fillRect(34,21,7,6)
   panel([[34,26],[41,26],[37,41+flap*4]],'#62ffff88')
   c.restore()
  }
  c.imageSmoothingEnabled=false
  const cell=ground&&spread<.24?[ground.frame,ground.row]:[3,1]
  c.drawImage(skin,cell[0]*128,cell[1]*128,128,128,-64,-61,128,128)
  c.restore()
 }
 function draw(c,x,y,ms,scale=1,power=false,quiet=false,cyber=false,air=0,still=false){
  // Map selection controls the outfit independently of optional city effects.
  image=quiet&&nightSkin&&nightSkin.width===1024&&nightSkin.height===768?nightSkin:base
  const p=pose(ms)
  if(air>0){
   const wave=still?0:Math.sin(ms/stride*Math.PI)
   const roll=p.bank*(still?.22:.43)*air
   const center=y-45-air*(21+wave*3)+p.y*(1-.82*air)+air*6*p.slide
   glide(c,x+p.x,center,ms,1-.1*air,quiet,roll,wave,air,p)
   return
  }
  const age=ms-start, u=age/clipMs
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
  if(cyber){
   // Compact counterparts to the cloud map's footfalls, rings and dodge trails.
   const aqua='#36fbee',mist='#ff5bae',ink='#527cec'
   const stroke=(color,w,...pts)=>{
    c.strokeStyle=color;c.lineWidth=w;c.beginPath()
    for(const pt of pts)c.lineTo(...pt)
    c.stroke()
   }
   const arc=(cx,cy,r,h,a,b,color)=>{
    c.beginPath();c.ellipse(cx,cy,r,h,0,a,b);c.strokeStyle=color;c.lineWidth=1.6;c.stroke()
   }
   const force=Math.max(0,sin(pi*u))
   if(p.row===0&&load<.5){
    for(const side of [-1,1]){
     const f=((p.rig?cycle:ms/stride)+(side>0?.5:0))%1
     const x=side*(13+10*f),y=1+f*21
     c.globalAlpha=.52*sin(pi*f)
     stroke(aqua,1.8,[x-5,y],[x,y+2],[x+5,y])
     dot(x+side*7,y+6,1.1,mist)
    }
   }
   if(action==='UP'&&age>=0&&age<555){
    for(const delay of [0,386]){
     const f=(age-delay)/(delay?169:315)
     if(f<0||f>1)continue
     c.globalAlpha=.63*sin(pi*Math.sqrt(f))
     for(let i=0;i<4;i++){
      const a=i*pi/2+.24
      arc(0,1,18+52*f,4+10*f,a,a+1.12,aqua)
     }
    }
    if(u<1)for(const side of [-1,1]){
     c.globalAlpha=.58*force
     const x=side*(29+10*force),y=p.y+1
     stroke(aqua,2,[x,y+15],[x,y-6],[x-side*5,y-12])
     dot(x,y+21,1.6,mist);dot(x+side*6,y+9,1,ink)
    }
   }
   if(p.row===2){
    c.globalAlpha=.64*force
    for(const side of [-1,1]){
     for(let i=0;i<2;i++){
      const x=side*(33+force*(24+i*12)),y=-14+i*10
      stroke(i?mist:aqua,1.7,[side*13,y],[x-side*8,y],[x,y+5])
      dot(x+side*6,y+5,1.3,aqua)
     }
    }
    arc(0,3,28+22*force,4,.1,pi-.1,ink)
   }
   if(p.row===3||p.row===4){
    const side=p.row===3?-1:1
    // A single, faint afterimage. Trails follow the lateral shift.
    c.globalAlpha=.115*force
    if(!p.rig)sprite(p.frame,p.row,p.x-side*16*force,p.y)
    c.globalAlpha=.62*force
    for(let i=0;i<3;i++){
     const y=-57+i*16+p.y,x=p.x-side*(32+(i===1?52:33)*force)
     stroke(i===1?aqua:ink,i===1?2:1.5,[p.x-side*10,y],[x+side*8,y],[x,y+4])
     dot(x-side*6,y+4,1.4,mist)
    }
    for(let i=0;i<2;i++){
     const x=p.x+side*(41+i*7),y=-40+p.y
     c.globalAlpha=(.57-i*.25)*force
     stroke(aqua,2,[x-side*6,y-11],[x,y],[x-side*6,y+11])
    }
   }
   if(p.row===5){
    c.globalAlpha=.5*force
    for(const side of [-1,1])stroke(mist,2,[side*25,1],[side*37,1],[side*43,5])
   }
  }
  if(!quiet){
  if(p.row===0&&load<.5){
   // One soft trail per footfall, timed to the running cycle.
   for(let i=0;i<2;i++){
    const phase=((p.rig?cycle:ms/stride)+.5*i)%1,side=i?1:-1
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
    if(age<32*i||p.rig>.5)continue
    const past=pose(ms-32*i)
    c.globalAlpha=(4-i)*.085*Math.min(1,(1-u)*5)
    sprite(past.frame,past.row,past.x,0)
   }
   const dir=Math.sign(p.bank||p.x||1),power=sin(pi*u)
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
  }
  c.restore()
  if(power&&!quiet){c.shadowColor='#ffef78';c.shadowBlur=15;c.shadowOffsetX=0;c.shadowOffsetY=0}
  if(p.rig<1){c.globalAlpha=1-p.rig;sprite(p.frame,p.row,p.x,p.y)}
  if(p.rig>0){
   c.shadowBlur=0;c.globalAlpha=p.rig
   sprint(c,p,ms)
  }
  c.restore()
 }
 return {play,pose,draw,glide,pace,track:f=>{track=f}}
}
if(typeof module!=='undefined')module.exports=createCat
