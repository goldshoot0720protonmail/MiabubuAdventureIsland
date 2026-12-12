const Arcade = (() => {
  const {rim,arc,dir,clamp,releaseTime}=Slam
  const dark='#160c35', ice='#55f7ff', red='#ff687a', gold='#ffdb27', side=[ice,red]
  const images=[]
  const asset=src=>'assets/'+src+'.png'
  function load(src) {
    const img=new Image()
    images.push(new Promise((resolve,reject)=>{img.onload=resolve; img.onerror=()=>reject(Error(src))}))
    img.src=asset(src)
    return img
  }
  const sky=load('sky'), beach=load('beach')
  let cam=160,venue=-1
  const cast=Slam.roster.map(p=>[0,1,2,3].map(n=>load('player-'+p.id+'-'+n)))
  const ready=Promise.all([...images, document.fonts.load('24px Anton'),document.fonts.load('24px Arcade')])
  const outlines=new Map()
  function outline(img,team){
    if(!outlines.has(img))outlines.set(img,[])
    const pair=outlines.get(img)
    if(!pair[team]){
      const layer=document.createElement('canvas')
      layer.width=img.width+14;layer.height=img.height+14
      const ctx=layer.getContext('2d')
      for(const [dx,dy] of [[-6,0],[6,0],[0,6],[0,-6],[-4,4],[-4,-4],[4,4],[4,-4]])
        ctx.drawImage(img,7+dx,7+dy)
      ctx.globalCompositeOperation='source-in'
      ctx.fillStyle=side[team]
      ctx.fillRect(0,0,layer.width,layer.height)
      ctx.globalCompositeOperation='source-over'
      ctx.drawImage(img,7,7)
      pair[team]=layer
    }
    return pair[team]
  }
  const scale=y=>1+y*.00034
  const floor=(x,y)=>[640+(x-640)*scale(y),494+y*.545]
  const pixel=p=>{
    const [x,y]=floor(p.x,p.y)
    return [x,y-p.h*scale(p.y)]
  }
  const two=n=>String(n).padStart(2,'0')
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const cn='"PingFang TC","Microsoft JhengHei",sans-serif'
  const g=document.getElementById('court').getContext('2d',{alpha:false})
  let c=g, stadium, trail=[], sparks=[], banner=null, shake=0, tick=0
  function path(points,fill,stroke,w=2) {
    c.beginPath()
    for(const [x,y] of points)c.lineTo(x,y)
    if(fill){c.closePath();c.fillStyle=fill;c.fill()}
    if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}
  }
  function rect(x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h)}
  function oval(x,y,w,h,fill,stroke,lw=2){
    c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2)
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.lineWidth=lw;c.strokeStyle=stroke;c.stroke()}
  }
  function gradient(y,h,...colors){
    const a=c.createLinearGradient(0,y,0,y+h)
    colors.forEach((v,i)=>a.addColorStop(i/(colors.length-1),v))
    return a
  }
  function text(str,x,y,size,fill='white',font='Anton',outline=0,align='center'){
    c.font=(font===cn?'900 ':'')+size+'px '+font
    c.textAlign=align;c.textBaseline='middle'
    if(outline){c.lineWidth=outline;c.strokeStyle=dark;c.lineJoin='round';c.strokeText(str,x,y)}
    c.fillStyle=fill;c.fillText(str,x,y)
  }
  function plate(x,y,w,h,fill,edge,k=10){
    path([[x+k,y],[x+w,y],[x+w-k,y+h],[x,y+h]],fill,edge)
  }
  function halo(x,y,r,color){
    const a=c.createRadialGradient(x,y,0,x,y,r)
    a.addColorStop(0,color);a.addColorStop(1,'transparent')
    rect(x-r,y-r,r*2,r*2,a)
  }
  function paw(x,y,s,color){
    c.save();c.translate(x,y);c.scale(s,s*.54)
    oval(0,10,29,24,color)
    for(const d of [-1,1]){
      oval(d*19,21,17,14,color)
      oval(d*36,-12,10,15,color)
      oval(d*13,-30,11,15,color)
    }
    c.restore()
  }
  function build(m){
    venue=m.venue
    stadium=document.createElement('canvas');stadium.width=1280;stadium.height=720
    c=stadium.getContext('2d')
    const bg=venue===0?beach:sky
    const bh=bg.height*1280/bg.width
    c.drawImage(bg,0,321-bh,1280,bh)
    rect(0,0,1280,140,gradient(0,140,'#17064885','transparent'))
    rect(0,320,1280,400,venue===0?gradient(320,400,'#9a8892','#b8a5a4','#89798c'):gradient(320,400,'#474868','#656884','#42415d'))
    let seed=77
    const random=()=>((seed=seed*16807%2147483647)/2147483647)
    for(let k=0;k<39000;k++)rect(random()*1280,320+random()*400,random()*3+1,1,random()>.5?'#0f143527':'#ffffe72b')
    for(let i=0;i<10;i++){
      let x=random()*1280,y=random()*370+323
      for(let j=0;j<12;j++){
        const xx=x+random()*14-5, yy=y+random()*9-2
        path([[x,y],[xx,yy]],null,'#14152e4a',1)
        x=xx;y=yy
      }
    }
    const line='#fff4c7', border='#512847'
    function court(points,fill,stroke=line,w=3){path(points.map(p=>floor(...p)),fill,stroke,w)}
    function circle(x,r,a=0,b=Math.PI*2) {
      return Array.from({length:85},(_,i)=>[x+Math.cos(a+(b-a)*i/84)*r,Math.sin(a+(b-a)*i/84)*r])
    }
    court([[66,-290],[1214,-290],[1214,290],[66,290],[66,-290]],'#ffb64910',border,12)
    for(const team of [0,1]){
      const {x}=rim(team),s=dir(team),base=x+s*71,ft=x-s*155
      const paint=venue?'#34375dc9':team===0?'#147e96ce':'#d56744ca'
      const a=Math.asin(290/arc),mid=team===0?Math.PI:0
      court([[base,290],[base,-290],...circle(x,arc,mid-s*a,mid+s*a)],'#5d204624',null)
      court(circle(x,arc,mid-a,mid+a),null)
      court(circle(ft,88),paint)
      court([[base,-88],[ft,-88],[ft,88],[base,88]],paint)
      for(let k=0;k<3;k++) for(const e of [1,-1]){
        court([[x-s*41*k,88*e],[x-s*41*k,101*e]],null,line,4)
      }
      court(circle(x,57,mid-Math.PI/2,mid+Math.PI/2),null,line,2)
    }
    court([[66,-290],[1214,-290],[1214,290],[66,290],[66,-290]],null,line,4)
    court([[640,-290],[640,290]],null)
    court(circle(640,120),'#412157eb',line,4)
    court(circle(640,109),'#190f47aa',gold,2)
    paw(640,492,1.52,'#ffcc46')
    text('M I A B U B U',640,538,14,'#fff0ad')
    // Courtside LED ribbon.
    rect(0,302,1280,28,'#120933');rect(0,302,1280,3,'#f36acf')
    rect(0,329,1280,4,'#401744')
    for(let j=0;j<6;j++){
      const x=106+j*214
      text(j%2?'STREET   MIABUBU  SLAM':venue?'★   TAIPEI   SKY   ★':'★   BEACH   CLUB   ★',x,317,16,j%2?gold:ice)
      for(let i=0;i<5;i++)plate(x+87+i*7,308,9,17,j%2?'#e93e8b':'#663bee',null,5)
    }
    for(let y=306;y<329;y+=4)rect(0,y,1280,1,'#0a062e70')
    for(let i=0;i<2;i++)stand(i)
    c=g
  }
  function stand(team){
    const s=dir(team), x=rim(team).x
    c.save();c.translate(x,312);c.scale(s,1)
    oval(90,182,50,13,'#38143880')
    path([[65,177],[84,161],[123,162],[125,186],[70,191]],dark,'#9968b8',3)
    path([[98,166],[98,-36],[53,-55]],null,dark,20)
    path([[95,160],[95,-31],[48,-50]],null,'#8664a9',5)
    path([[82,159],[82,49],[110,56],[110,167]],'#352462',dark,4)
    for(let y=60;y<141;y+=22)path([[85,y],[101,y+8],[101,y+13],[85,y+5]],side[1-team])
    path([[31,-97],[79,-119],[79,-18],[31,13]],'#2d2556d4',dark,8)
    path([[31,-97],[79,-119],[79,-18],[31,13]],'#96c5ff4a','#e0faff',4)
    path([[43,-49],[67,-60],[67,-19],[43,-6],[43,-49]],null,'#ffb490',4)
    path([[47,-2],[22,0]],null,dark,8);path([[47,-3],[22,-1]],null,'#ff4c20',5)
    oval(0,0,29,8,'#ab362740',dark,7)
    oval(0,0,29,8,null,'#ff6220',4)
    c.restore()
  }
  function net(team,m) {
    const x=rim(team).x
    const swish=m.phase==='break'&&m.reason==='score'&&m.offense===team
    const pull=swish?Math.sin((1.25-m.wait)*19)*m.wait:0
    c.save();c.translate(x,312)
    for(const color of ['#3b194f','#fffbe4']){
      const w=color[0]==='#'&&color[1]==='3'?4:1.8
      for(let i=-3;i<=3;i++) {
        for(let d of [-1,1]){
          const a=clamp(i+d,-3,3),b=clamp(i+d*2,-3,3)
          path([[9*i,5],[a*7+pull,28+pull*0.3],[b*6+pull*2,51+pull*.7]],null,color,w)
        }
      }
      path([[-18+pull*2,51+pull*.7],[18+pull*2,51+pull*.7]],null,color,w)
    }
    path([[-30,0],[-22,6],[0,9],[22,6],[30,0]],null,dark,9)
    path([[-30,-1],[-22,5],[0,8],[22,5],[30,-1]],null,'#ff5727',5)
    path([[-26,-1],[-18,3],[10,5]],null,'#ffe070',2)
    c.restore()
  }
  function base(p,m){
    const [x,y]=floor(p.x,p.y), s=scale(p.y), color=side[p.team]
    const active=m.control[p.team]===p.i
    oval(x,y+3,(43-p.h*.13)*s,12*s,'#270e38a6')
    oval(x,y+1,45*s,13*s,active?color+'48':null,dark,active?6:4)
    oval(x,y+1,45*s,13*s,null,color,active?4:2)
    if(m.owner===p.i){
      const d=dir(p.team)
      path([[x+d*49,y-6],[x+d*64,y],[x+d*49,y+6]],gold,dark,2)
    }
  }
  function player(p,m){
    const [x,y]=pixel(p),s=scale(p.y),speed=Math.hypot(p.vx,p.vy)
    const airborne=p.h>4, running=speed>25 && m.phase==='live'
    const frame=airborne||p.reach>0 ? 3: running ? 1+(Math.floor(p.step)%2) : 0
    const img=cast[p.id][frame]
    const h=117*s, w=img.width/img.height*h
    const bob=running?Math.abs(Math.sin(p.step*Math.PI))*5:0
    c.save();c.translate(x,y-bob);c.scale(p.face,1)
    const offset=([0,1,5].includes(p.id)?-9:-2)*s
    if(p.sprint && !motion.matches){
      for(let i=1;i<=4;i++){
        const y0=-i*20
        path([[-17,y0],[-60-10*Math.sin(tick*24+i),y0+6],[-25,y0+6]],side[p.team]+'b9')
      }
    }
    const panel=outline(img,p.team),edge=7*h/img.height
    c.drawImage(panel, -w/2+offset-edge, -h-edge, w+edge*2, h+edge*2)
    if(p.i===m.owner || m.flight?.shooter===p.i&&m.flight.kind==='dunk'){
      // Keep the palm on the upper half of a dribble and below the ball at release.
      const lift=m.ball.h-p.h
      const elevated=lift>74
      const handY=elevated ? -lift+14 : -Math.max(32,lift+11)
      const elbowY=clamp((handY-48)*.5,-65,-39)
      const sleeve=['#282533','#344594','#282535','#c99660','#79768a','#fff4da'][p.id]
      const skin=['#fff1da','#ffcab5','#ffeacf','#e39c69','#f9bb80','#fff7e5'][p.id]
      const arm=[[10,-58],[21,elbowY],[35,handY]]
      c.save()
      c.scale(s,s)
      c.lineCap='round'
      c.lineJoin='round'
      path(arm,null,dark,16)
      path(arm,null,p.id===4?skin:sleeve,11)
      path([[19,elbowY-2],[30,handY-2]],null,'#ffffff50',3)
      oval(35,handY,7,7,skin,dark,2)
      c.restore()
    }
    c.restore()
  }
  function label(p,m){
    const [x,y]=pixel(p),h=117*scale(p.y),human=p.team<m.humans
    const active=m.control[p.team]===p.i, color=side[p.team]
    const y0=Math.max(100,y-h-30)
    if(p.charge>0){
      const center=clamp(x+dir(p.team)*80,cam+72,cam+888)
      const green=m.zone(p)
      const releasing=Math.abs(releaseTime-p.charge)<=green
      const distance=Slam.dist(p,rim(p.team))
      const points=distance>arc?'3 PT':'2 PT'
      rect(center-64,y0-12,128,23,dark)
      rect(center-60,y0-8,120,15,'#694390')
      rect(center-60+(releaseTime-green)*120,y0-8,green*240,15,'#64ff88')
      const tickX=center-60+120*Math.min(1,p.charge)
      rect(tickX-4,y0-13,8,25,dark)
      rect(tickX-2.5,y0-12,5,23,'#fff')
      path([[tickX-6,y0-21],[tickX+6,y0-21],[tickX,y0-14]],releasing?gold:'#fff',dark,2)
      text(points,center-44,y0-26,18,releasing?gold:'#fff','Anton',4)
      return
    }
    if(!active)return
    plate(x-30,y0-3,60,23,color,dark,6)
    text(human?(p.team+1)+'P':'CPU',x,y0+9,17,dark)
    path([[x-8,y0+20],[x+8,y0+20],[x,y0+29]],color,dark,1.5)
    if(p.energy<.995){
      const [,foot]=floor(p.x,p.y)
      rect(x-32,foot+17,64,7,dark)
      rect(x-30,foot+19,p.energy*60,3,p.energy>.15?gold:red)
    }
    if(p.i===m.owner && m.isDunk(p)) text(m.superReady(p)?'SUPER!':'DUNK',x,y0-18,23,gold,'Anton',5)
  }
  function looseBall(flight) {
    const [x,y]=floor(flight.goal.x,flight.goal.y)
    const remaining=clamp(1-flight.t/flight.duration,0,1)
    const r=motion.matches ? 36 : 28+25*remaining
    oval(x,y,r,r*.38,'#fcad1c66',dark,7)
    oval(x,y,r,r*.38,null,gold,3.5)
    for(const k of [-1,1]){
      path([[x+k*(r+14),y-6],[x+k*(r+4),y],[x+k*(r+14),y+6]],gold,dark,2)
    }
  }
  function ball(m) {
    const [x,y]=pixel(m.ball), flying=m.flight?.kind
    const fire=flying==='dunk'||m.flight?.perfect
    if(flying && !motion.matches) {
      for(let i=1;i<trail.length;i++){
        c.globalAlpha=.7*i/trail.length
        path([trail[i-1],trail[i]],null,fire?gold:side[m.offense],i*2.9)
      }
      c.globalAlpha=1
    }
    if(fire)halo(x,y,52,'#ffca21')
    c.save();c.translate(x,y);c.scale(scale(m.ball.y),scale(m.ball.y))
    oval(0,0,17,17,gradient(-17,34,'#fff558','#ff8123','#d12612'),dark,3)
    c.rotate(tick*(flying?10:3)*dir(m.offense))
    path([[0,-16],[0,16]],null,dark,1.9)
    path([[-16,0],[16,0]],null,dark,1.9)
    for(const d of [-1,1]){
      c.beginPath();c.moveTo(12*d,-11);c.quadraticCurveTo(d,0,12*d,11);c.stroke()
    }
    c.restore()
    oval(x-6,y-9,4,2,'#fff8a5')
  }
  function hud(m) {
    const time=Math.ceil(m.time)
    const mid=640
    for(let i=0;i<2;i++){
      const s=dir(i), col=side[i], t=m.nations[i]
      const x=mid-s*273
      c.save();c.translate(x,40);c.transform(1,0,-.1,1,0,0)
      text(t.code,0,0,56,col,"Anton",10)
      rect(-43,30,86,5,m.offense===i?'#ffe84a':dark)
      c.restore()
      const num=mid-s*78
      text(two(m.score[i]),num,44,60,'#fff','Arcade',9)
      const tx=mid-s*304,y=686
      const power=m.meter[i]
      rect(tx-145,y-19,290,38,dark)
      rect(tx-141,y-15,282,30,'#d6ecff')
      rect(tx-138,y-12,276,24,'#162150')
      for(let j=0;j<23;j++){
        const n=(i===0?j:22-j)
        rect(tx-136+n*12,y-10,10,20,j*100/23<power?(power===100&&Math.floor(tick*10)%2?'#ffffff':j<13?col:gold):'#38345e')
      }
      const title=power===100?'SUPER READY!':(i>=m.humans?'CPU':i+1+'P')+'  SUPER'
      text(title,tx-126*s,y-28,25,power===100?gold:'#fff','Anton',5,i?'right':'left')
      const active=m.players[m.control[i]]
      const [ax,ay]=floor(active.x,active.y)
      if(ax-cam<12 || ax-cam>948) {
        const left=ax-cam<12
        text(left?'◀':'▶',left?187:1092,ay-68,32,col,cn,5)
      }
    }
    text('-',640,42,49,gold,'Arcade',9)
    plate(530,648,220,65,dark,'#ffe6a3',10)
    text(Math.floor(time/60)+':'+two(time%60),610,679,49,time<11?red:gold,'Arcade')
    rect(679,657,54,46,'#352970')
    text(two(Math.ceil(m.shotClock)),706,679,35,m.shotClock<=3?red:'white','Arcade')
    if(m.ot) text('OT',640,628,22,gold,'Anton',5)
    if(m.round)text('CUP  '+m.round+' / '+Tour.rounds,640,91,22,'#fff','Anton',5)
  }
  function announce(m) {
    if(m.phase==='ready'){
      rect(0,0,1280,720,'#12072e4a')
      text(m.ot?'延長賽  15 秒':Slam.venues[m.venue]+'   /   3 ON 3',640,226,25,'white',cn,8)
      text(m.wait>1?'READY':'SET',640,313,102,gold,'Anton',12)
      text(m.humans?'1P  攻右框   ▶':'CPU  vs  CPU',640,391,23,ice,cn,8)
    } else if(banner?.life>0) {
      const {title,color,big}=banner
      c.save();c.translate(640,big?185:153);c.rotate(-.055);c.transform(1,0,-.12,1,0,0)
      c.globalAlpha=clamp(banner.life*6,0,1)
      if(big){
        plate(-181,-25,362,61,dark,null,19)
        path([[-200,41],[157,31],[-140,48]],color)
        text(banner.credit,0,66,25,'white',cn,6)
      }
      text(title,0,0,big?52:36,color,'Anton, '+cn,8)
      c.restore()
    }
  }
  function effect(e,m) {
    const team=e.i!=null?m.players[e.i].team:e.team??m.offense
    const colors=side[team]
    const msg={super:'SUPER SLAM!',hot:'SUPER READY!',go:'GO!',steal:'STEAL!',block:'BLOCK!',perfect:'PERFECT!',violation:'進攻超時',launch:'DUNK!'}
    if((e.type==='early'||e.type==='late')&&team<m.humans) {
      banner={title:e.type==='early'?'出手太早':'出手太晚',life:.56,color:'#fff2a7',big:false}
    }
    if(msg[e.type])banner={title:msg[e.type],life:.73,color:e.type==='perfect'?gold:colors,big:false}
    if(e.type==='score'){
      const {points,dunk,i,assist}=m.lastScore
      banner={title:(points===4?'SUPER SLAM!':dunk?'SLAM!':points===3?'DEEP!':'SWISH!')+'  +'+points,life:1.2,color:gold,big:true,
        credit:m.players[i].name+' 得分'+(assist==null?'':'   ·   '+m.players[assist].name+' 助攻')}
      if(!motion.matches){
        shake=dunk?10:3
        for(let i=0;i<46;i++)sparks.push({x:rim(team).x,y:312,vx:Math.random()*510-255,vy:-Math.random()*415,
          life:Math.random()*.6+.25,color:[gold,'white',colors,'#fb5d24'][i%4]})
      }
    }
  }
  function render(m,dt){
    if(!stadium||venue!==m.venue)build(m)
    const target=clamp(m.ball.x+dir(m.offense)*64-480,0,320)
    cam+=(target-cam)*(1-Math.exp(-dt*8.3))
    if(dt>0){
      tick+=dt
      if(banner)banner.life-=dt
      shake=Math.max(0,shake-dt*33)
      if(m.flight){trail.push(pixel(m.ball));if(trail.length>11)trail.shift()}else trail=[]
      sparks=sparks.filter(p=>p.life>0)
      for(const p of sparks){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=790*dt}
    }
    c.save()
    if(shake>0)c.translate(shake*Math.sin(tick*103),shake*Math.cos(tick*91))
    c.translate(-Math.round(cam),0)
    c.drawImage(stadium,0,0)
    if(m.flight?.superDunk && !motion.matches){
      const [sx,sy]=pixel(m.ball)
      rect(0,0,1280,720,'#23114a77')
      halo(sx,sy,205,'#ffcf3566')
      for(let i=0;i<24;i++){
        const a=i*Math.PI/12+tick*.8,u=Math.cos(a),v=Math.sin(a)
        path([[sx+u*125,sy+v*125],[sx+u*700,sy+v*700]],null,i%3?'#fff3b26b':'#ff862d8f',i%6+1)
      }
    }
    if(m.flight?.kind==='loose')looseBall(m.flight)
    for(const p of m.players)base(p,m)
    const [bx,by]=floor(m.ball.x,m.ball.y)
    oval(bx,by,13,5,'#250e3888')
    const order=[...m.players].sort((a,b)=>a.y-b.y)
    for(const p of order)player(p,m)
    ball(m)
    net(0,m);net(1,m)
    for(const p of sparks)rect(p.x,p.y,6,8,p.color)
    for(const p of order)if(p.i!==m.owner)label(p,m)
    if(m.owner>=0)label(m.players[m.owner],m)
    c.restore()
    c.save();c.translate(-160,0);hud(m);announce(m);c.restore()
  }
  function reset(){cam=160;trail=[];sparks=[];banner=null;shake=tick=0}
  return {ready,render,effect,reset,asset}
})()
