(()=>{
  'use strict'
  const $=id=>document.getElementById(id)
  const app=$('app'), popup=$('popup'), canvas=$('diamond')
  const down=new Set()
  const controls=[
    ['KeyA','KeyD','KeyW','KeyS','KeyF','KeyG'],
    ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyJ','KeyK']
  ]
  let humans=1, innings=1, order=[], roster=[], game=null, current=null
  let frame=0,then=0,acc=0,lastText='',lastBeat=-1
  let sound=true,audio
  function unlock(){
    if(!sound||!window.AudioContext)return
    audio??=new AudioContext()
    if(audio.state==='suspended')audio.resume().catch(()=>{})
  }
  function note(f,to,d,v=.075,type='sine',offset=0){
    if(!sound||!audio||audio.state!=='running')return
    const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+offset
    o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d)
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.006)
    g.gain.exponentialRampToValueAtTime(.0001,t+d)
    o.connect(g).connect(audio.destination);o.start(t);o.stop(t+d+.01)
  }
  function fx(type){
    switch(type){
      case 'click':note(510,955,.13,.07,'triangle');break
      case 'switch':case 'end':case 'run':
        ;(type==='switch'?[440,554,660]:[523,659,784,1047,1319]).forEach((n,i)=>note(n,n,.29,.085,'triangle',i*.09))
        break
      case 'wind':note(210,380,.25,.04);break
      case 'pitch':note(620,80,.34,.045,'triangle');break
      case 'swing':note(310,63,.105,.045,'triangle');break
      case 'contact':case 'smash':case 'catch':
        note(860,76,.15,.2,'sawtooth');note(1040,288,.09,.13,'triangle')
        if(type==='smash')note(180,960,.54,.12,'triangle')
        break
      case 'strike':case 'out':case 'miss':note(300,84,.29,.07,'triangle');break
      case 'call':note(586,586,.22,.06,'triangle')
    }
  }
  const set=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s}
  function showView(view){
    app.dataset.view=view
    for(const id of ['title','lineup','match'])$(id).hidden=id!==view
    $('breakBtn').hidden=view!=='match'
  }
  function dismiss(){current=null;popup.close()}
  function home(){
    cancelAnimationFrame(frame);dismiss();game=null;down.clear()
    showView('title')
    $(humans===2?'duel':'solo').focus({preventScroll:true})
  }
  function draft(n){
    dismiss();game=null;humans=n;order=[]
    showView('lineup');app.dataset.humans=n
    app.dataset.touch=n===1&&matchMedia("(any-pointer:coarse)").matches
    set('matchType',n===1?'1P  VS  CPU   /   TAIPEI':'1P  VS  2P   /   TAIPEI')
    update()
    cards[0].focus({preventScroll:true})
  }
  const cards=Miao.players.map(p=>{
    const b=document.createElement('button')
    b.className='card'
    b.innerHTML='<div class="portrait"></div><strong>'+p.name+'</strong><span>'+p.role+'　打'+p.power+' 投'+p.pitch+'</span><em hidden></em>'
    b.querySelector('.portrait').style.backgroundPosition=(p.id%3*50)+'% '+(Math.floor(p.id/3)*100)+'%'
    b.onclick=()=>{
      if(order.includes(p.id))order.splice(order.indexOf(p.id),1)
      else if(order.length<3)order.push(p.id)
      else if(humans===2){
        const i=roster.indexOf(p.id)
        roster.splice(i,1);roster.push(p.id)
        update(false);return
      }
      update()
      if(order.length===3)$('start').focus({preventScroll:true})
    }
    $('roster').append(b)
    return b
  })
  function update(reorder=true){
    const complete=order.length===3
    if(reorder)roster=[...order,...Miao.players.map(p=>p.id).filter(i=>!order.includes(i))]
    set('orderHint',complete?(humans===2?'2P 點選球員可移到最後一棒，雙人需共用鍵盤':'點選已選球員可移除，首棒兼任首局投手'):'請為烈焰隊選擇第 '+(order.length+1)+' 棒，剩下三位加入極光隊')
    cards.forEach((b,id)=>{
      const i=order.indexOf(id),tag=b.querySelector('em')
      b.setAttribute('aria-pressed',i>=0)
      b.disabled=complete&&i<0&&humans===1
      tag.hidden=i<0&&!complete
      tag.textContent=i>=0?(i+1)+' 棒':(humans===1?'CPU':'2P')+' · '+(roster.indexOf(id)-2)
      tag.style.background=i>=0?'var(--gold)':'var(--cyan)'
    })
    const name=id=>Miao.players[id]?.name||'？'
    set('visitors','1P　'+[0,1,2].map(i=>name(order[i])).join('　'))
    set('hosts',(humans===1?'CPU':'2P')+'　'+(complete?roster.slice(3).map(name).join('　'):'？　？　？'))
    $('start').disabled=!complete
    $('short').setAttribute('aria-pressed',innings===1)
    $('long').setAttribute('aria-pressed',innings===3)
  }
  function start(){
    if(order.length!==3)return
    dismiss();cancelAnimationFrame(frame);down.clear()
    game=new Miao.Game(roster,innings,humans)
    lastBeat=-1;lastText=''
    showView('match')
    canvas.focus({preventScroll:true})
    Park.render(game);refresh();animate()
  }
  function results(){
    const m=game,n=Math.max(m.innings,m.inning)
    const nums=Array.from({length:n},(_,i)=>i)
    const headers=nums.map(i=>'<th>'+(i+1)+'</th>').join('')
    return '<strong>'+m.scores.join('　–　')+'</strong><table><tr><th>球隊</th>'+headers+'<th>得分</th><th>安打</th><th>全壘打</th></tr>'+
      Miao.teams.map((team,k)=>'<tr><td>'+team+'</td>'+nums.map(i=>'<td>'+(m.line[k][i]??'–')+'</td>').join('')+'<td>'+m.scores[k]+'</td><td>'+m.hits[k]+'</td><td>'+m.homers[k]+'</td></tr>').join('')+'</table>'
  }
  function modal(kind){
    cancelAnimationFrame(frame);down.clear();current=kind
    const guide=kind==='guide',over=kind==='over'
    const win=over?Math.sign(game.scores[0]-game.scores[1]):0
    set('eyebrow',guide?'HOW TO PLAY':over?'FINAL SCORE':'TIME OUT')
    set('heading',guide?'操作說明':over?win===0?'平手收場':Miao.teams[win>0?0:1]+'勝利':'比賽暫停')
    $('guide').hidden=!guide;$('summary').hidden=guide
    $('summary').innerHTML=guide?'':results()
    set('go',guide?'返回':over?'再來一場':'繼續比賽')
    set('more',over?'重新選角':'操作說明')
    $('more').hidden=$('exit').hidden=guide
    if(!popup.open)popup.showModal()
    popup.scrollTop=0;$('go').focus({preventScroll:true})
  }
  function resume(){
    if(current==='over')start()
    else if(current==='guide'&&game)modal('pause')
    else{
      dismiss()
      if(game){canvas.focus({preventScroll:true});animate()}
    }
  }
  function pause(){if(game&&!current)modal('pause')}
  const pad=Array.from({length:9},(_,i)=>{
    const b=document.createElement('button')
    const row=Math.floor(i/3),col=i%3
    b.setAttribute('aria-label','瞄準'+['上','中','下'][row]+['左','中','右'][col])
    b.onclick=()=>game?.steer(0,(col-1)*.74,(row-1)*.74,true)
    $('pad').append(b)
    return b
  })
  function refresh(){
    const m=game,bat=m.offense===0,f=m.phase==='field',ok=f&&m.hit.chance&&m.hit.attempt==null&&!bat
    const primary=ok?'守備':bat?'揮棒':'投球'
    const active=ok||bat&&m.phase==='flight'&&!m.swing||!bat&&m.phase==='ready'
    $('fire').disabled=!active
    $('toggle').disabled=bat?!['ready','wind','flight'].includes(m.phase)||!!m.swing:m.phase!=='ready'
    set('fire',primary)
    set('toggle',bat?(m.strong?'強打':'巧打'):Miao.types[m.pick]?.name||'球種')
    const status=m.inning+' 局'+(bat?'上':'下')+'　'+m.scores.join(' – ')+'　'+(bat?'打擊':'守備')
    if(innerWidth<innerHeight){
      set('mobileScore','烈焰　'+m.scores[0]+'  –  '+m.scores[1]+'　極光')
      set('count',m.inning+' 局'+(bat?'上':'下')+'　'+m.balls+' 壞　'+m.strikes+' 好　'+m.outs+' 出局')
      const pos=bat?m.aim:m.target
      const index=4+Math.round(pos.x*.86)+Math.round(pos.y*.86)*3
      for(let i=0;i<9;i++){
        const b=pad[i]
        b.classList.toggle('selected',i===index)
        b.classList.toggle('spot',!!(bat&&m.phase==='flight'&&m.age>.22*m.pitch.time&&Miao.inside(m.pitch)&&i===4+Math.round(m.pitch.x*1.45)+Math.round(m.pitch.y*1.45)*3))
        b.disabled=bat?!['ready','wind','flight'].includes(m.phase):m.phase!=='ready'
      }
    }
    set('touchInfo',m.phase==='result'?m.result.title:bat?'對準白點再揮棒':'選落點後投球')
    const msg=status+(m.phase==='result'?'　'+m.result.title:'')
    if(msg!==lastText){set('comment',msg);lastText=msg}
    for(const e of m.events)fx(e)
    m.events.length=0
    const beat=Math.floor(m.tick*4)
    if(beat!==lastBeat){
      lastBeat=beat
      if(beat%4===0)note(120,43,.17,.032)
      if(beat%4===2)note(176,71,.08,.016,'triangle')
      if(beat%2===0){
        const bass=[65,98,110,98,55,82,98,82][Math.floor(beat/2)%8]
        note(bass,bass,.21,.028,'triangle')
      }
    }
  }
  function animate(){then=performance.now();acc=0;frame=requestAnimationFrame(loop)}
  function loop(now){
    if(!game||current)return
    acc+=Math.min(.1,(now-then)/1000);then=now
    while(acc>=1/60){
      controls.forEach(([l,r,u,d],i)=>{
        const x=+down.has(r)-+down.has(l),y=+down.has(d)-+down.has(u)
        if(x||y)game.steer(humans===1?0:i,x*.068,y*.068)
      })
      game.step(1/60);acc-=1/60
    }
    refresh();Park.render(game)
    if(game.phase==='over'){modal('over');return}
    frame=requestAnimationFrame(loop)
  }
  function point(e){
    if(!game||current||humans===2)return
    const b=canvas.getBoundingClientRect(),z=Park.zone
    const x=((e.clientX-b.left)*1280/b.width-z.x)/z.w,y=((e.clientY-b.top)*720/b.height-z.y)/z.h
    if(Math.abs(x)<2.4&&Math.abs(y)<2.2)game.steer(0,x,y,true)
  }
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);point(e)}
  canvas.onpointermove=e=>{if(e.buttons)point(e)}
  for(const [id,action] of [['fire','action'],['toggle','option']]){
    $(id).onpointerdown=e=>{e.preventDefault();game?.[action](0)}
    $(id).onclick=e=>{if(!e.detail)game?.[action](0)}
  }
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return
    unlock()
    if(current)return
    const k=e.code
    if(game){
      if(k==='Escape'||k==='KeyP'){e.preventDefault();if(!e.repeat)pause();return}
      if(k==='Space'&&document.activeElement===canvas){e.preventDefault();if(!e.repeat&&humans===1)game.action(0);return}
      for(let i=0;i<2;i++){
        const j=controls[i].indexOf(k)
        if(j<0)continue
        e.preventDefault()
        if(e.repeat)return
        const t=humans===1?0:i
        if(j===4)game.action(t)
        else if(j===5)game.option(t)
        else down.add(k)
      }
      return
    }
    const selecting=app.dataset.view==='lineup'
    if(k==='Escape'&&selecting){home();return}
    const list=selecting?[...cards,$('short'),$('long'),$('start')].filter(b=>!b.disabled):[$('solo'),$('duel'),$('how')]
    const i=list.indexOf(document.activeElement)
    if(k.startsWith('Arrow')){
      e.preventDefault()
      const d=k==='ArrowLeft'||k==='ArrowUp'?-1:1
      list[i===-1?0:(i+d+list.length)%list.length].focus()
    }
    if(k==='Enter'&&document.activeElement===document.body&&!e.repeat){e.preventDefault();list[0].click()}
  })
  document.addEventListener('keyup',e=>down.delete(e.code))
  document.addEventListener('pointerdown',unlock)
  document.addEventListener('click',e=>{if(e.target.closest('button:not(#fire):not(#toggle)'))fx('click')})
  window.addEventListener('blur',pause)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
  $('solo').onclick=()=>draft(1)
  $('duel').onclick=()=>draft(2)
  $('solo').disabled=$('duel').disabled=false
  $('short').onclick=()=>{innings=1;update(false)}
  $('long').onclick=()=>{innings=3;update(false)}
  $('how').onclick=()=>modal('guide')
  $('backBtn').onclick=home
  $('breakBtn').onclick=pause
  $('start').disabled=true
  $('start').onclick=async()=>{
    $('start').disabled=true
    try{await Park.ready}
    catch(e){set('orderHint','圖片載入失敗，請使用完整資料夾或單檔版。');console.error(e);return}
    if(app.dataset.view==='lineup'&&order.length===3)start()
  }
  $('go').onclick=resume
  $('more').onclick=()=>current==='over'?draft(humans):modal('guide')
  $('exit').onclick=home
  popup.oncancel=e=>{e.preventDefault();if(current==='over')home();else resume()}
  $('volume').onclick=()=>{
    sound=!sound
    if(sound)unlock()
    else audio?.suspend().catch(()=>{})
    $('volume').querySelector('use').setAttribute('href',sound?'#sound':'#silent')
    $('volume').setAttribute('aria-label',sound?'關閉聲音':'開啟聲音')
  }
  $('screen').hidden=!document.fullscreenEnabled
  $('screen').onclick=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await app.requestFullscreen()}
    catch{$('screen').hidden=true}
  }
})()
