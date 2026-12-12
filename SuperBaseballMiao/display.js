const Park=(()=>{
  const canvas=document.getElementById('diamond'), screen=canvas.getContext('2d',{alpha:false})
  const {players,teams,types,clamp}=Miao
  const smallMotion=matchMedia('(prefers-reduced-motion: reduce)')
  const touch=matchMedia('(any-pointer:coarse)')
  let c=screen
  const pics={}, promises=[]
  const src=name=>'assets/'+name+'.png'
  for(const name of ['park','wind','release','hitters','contact','catches',
    ...players.flatMap(p=>[0,1,2].map(k=>'player-'+p.id+'-'+k))]){
    const img=new Image()
    promises.push(new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error(name))}))
    img.src=src(name)
    pics[name]=img
  }
  const ready=Promise.all([...promises,document.fonts.load('24px Anton')])
  const dark='#03162f',gold='#ffdc3a',aqua='#50fff8',lime='#62ff89',white='#fffbe8',colors=['#ff6848',aqua]
  const zh='"PingFang TC","Microsoft JhengHei",sans-serif'
  const lerp=(a,b,t)=>a+(b-a)*t
  const ease=t=>t*t*(3-2*t)
  const sat=t=>clamp(t,0,1)
  const {sin,cos,PI}=Math
  const zone={x:640,y:478,w:78,h:81}
  const screenZone=p=>[zone.x+p.x*zone.w,zone.y+p.y*zone.h]
  function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
  function path(pts,fill,line,w=2){
    c.beginPath()
    for(const p of pts)c.lineTo(...p)
    if(fill){c.closePath();c.fillStyle=fill;c.fill()}
    if(line){c.strokeStyle=line;c.lineWidth=w;c.stroke()}
  }
  function disc(x,y,w,h,fill,line,l=2){
    c.beginPath();c.ellipse(x,y,w,h,0,0,2*PI)
    if(fill){c.fillStyle=fill;c.fill()}
    if(line){c.strokeStyle=line;c.lineWidth=l;c.stroke()}
  }
  function ramp(y,h,...colors){
    const g=c.createLinearGradient(0,y,0,y+h)
    colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s))
    return g
  }
  function plate(x,y,w,h,col,edge,k=10){
    path([[x+k,y],[x+w,y],[x+w-k,y+h],[x,y+h]],col,edge,2)
  }
  function text(s,x,y,size,col=white,latin=false,outline=0,align='center'){
    c.font=latin?size+'px Anton,'+zh:'900 '+size+'px '+zh
    c.textAlign=align;c.textBaseline='middle';c.lineJoin='round'
    if(outline){c.strokeStyle=dark;c.lineWidth=outline;c.strokeText(s,x,y)}
    c.fillStyle=col;c.fillText(s,x,y)
  }
  function glow(x,y,r,col){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,col);g.addColorStop(1,'transparent')
    box(x-r,y-r,2*r,2*r,g)
  }
  function sheet(name,id,x,y,h,flip=false){
    const img=pics[name],w=img.width/3,hh=img.height/2
    c.save();c.translate(x,y);c.scale(flip?-1:1,1)
    c.drawImage(img,id%3*w,Math.floor(id/3)*hh,w,hh,-h/2,-h,h,h)
    c.restore()
  }
  function actor(id,x,y,h,frame=0,flip=false){
    const img=pics['player-'+id+'-'+frame],w=h*img.width/img.height
    c.save();c.translate(x,y);c.scale(flip?-1:1,1)
    c.drawImage(img,-w/2,-h,w,h)
    c.restore()
  }
  function gem(x,y,w,h,fill,stroke=white){
    path([[x,y-h],[x+w,y],[x,y+h],[x-w,y],[x,y-h]],fill,stroke,2)
  }
  function baseball(x,y,r,spin,charged=false){
    c.save();c.translate(x,y)
    if(charged)glow(0,0,3.3*r,'#ffe737')
    disc(0,0,r,r,ramp(-r,2*r,'white','#fffbe3','#b6cbde'),dark,Math.max(1.3,r*.1))
    c.rotate(spin)
    c.lineWidth=Math.max(1,r*.1);c.strokeStyle='#ee3647'
    for(const d of [-1,1]){
      c.beginPath();c.moveTo(r*.67*d,-r*.68);c.quadraticCurveTo(r*.015*d,0,r*.67*d,r*.68);c.stroke()
      if(r>11)for(let i=-2;i<=2;i++){
        const a=i*.25,u=r*d*(.35+a*a*.7)
        path([[u-r*.102,a*r-r*.05],[u+r*.102,a*r+r*.05]],null,'#ee3647',r*.074)
      }
    }
    c.restore()
  }
  function cache(build){
    const layer=document.createElement('canvas')
    layer.width=1280;layer.height=720;c=layer.getContext('2d')
    build()
    c=screen
    return layer
  }
  let behind,overhead
  function stadium(h){
    c.drawImage(pics.park,0,0,1280,h)
    const y=h*.928
    for(let i=0;i<5;i++){
      const label=['MIABUBU','◈   STAR   LEAGUE','400','◈   STAR   LEAGUE','MIABUBU'][i]
      if(h>200||i!==2)text(label,128+256*i,y,Math.min(h*.078,18),i===2?gold:'#d3ffff',true)
    }
  }
  function grain(y,h,n){
    let seed=97
    const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647}
    for(let k=0;k<n;k++)box(rand()*1280,y+h*rand(),2+rand()*5,1+rand()*2,rand()<.5?'#fffbc619':'#000b201a')
  }
  function fieldGrass(y){
    box(0,y,1280,720-y,ramp(y,720-y,'#087f79','#29ac70','#21955a','#0a543f'))
    for(let k=-10;k<10;k+=2){
      const p=640+k*98
      path([[p,y],[p+98,y],[640+280*(k+1),720],[640+280*k,720]],'#05584338')
    }
  }
  function homeView(){
    stadium(252)
    fieldGrass(252)
    const dirt=ramp(274,420,'#ad6042','#f79956','#d97943','#a74534')
    path([[0,345],[640,264],[1280,345],[1280,397],[640,284],[0,397]],dirt)
    disc(640,338,148,32,'#80352f')
    disc(640,334,151,31,dirt)
    disc(640,329,103,20,'#ffbd7f59')
    path([[609,330],[671,330],[675,337],[605,337]],white)
    disc(640,675,627,224,dirt,'#f5bc7c',5)
    for(const d of [-1,1]){
      path([[640,607],[640+d*720,342]],null,'#fff3d8',5)
      path([[640+d*146,530],[640+d*310,530],[640+d*459,710],[640+d*194,710],[640+d*146,530]],null,'#fff1d8dd',5)
      for(let i=0;i<3;i++)path([[640+d*92,581+i*8],[640+d*125,581+i*8]],null,'#9d4a37',2)
    }
    grain(253,460,8800)
    path([[580,588],[700,588],[706,610],[640,635],[574,610]],'#d0b297',dark,2)
    path([[580,584],[700,584],[706,606],[640,630],[574,606]],'#fff8e4','#fff',2)
    box(0,620,1280,100,ramp(620,100,'transparent','#0310278e'))
  }
  const bases=[[640,623],[840,488],[640,353],[440,488],[640,623]]
  const world=(angle,distance)=>{
    const a=angle*PI/180
    return [640+6.6*distance*sin(a),623-3.77*distance*cos(a)]
  }
  function wideView(){
    stadium(160)
    fieldGrass(160)
    const arc=[]
    for(let j=-45;j<=45;j++)arc.push(world(j,119-Math.abs(j)*.36))
    path([[0,170],[0,373],...arc,[1280,373],[1280,160],[0,160]],'#054857')
    path(arc,null,'#001b32',27);path(arc,null,'#1d5373',20);path(arc,null,'#ffeb71',4)
    for(let i=-40;i<=40;i+=10){
      const [x,y]=world(i,119-Math.abs(i)*.36)
      text(i===0?'400':'★',x,y+1,15,gold,true,3)
    }
    for(const a of [-45,45]){
      const [x,y]=world(a,102.8)
      path([[x,y],[x,y-129]],null,dark,8);path([[x,y],[x,y-129]],null,gold,4)
      path([[640,623],[x,y]],null,white,3)
    }
    path(bases,null,'#ad5134',42);path(bases,null,'#dc8750',34);path(bases,null,'#fff5de',3)
    for(const [x,y] of bases.slice(0,4)){
      disc(x,y,42,25,'#e2975c')
      gem(x,y,17,10,'#fffddd')
    }
    disc(640,488,39,22,'#dd8851');box(628,485,24,5,white)
    grain(180,520,4900)
  }
  function count(m){
    plate(15,15,259,94,'#04132dec','#83e3f2',7)
    for(let i=0;i<2;i++){
      const y=40+i*43
      plate(29,y-18,62,36,colors[i],null,6)
      text(i===0?'1P':m.humans===2?'2P':'CPU',60,y,21,dark,true)
      text(teams[i],143,y,23)
      text(String(m.scores[i]).padStart(2,'0'),221,y+1,30,gold,true)
      if(m.offense===i)path([[250,y-7],[260,y],[250,y+7]],gold)
    }
    plate(281,15,190,94,'#04132de8','#83e3f2',7)
    for(let i=0;i<3;i++){
      const y=35+i*27
      text('BSO'[i],313,y,20,white,true)
      const n=[m.balls,m.strikes,m.outs][i]
      for(let j=0;j<[4,3,3][i];j++)disc(345+j*27,y,9,9,j<n?[lime,gold,'#ff493e'][i]:'#354c68','#8ca4b3',1)
    }
    plate(479,15,167,94,'#04132de8','#83e3f2',7)
    text(m.inning+(m.offense?'下':'上'),519,48,26)
    text(m.inning>m.innings?'延長':'共 '+m.innings+' 局',518,81,14,'#a5d9ee')
    for(let i=0;i<3;i++)gem(590+[23,0,-23][i],[63,42,63][i],17,14,m.bases[i]==null?'#1a364e':gold)
    gem(590,84,8,6,'#7d99b9')
  }
  function nameplates(m){
    for(let k=0;k<2;k++){
      const bat=k===0,x=bat?25:991,p=bat?m.batter:m.pitcher,team=bat?m.offense:m.defense
      const bg=colors[team]
      plate(x,482,267,102,'#041733ee',bg)
      plate(x+12,466,118,34,bg)
      text((bat?'打者  ':'投手  ')+(team===1&&m.humans===1?'CPU':(team+1)+'P'),x+72,484,18,dark)
      text(p.name,x+83,532,29)
      text(bat?(m.strong?'強打':'巧打'):(m.cpu(m.defense)&&m.phase==='ready'?'配球中':types[m.pick].name),x+203,530,21,gold)
      if(bat){
        text(m.charged?'MAX':'能量',x+50,563,16,m.charged?gold:white,m.charged)
        for(let i=0;i<3;i++)plate(x+81+i*54,556,50,13,i<m.meter[team]?gold:'#34567b',null,4)
      }else text(m.pitch&&m.phase!=='switch'?m.pitch.speed+' km/h':'◈   '+p.role+'型',x+139,563,18,'#c4eeff')
    }
  }
  function viewPitch(m){
    c.drawImage(behind,0,0)
    const flying=m.phase==='flight',wind=m.phase==='wind',pitch=m.pitch
    const waiting=m.phase==='ready',t=flying?m.age/pitch.time:0
    // Fielders and occupied corners sit on the far side of the dirt.
    for(const d of [-1,1]){
      const id=m.ids[3*m.defense+(m.inning+(d===1?0:1))%3],x=640+405*d
      disc(x,301,27,6,'#00173766')
      actor(id,x,301,66,0,d===1)
    }
    m.bases.forEach((id,i)=>{
      if(id!=null)actor(id,[1135,735,145][i],[341,286,341][i],i===1?59:84,1,i<2)
    })
    const thrown=flying||m.phase==='result'
    const raise=wind?sin(PI*sat(m.age/.58))*13:0
    disc(640,344,68,14,'#38193599')
    sheet(thrown?'release':'wind',m.pitcher.id,640+(thrown?5:0),348,155+raise,!thrown)
    const sw=m.swing,batting=sw && (flying||m.phase==='result')
    const left=m.aim.x*43,down=m.aim.y*24
    disc(421+left,632,140,23,'#42183277')
    if(m.charged)glow(406,497,212,'#ffe63096')
    if(batting){
      // The extended bat reaches home plate at contact.
      const by=651+down
      if(!smallMotion.matches){
        c.save();c.translate(471,491+down)
        for(let i=0;i<4;i++){
          c.beginPath();c.ellipse(0,0,184-i*6,93-i*4,-.1,-2.63,.2)
          c.lineWidth=8-i;c.strokeStyle=[gold,'#ffe265','#fff5b2','#ff782d'][i];c.stroke()
        }
        c.restore()
      }
      sheet('contact',m.batter.id,482+left,by,346)
    }else{
      const bob=smallMotion.matches?0:Math.sin(m.tick*5)*3
      sheet('hitters',m.batter.id,420+left,649+down+bob,348)
    }
    if(waiting||flying||wind){
      box(562,397,156,162,'#0134553f')
      c.lineWidth=3;c.strokeStyle='#fffff2e3';c.strokeRect(562,397,156,162)
      for(const d of [1,2]){
        path([[562+d*52,397],[562+d*52,559]],null,'#ffffff73',1)
        path([[562,397+d*54],[718,397+d*54]],null,'#ffffff73',1)
      }
      const reticle=waiting&&!m.cpu(m.defense)?m.target:m.aim
      if((!m.cpu(m.offense)||waiting)&&!batting){
        const [x,y]=screenZone(reticle),color=waiting&&!m.cpu(m.defense)?aqua:gold
        for(const col of [dark,color]){
          const r=m.strong?27:37
          disc(x,y,r,r*.69,null,col,col===dark?7:3)
          for(const s of [-1,1])path([[x+s*6,y],[x+s*19,y]],null,col,col===dark?7:3)
        }
        disc(x,y,3,3,color)
      }
    }
    if(flying){
      const [px,py]=screenZone(pitch)
      if(t>.22&&!batting&&!m.cpu(m.offense))disc(px,py,10,10,'#fff9',dark,2)
      const point=v=>{
        const t=Math.min(1,v)
        const u=t*(.59+.41*t)
        return [lerp(602,px,u)+pitch.curve*sin(t*PI)*74,
          lerp(275,py,u)-sin(t*PI)*(56+pitch.drop*66)]
      }
      if(!smallMotion.matches)for(let i=1;i<8;i++){
        c.globalAlpha=(8-i)*.075
        disc(...point(Math.max(0,t-i*.024)),8+12*t,8+12*t,aqua)
      }
      c.globalAlpha=1
      baseball(...point(t),8+13*t,m.tick*13)
      const w=m.window()
      gauge(640,599,(sw?sw.at:m.age)/(pitch.time+.14),(pitch.time-.05)/(pitch.time+.14),w*.62/(pitch.time+.14))
    }
    nameplates(m)
  }
  function gauge(x,y,v,center,size){
    const width=246
    box(x-width/2-5,y-5,width+10,26,dark)
    box(x-width/2,y,width,16,'#496884')
    box(x-width/2+width*(center-size),y,2*size*width,16,lime)
    box(x-width/2+width*center-2,y,4,16,'#e8ffb0')
    box(x-width/2+sat(v)*width-4,y-6,8,28,white)
  }
  function runner(id,k,s){
    const n=clamp(k,0,3),p=bases[n],q=bases[n+1]
    const x=lerp(p[0],q[0],s),y=lerp(p[1],q[1],s)
    disc(x,y,21,7,'#542343a0',gold)
    actor(id,x,y,65,s>0&&s<1?1+Math.floor(s*8)%2:0,n===1||n===2)
  }
  function birdView(m){
    const h=m.hit,t=m.phase==='result'?1:sat(m.age/h.span)
    c.drawImage(overhead,0,0)
    const homer=h.value===4
    const [tx,ty]=world(h.angle,Math.min(123,h.distance))
    const index=h.angle<-15?0:h.angle>15?2:1
    for(let i=0;i<3;i++){
      const [a,b]=world((i-1)*30,h.low?52:86)
      const s=index===i?ease(sat(t/.8))*(homer?.6:1):0
      const x=lerp(a,tx,s),y=lerp(b,ty,s)
      const id=m.ids[3*m.defense+i]
      disc(x,y,27,8,'#032e3f8c',aqua)
      if(!homer && index===i && t>.5 && t<.95)sheet('catches',id,x,y-30*sin((t-.5)/.45*PI),91,tx<a)
      else actor(id,x,y,68,index===i&&s<1?1+Math.floor(14*t)%2:0,tx<a)
    }
    if(!homer)disc(tx,ty,29,12,null,gold,3)
    if(m.phase==='result'){
      m.bases.forEach((id,i)=>{if(id!=null)runner(id,i,1)})
    }else{
      ;[h.batter,...h.runners].forEach((id,i)=>{
        if(id==null)return
        const k=i+(h.out?Math.min(t,1-t):t*h.value)
        if(k<4)runner(id,Math.floor(k),k%1)
      })
    }
    const ballAt=s=>{
      const u=sat(s/.82),v=sat((s-.82)/.18)
      const lift=(h.low?51:homer?137:108)*sin(u*PI)
      const x=lerp(640,tx,u), y=lerp(622,ty,u)-lift-(homer?84*u:0)
      if(h.out)return [x,y-56*u]
      return [x+v*17,y-26*sin(v*PI)]
    }
    if(!smallMotion.matches){
      for(let i=0;i<10;i++){
        c.globalAlpha=.76-.063*i
        path([ballAt(t-i*.012),ballAt(t-(i+1)*.012)],null,homer?gold:aqua,14-i)
      }
      c.globalAlpha=1
    }
    baseball(...ballAt(t),13,m.tick*12,homer)
    if(m.phase==='field'){
      plate(944,92,287,70,dark,homer?gold:aqua)
      text(homer?'HOME RUN':h.boost?'STAR HIT':h.perfect?'PERFECT':'IN PLAY',1088,114,27,homer?gold:aqua,true)
      text(Math.round(h.distance*sat(t/.82))+' m',1088,144,21,white,true)
      if(h.chance&&!m.cpu(m.defense)){
        plate(448,224,384,88,dark,aqua)
        text(h.attempt==null?'綠區按下守備鍵':h.out?'接到了！':'錯過時機',640,248,23)
        gauge(640,275,h.attempt??t,.68,.112)
      }
    }
  }
  function announce(m){
    const opening=m.phase==='switch'
    if(!opening&&m.phase!=='result')return
    const r=m.result
    const color=opening?colors[m.offense]:r.runs?gold:r.en==='STRIKE'||r.en==='OUT'||r.en==='STRIKEOUT'?'#ff8066':aqua
    if(opening)box(0,0,1280,720,'#0016336e')
    const title=opening?m.inning+' 局'+(m.offense?'下':'上'):r.title+(r.runs?'  +'+r.runs:'')
    const sub=opening?teams[m.offense]+'  進攻  /  '+teams[m.defense]+'  守備':r.hint||r.en
    const y=opening?340:255
    if(!opening&&r.runs&&!smallMotion.matches)for(let i=0;i<60;i++){
      const s=m.age*.9
      box(640+sin(i*76)*s*994,y-s*430*(1+sin(i*5))+s*s*600,8,13,[aqua,gold,white,'#ff5353'][i%4])
    }
    c.save();c.translate(640,y);c.transform(1,0,-.1,1,0,0)
    plate(-242,-61,484,129,'#02162df0',color)
    box(-232,60,422,7,color)
    text(title,0,-13,51,color)
    text(sub,0,36,23,white,!opening&&!r.hint)
    c.restore()
  }
  function tips(m){
    const phone=touch.matches&&m.humans===1
    const field=m.phase==='field'
    const bat=m.offense===0
    const hint=m.phase==='switch'?'三人輪打　／　三出局換邊':
      field?(m.hit.chance&&!m.cpu(m.defense)?'守備機會　　J  接球':'追蹤落點　／　自動跑壘'):
      m.humans===2?'1P   WASD  瞄準    F  動作    G  切換             2P   方向鍵  瞄準    J  動作    K  切換':
      bat?'方向鍵  瞄準       J  揮棒       K  切換打法       Esc  暫停':'方向鍵  選落點       J  投球 / 守備       K  換球種       Esc  暫停'
    box(0,664,1280,56,'#02162df5')
    if(phone)text(field?'追蹤落點　自動跑壘':bat?'瞄準白點　綠區揮棒':'瞄準投球　綠區守備',640,691,23,white)
    else text(hint,640,692,20)
  }
  function render(m){
    if(!behind){behind=cache(homeView);overhead=cache(wideView)}
    if(m.phase==='field'||m.phase==='result'&&m.hit)birdView(m)
    else viewPitch(m)
    count(m);announce(m);tips(m)
  }
  return {render,ready,zone}
})()
