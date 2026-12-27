function createCat(image,look){
 let action='RUN',start=0
 const clips={RUN:[0,545],UP:[1,425],DOWN:[2,360],LEFT:[3,325],RIGHT:[4,325],MISS:[5,300]}
 function play(name,ms){action=clips[name]?name:'RUN';start=ms}
 function pose(ms){
 let [row,duration]=clips[action], t=Math.max(0,ms-start)/duration
 if(t>=1||row===0){row=0;t=ms/545%1}
 const k=Math.sin(t*Math.PI)
 return {row,frame:Math.floor(t*8),x:74*k*((row===4)-(row===3)),y:row===1?-46*k:0}
 }
 function draw(c,x,y,ms,scale=1,practice=false){
 const p=pose(ms)
 c.save();c.translate(x+p.x*scale,y);c.scale(scale,scale)
 c.fillStyle='#68538d55';c.beginPath();c.ellipse(0,0,30+p.y*.25,6,0,0,7);c.fill()
 c.imageSmoothingEnabled=false
 if(p.row===3||p.row===4){for(let i=2;i>=1;i--){c.globalAlpha=.15*(3-i);c.drawImage(image,128*p.frame,128*p.row,128,128,-64-Math.round(p.x*i*.33),-106,128,128)}c.globalAlpha=1}
 // Turn only between gestures. Keep input and audio clocks independent.
 const phase=ms%6800
 const turning=practice&&look&&look.width&&p.row===0&&phase<1360
 if(turning){
   const side=phase<170||phase>1190
   const step=Math.floor((phase%545)/545*8)
   const frame=!side&&step===4&&phase<545?3:step
   c.drawImage(look,128*frame,side?128:0,128,128,-64,-106,128,128)
 }else c.drawImage(image,128*p.frame,128*p.row,128,128,-64,Math.round(p.y)-106,128,128)
 c.restore()
 }
 return {play,pose,draw}
}
if(typeof module!=='undefined')module.exports=createCat
