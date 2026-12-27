// Music encounters observe resolved notes. They never score a gesture themselves.
function createBattle(chart,transport){
 const beat=60000/chart.bpm,notes=chart.notes
 const cuts=chart.difficulty==='hard'?[18047,40547]:chart.bpm===128?[17812,40312]:[17455,39818]
 const stops=cuts.map(time=>time+290)
 const skills=[
  ['脉冲利爪','每次命中额外造成 1 点伤害'],
  ['星核过载','每 3 次 Perfect 反击一次，原为 4 次'],
  ['棱镜护盾','立即增加 4 点护盾'],
  ['荆棘装甲','挡住标记攻击时反弹 5 点伤害'],
  ['月光修复','每次蓄满反击，恢复 1 点护盾'],
  ['雷鸣回响','每次蓄满反击额外造成 6 点伤害'],
  ['疾风连爪','每连续命中 5 次，追加 7 点伤害']
 ]
 const max=Math.round(notes.length*4.25),life=Math.ceil(notes.length*.064)
 const b={hp:max,max,shield:life,charge:0,combo:0,shots:0,phase:0,picked:[],offered:[],mode:'play',at:0,flash:-999,log:'',counter:4}
 const marked=notes.map((n,i)=>{
  const phase=n.time>stops[1]?2:n.time>stops[0]?1:0
  return (i+1)%(5-phase)===0
 })
 function offer(t){
  b.mode='pick';b.at=t
  const pool=skills.map((_,i)=>i).filter(i=>!b.picked.includes(i))
  b.offered=[]
  while(b.offered.length<3)b.offered.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0])
  if(b.phase)transport.pause()
 }
 offer(0)
 function tap(x,y){
  if(b.mode!=='pick')return false
  if(x>=30&&x<=330&&y>=205&&y<463&&(y-205)%86<76){
   const id=b.offered[Math.floor((y-205)/86)]
   b.picked.push(id)
   if(id===1)b.counter=3
   if(id===2)b.shield+=4
   b.phase++;b.flash=-999;b.log=''
   if(b.phase===1){b.mode='play';transport.resume(true)}
   else {b.mode='ready';b.until=Date.now()+beat*2}
  }
  return true
 }
 function hold(t){
  if(b.mode==='ready'&&Date.now()>=b.until){b.mode='play';transport.resume(false);return true}
  if(b.mode!=='play')return true
  if(b.hp&&b.shield&&b.phase<3&&t>=stops[b.phase-1]){
   offer(t);return true
  }
  return false
 }
 function resolve(i,g,t){
  if(!b.hp||!b.shield||b.mode!=='play')return
  const has=id=>b.picked.includes(id)
  if(g==='MISS'){
   b.combo=0
   if(marked[i]){b.shield--;b.log='破盾 −1';b.flash=t}
   return
  }
  const perfect=g==='PERFECT+'||g==='PERFECT'
  let damage=2+Number(perfect)+Number(has(0))
  b.combo++
  if(has(6)&&b.combo%5===0)damage+=7
  if(has(3)&&marked[i])damage+=5
  if(perfect)b.charge++
  const burst=b.charge>=b.counter
  if(burst){
   b.charge=0;b.shots++;damage+=has(5)?12:6
   if(has(4))b.shield=Math.min(life+(has(2)?4:0),b.shield+1)
  }
  b.hp=Math.max(0,b.hp-damage)
  b.flash=t;b.log=(burst?'反击 ':marked[i]?'格挡 ':'')+'−'+damage
 }
 function face(c,x,y,size,hit,clock){
  c.save();c.translate(x,y);c.scale(size,size)
  const poly=(pts,color)=>{c.fillStyle=color;c.beginPath();for(const p of pts)c.lineTo(...p);c.closePath();c.fill()}
  for(const s of [-1,1]){
   c.save();c.scale(s,1)
   const tip=-14+5*Math.sin(clock*6.283)
   poly([[12,-4],[38,tip],[32,5],[25,3],[23,11],[10,9]],'#aa77fd')
   poly([[14,0],[32,tip+5],[26,1],[19,4]],'#45277a')
   c.restore()
  }
  poly([[-21,-24],[-8,-15],[8,-15],[21,-24],[20,5],[13,17],[0,21],[-13,17],[-20,5]],hit?'#fff':'#ff68b1')
  poly([[-17,-14],[-9,-9],[9,-9],[17,-14],[16,5],[9,14],[-9,14],[-16,5]],'#1b1745')
  for(const s of [-1,1])poly([[s*3,2],[s*14,-4],[s*11,5],[s*5,6]],hit?'#fff':'#62fff3')
  poly([[-4,8],[4,8],[0,13]],'#f272b9')
  c.restore()
 }
 function hud(c,t,box,text,rect){
  box(12,13,336,101,'#26214a')
  const age=t-b.flash
  face(c,50,54,.9,age>=0&&age<85,t/beat)
  text(b.hp?'夜翼  ·  '+b.phase+'/3':'夜翼已击破',143,39,14,'#ffe3f4')
  text(b.hp+' / '+max,282,39,13,'#fff')
  rect(94,49,232,8,'#574065');rect(94,49,232*b.hp/max,8,'#ff61aa')
  text('盾 '+b.shield,48,96,15,'#71fff7')
  text('反击',111,95,13,'#d7eaff')
  for(let k=0;k<b.counter;k++)rect(132+k*16,85,12,10,k<b.charge?'#6cfff1':'#564f81')
  text(!b.hp?'胜利冲刺':age<320?b.log:'★ 漏接扣盾',266,96,13,'#ffe49e')
  rect(94,67,232,2,'#514577');rect(94,67,232*Math.min(1,t/chart.durationMs),2,'#70b7d9')
 }
 function overlay(c,box,text,rect){
  if(b.mode==='ready'){
   box(112,127,136,42,'#342856')
   text('准备  '+Math.max(1,Math.ceil((b.until-Date.now())/beat)),180,155,19,'#fff')
   return
  }
  if(b.mode!=='pick')return
  rect(0,0,360,640,'rgba(9,8,33,.88)')
  face(c,180,60,1.55,false,Date.now()/1100)
  text(b.phase?'第 '+(b.phase+1)+' 阶段  ·  技能升级':'夜翼来袭  ·  选择初始技能',180,122,21,'#fff')
  text('命中攻击，Perfect 蓄力反击',180,153,15,'#6fffee')
  text('★ 音符照常滑，漏接扣盾。曲终前击破夜翼',180,179,13,'#ffdaed')
  b.offered.forEach((id,j)=>{
   const y=205+j*86
   box(30,y,300,76,'#332957','#81dbec')
   text('0'+(j+1),58,y+44,18,'#79f8ee')
   c.save();c.textAlign='left'
   c.font='bold 17px sans-serif';c.fillStyle='#ffcee6';c.fillText(skills[id][0],88,y+30)
   c.font='13px sans-serif';c.fillStyle='#fff';c.fillText(skills[id][1],88,y+55,231);c.restore()
  })
  text(b.phase?'选好后倒数两拍，按住屏幕准备接回':'点选一项开战 · 本局还有两次随机升级',180,491,14,'#fff')
  if(b.picked.length)text('已装备  '+b.picked.map(i=>skills[i][0]).join('  ·  '),180,528,13,'#84f7eb')
  text('退出挑战',180,589,15,'#e1dbfa')
 }
 return {b,marked,tap,hold,resolve,hud,overlay}
}
if(typeof module!=='undefined')module.exports=createBattle
