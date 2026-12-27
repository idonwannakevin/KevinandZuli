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
 function draw(c,id,x,y,scale,color){
  const theme=themes[selected],img=cache[theme.id]
  c.save();c.translate(x,y);c.scale(scale,scale)
  const ink='#362052'
  function bar(w,h,dy,shade){
   c.fillStyle=shade;c.fillRect(-w/2,dy-h,w,h)
  }
  bar(92,8,0,ink);bar(86,4,-2,color);bar(76,2,-2,'#fffde8')
  const ready=theme.ready
  if(ready){
   const cell=img.width/4
   const h=theme.height||58
   const w=h*cell/img.height
   c.imageSmoothingEnabled=true
   c.drawImage(img,cell*(id-1),0,cell,img.height,-20-w/2,-29-h/2,w,h)
  }
  c.translate(ready?22:0,-25)
  for(const [r,col] of [[21,ink],[18,color],[15,'#fffbef']]){
   c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fillStyle=col;c.fill()
  }
  c.rotate([0,0,Math.PI,-Math.PI/2,Math.PI/2][id])
  c.beginPath()
  for(const [a,b] of [[-13,-1],[0,-14],[13,-1],[8,4],[4,0],[4,12],[-4,12],[-4,0],[-8,4]])c.lineTo(a,b)
  c.closePath();c.fillStyle=ink;c.fill()
  c.restore()
 }
 function icon(c,i,x,y){
  const theme=themes[selected],img=cache[theme.id]
  if(theme.ready)c.drawImage(img,img.width*i/4,0,img.width/4,img.height,x-22,y-29,44,58)
 }
 return {icon,draw,next,get effect(){return themes[selected].effect},get title(){return themes[selected].title},get id(){return themes[selected].id}}
}
if(typeof module!=='undefined')module.exports=createNotes
