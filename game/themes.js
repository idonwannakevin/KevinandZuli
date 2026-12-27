// One horizontal atlas per theme. Equal cells ordered UP, DOWN, LEFT, RIGHT.
function createNotes(createImage, map){
 const themes=[
  {id:'sweets',title:'云端甜点',file:'sweets.png',effect:'sugar'},
  {id:'fruit',title:'缤纷果园',file:'fruit.png',effect:'juice'}
 ]
 const cache={}
 let selected=Math.max(0,themes.findIndex(v=>v.id===map.noteTheme))
 function load(){
  const item=themes[selected]
  if(!cache[item.id]){
   const img=createImage()
   img.onload=()=>{item.ready=true}
   img.onerror=()=>{item.failed=true}
   cache[item.id]=img
   img.src=item.file
  }
 }
 load()
 function next(){selected=(selected+1)%themes.length;load()}
 // The arrow centre is the timing anchor. The collectible stays secondary.
 function draw(c,id,x,y,scale,color,focus=0,quiet=false,rescue=null,wave=null){
  const theme=themes[selected],img=cache[theme.id]
  c.save();c.translate(x,y);c.scale(scale,scale)
  function pill(w,h,r,col){
   c.fillStyle=col;c.beginPath()
   c.moveTo(-w+r,-h);c.lineTo(w-r,-h);c.quadraticCurveTo(w,-h,w,-h+r)
   c.lineTo(w,h-r);c.quadraticCurveTo(w,h,w-r,h)
   c.lineTo(-w+r,h);c.quadraticCurveTo(-w,h,-w,h-r)
   c.lineTo(-w,-h+r);c.quadraticCurveTo(-w,-h,-w+r,-h);c.fill()
  }
  const ink='#282647'
  if(focus>0){
   const alpha=c.globalAlpha
   c.globalAlpha=alpha*focus
   pill(45,23,16,quiet?'#c5dfdf':'#fff8dd')
   c.globalAlpha=alpha
  }
  pill(43,21,14,ink);pill(40.5,18.5,12,color)
  if(rescue)rescue.kitten(c,-26,1,.64,wave.cat)
  else if(theme.ready&&!quiet){
   const cell=img.width/4
   c.imageSmoothingEnabled=true
   c.drawImage(img,cell*(id-1),0,cell,img.height,-38,-15,23,30)
  }
  c.fillStyle='#35315c66'
  c.fillRect(20,-1.5,15,3)
  if(quiet&&!rescue)c.fillRect(-35,-1.5,15,3)
  c.rotate([0,0,Math.PI,-Math.PI/2,Math.PI/2][id])
  c.lineWidth=6.5+focus;c.lineCap='round';c.lineJoin='round';c.strokeStyle=ink
  c.beginPath();c.moveTo(0,11);c.lineTo(0,-11)
  c.moveTo(-10,-1);c.lineTo(0,-11);c.lineTo(10,-1);c.stroke()
  c.restore()
 }
 function icon(c,i,x,y){
  const theme=themes[selected],img=cache[theme.id]
  if(theme.ready)c.drawImage(img,img.width*i/4,0,img.width/4,img.height,x-22,y-29,44,58)
 }
 return {icon,draw,next,get effect(){return themes[selected].effect},get title(){return themes[selected].title},get id(){return themes[selected].id}}
}
if(typeof module!=='undefined')module.exports=createNotes
