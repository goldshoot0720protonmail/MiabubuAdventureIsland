(() => {
  'use strict'
  const $=id=>document.getElementById(id)
  const modal=$('modal'), game=$('game'), roster=Slam.roster
  const pressed=new Set(), tapped=new Set()
  const [one,timer,two]=$('mobileScore').children
  const pointer=new Map(), stick={x:0,y:0,id:null}
  let humans=1, picks=[], match, dialog, previous=0, accumulator=0, frame=0
  let audio, sound=true, lastBeat=-1, lastBounce=0
  const touchButtons=[...document.querySelectorAll('[data-action]')]

  function unlock(){
    if(!sound || !window.AudioContext) return
    if(!audio){
      try {audio=new AudioContext()}
      catch {sound=false;$('audio').setAttribute('aria-pressed','false');return}
    }
    if(audio.state==='suspended')audio.resume().catch(()=>{})
  }
  function tone(hz,to,duration,amp=.055,type='sine',delay=0){
    if(!sound || !audio || audio.state!=='running')return
    const o=audio.createOscillator(), ampNode=audio.createGain(), at=audio.currentTime+delay
    o.type=type
    o.frequency.setValueAtTime(hz,at)
    o.frequency.exponentialRampToValueAtTime(to,at+duration)
    ampNode.gain.setValueAtTime(.0001,at)
    ampNode.gain.exponentialRampToValueAtTime(amp,at+.006)
    ampNode.gain.exponentialRampToValueAtTime(.0001,at+duration)
    o.connect(ampNode).connect(audio.destination)
    o.start(at);o.stop(at+duration+.01)
  }
  function soundFX(type){
    if(type==='pick'){tone(340,690,.13,.055,'triangle');tone(760,930,.12,.035,'triangle',.06)}
    if(type==='go'||type==='score'||type==='end'){
      const notes=type==='end'?[523,392,330,262]:type==='go'?[440,880]:[392,523,659,784,1047]
      notes.forEach((n,i)=>tone(n,n*1.02,.25,.064,'triangle',i*.065))
    }
    if(type==='super'||type==='hot') [392,587,784,1174,1568].forEach((n,i)=>tone(n,n*1.03,.22,.05,'square',i*.07))
    if(type==='launch'||type==='jump')tone(145,815,.35,.045,'triangle')
    if(type==='pass'||type==='swipe')tone(600,120,.13,.04,'triangle')
    if(type==='perfect')tone(1175,1568,.3)
    if(type==='early'||type==='late')tone(425,185,.13,.037,'triangle')
    if(type==='rebound')tone(218,111,.105,.05,'triangle')
    if(type==='steal'||type==='block'||type==='miss'){tone(380,90,.21,.08,'triangle');tone(300,100,.17,.025,'square')}
    if(type==='violation'||type==='overtime')tone(210,138,.5,.04,'sawtooth')
  }
  function rhythm(){
    if(!sound || match.phase!=='live')return
    const beat=Math.floor(match.clock*8)
    if(beat!==lastBeat){
      const n=beat%16
      const root=[55,65.41,49,73.42][Math.floor(beat/32)%4]
      if([0,6,8,11].includes(n))tone(149,39,.14,.07)
      if(n===4||n===12)tone(201,128,.07,.019,'square')
      if(n===0||n===3||n===10||n===14){
        const freq=root*(n===3?2:n===14?1.5:1)
        tone(freq,freq,.22,.043,'triangle')
      }
      lastBeat=beat
    }
    const bounce=Math.floor(match.dribble/Math.PI+.5)
    if(match.owner>=0 && bounce>lastBounce && !match.players[match.owner].charge)tone(160,52,.105,.082)
    lastBounce=bounce
  }

  const modes={solo:'快速對戰',cup:'世界巡迴',versus:'雙人對戰',watch:'觀賞比賽'}
  const teams=Slam.teams
  const saves=Tour.open()
  let mode='solo', sides=[0,1], side=0, selected=-1, venue=0, tour=null, request=0
  const showProgress=()=>{
    const save=saves.current
    $('saved').hidden=!save
    if(save)$('saved').textContent=teams[save.team].code+' · '+(save.round+1)+' / '+Tour.rounds
  }
  showProgress()
  const label=i=>i<humans?(i+1)+'P':'CPU'
  function page(name) {
    game.dataset.page=name
    for(const id of ['title','draft','match'])$(id).hidden=id!==name
    game.dataset.touch=humans===1?'on':'off'
    document.activeElement?.blur()
  }
  function closeModal(){
    dialog=null
    modal.close()
    resetKeys()
  }
  function home(){
    request++
    cancelAnimationFrame(frame)
    match=null
    tour=null
    showProgress()
    closeModal()
    page('title')
  }
  function draft(type) {
    mode=type
    humans=type==='watch'?0:type==='versus'?2:1
    side=0
    selected=-1
    picks=[0,1,2,5,3,4]
    tour=null
    page('draft')
    refresh()
  }
  function choose(id) {
    const opposite=1-side
    if(sides[opposite]===id) sides.reverse()
    else sides[side]=id
    if(mode!=='cup') side=opposite
    refresh()
  }
  function swap(i) {
    if(selected<0)selected=i
    else {
      const temp=picks[i]
      picks[i]=picks[selected]
      picks[selected]=temp
      selected=-1
    }
    refresh()
  }
  const tag=(parent,cls,fn)=>{
    const b=document.createElement('button')
    b.className=cls
    b.onclick=fn
    $(parent).append(b)
    return b
  }
  const sidesUI=[0,1].map(i=>tag('teams','team',()=>{side=i;refresh()}))
  const flags=teams.map(t=>{
    const b=tag('flags','flag',()=>choose(t.id))
    b.title=t.name+' · '+t.style
    b.setAttribute('aria-label',b.title)
    b.innerHTML='<b>'+t.flag+'</b>'+t.code
    return b
  })
  const cards=roster.map((_,i)=>{
    const b=tag('lineup','member',()=>swap(i))
    b.innerHTML='<div><img alt=""></div><strong></strong><small></small>'
    return b
  })
  let previewVenue=-1
  function refresh(){
    $('mode').textContent=modes[mode]
    for(let i=0;i<2;i++) {
      const t=teams[sides[i]], el=sidesUI[i]
      el.classList.toggle('active',side===i)
      el.disabled=mode==='cup'&&i===1
      el.innerHTML='<i>'+label(i)+'</i><b>'+t.flag+'</b><strong>'+t.name+'</strong><small>'+(el.disabled?'首戰對手':t.style)+'</small>'
    }
    for(const [i,b] of flags.entries()) {
      b.className='flag'+(sides.includes(i)?' chosen'+sides.indexOf(i):'')
      b.setAttribute('aria-pressed',sides[side]===i)
    }
    $('hint').textContent=selected<0?'選擇'+(side?'右':'左')+'隊國旗　／　點選兩位球員可交換位置':'請選擇與「'+roster[picks[selected]].name+'」交換的球員'
    for(const [i,b] of cards.entries()){
      const p=roster[picks[i]]
      if(b.dataset.id!==String(p.id)){
        b.dataset.id=p.id
        b.querySelector('img').src=Arcade.asset('player-'+p.id+'-0')
        b.querySelector('strong').textContent=p.name
        b.querySelector('small').textContent=p.role
      }
      b.setAttribute('aria-pressed',i===selected)
      const team=teams[sides[Math.floor(i/3)]]
      b.title=p.name+'　速度 '+(p.speed+team.speed)+'　投籃 '+(p.shot+team.shot)+'　力量 '+(p.power+team.power)
    }
    if(previewVenue!==venue) {
      previewVenue=venue
      $('venue').style.setProperty('--court','url("'+Arcade.asset(venue?'sky':'beach')+'")')
      $('venue').innerHTML='<small>COURT</small> ◀　'+Slam.venues[venue]+'　▶'
    }
  }
  $('venue').onclick=()=>{venue=1-venue;refresh()}
  function chooseTour(){
    const save=saves.current
    if(!save)return draft('cup')
    dialog='tour'
    $('help').hidden=$('stats').hidden=true
    $('checkpoint').hidden=$('retry').hidden=$('home').hidden=false
    $('heading').textContent='世界巡迴　'+(save.round+1)+' / '+Tour.rounds
    const rival=teams[save.opponents[save.round]]
    $('fixture').textContent=teams[save.team].name+'　VS　'+rival.name
    $('squad').textContent=save.players.slice(0,3).map(id=>roster[id].name).join('　·　')
    $('bracket').replaceChildren(...save.opponents.map((id,i)=>{
      const item=document.createElement('span')
      item.className=i<save.round?'done':i===save.round?'next':''
      item.textContent=i<save.round?'✓':teams[id].flag
      item.title=teams[id].name
      return item
    }))
    $('status').textContent=saves.persistent?'':'瀏覽器無法儲存，關閉頁面後進度會消失。'
    $('go').textContent='接續挑戰'
    $('retry').textContent='新巡迴'
    $('go').onclick=()=>{
      mode='cup'
      humans=1
      sides=[save.team,save.opponents[0]]
      venue=save.venue
      picks=[...save.players]
      play(save)
    }
    modal.showModal()
    $('go').focus()
  }
  async function play(next=tour){
    const id=++request
    try {
      await Arcade.ready
    } catch {
      if(id===request)$(dialog?'status':'hint').textContent='素材載入失敗，請保留完整的 assets 資料夾。'
      return
    }
    if(id!==request)return
    cancelAnimationFrame(frame)
    closeModal()
    tour=next
    const rival=tour?tour.opponents[tour.round]:sides[1]
    const arena=(venue+(tour?.round??0))%Slam.venues.length
    match=new Slam.Match(picks,humans,Math.random,[sides[0],rival],arena)
    if(tour){
      saves.write(tour)
      match.round=tour.round+1
    }
    page('match')
    Arcade.reset()
    lastBeat=-1
    lastBounce=0
    Arcade.render(match,0)
    animate()
  }
  $('play').onclick=()=>play(mode==='cup'?Tour.create(sides,picks,venue):null)
  function stats(){
    const [a,b]=match.nations
    const players=match.players.map(p=>{
      const v=p.stats
      return '<tr class="p'+p.team+'"><td>'+p.name+'</td>'+[v.points,v.threes,v.dunks,v.assists,v.boards,v.steals,v.blocks].map(n=>'<td>'+n+'</td>').join('')+'</tr>'
    })
    $('stats').innerHTML='<strong>'+a.code+'　'+match.score[0]+' — '+match.score[1]+'　'+b.code+'</strong>'+
      '<small>'+modes[mode]+(tour?'　'+(tour.round+1)+' / '+Tour.rounds:'')+'　·　'+Slam.venues[match.venue]+'</small>'+
      '<table><thead><tr><th>球員</th><th>得分</th><th>三分</th><th>灌籃</th><th>助攻</th><th>籃板</th><th>抄截</th><th>封阻</th></tr></thead><tbody>'+players.join('')+'</tbody></table>'
  }
  function show(kind) {
    cancelAnimationFrame(frame)
    resetKeys()
    dialog=kind
    const guide=kind==='guide',over=kind==='over',won=over&&match.score[0]>match.score[1]
    const wonRound=mode==='cup'&&won
    const next=wonRound?Tour.advance(tour):null
    if(wonRound)saves.write(next)
    $('retry').textContent='重賽'
    $('checkpoint').hidden=true
    $('status').textContent=tour&&!saves.persistent?'無法寫入本機儲存，關閉頁面後不會更新進度。':
      tour&&saves.current?'接續進度　'+(saves.current.round+1)+' / '+Tour.rounds+'　對戰 '+teams[saves.current.opponents[saves.current.round]].name:''
    $('heading').textContent=guide?'操作說明':!over?'暫停比賽':wonRound&&!next?'世界巡迴冠軍！':match.nations[won?0:1].name+'隊獲勝！'
    $('help').hidden=!guide
    $('stats').hidden=guide
    if(!guide)stats()
    $('go').textContent=guide?'知道了':!over?'繼續比賽':next?'挑戰 '+teams[next.opponents[next.round]].name:mode==='cup'&&!won?'再次挑戰':'重新組隊'
    $('go').onclick=()=>{
      if(guide){closeModal();document.activeElement?.blur()}
      else if(!over)resume()
      else if(next)play(next)
      else if(mode==='cup'&&!won)play()
      else {home();draft(mode)}
    }
    $('retry').hidden=guide||(mode==='cup'&&over)
    $('home').hidden=guide
    modal.showModal()
    $('go').focus()
  }
  function resume(){
    if(dialog!=='pause')return
    closeModal()
    unlock()
    animate()
  }
  modal.oncancel=e=>{
    e.preventDefault()
    request++
    if(dialog==='guide')closeModal()
    else if(dialog==='pause')resume()
    else home()
  }

  function pause(){
    if(match && !dialog && match.phase!=='over')show('pause')
  }
  function resetKeys(){
    pressed.clear();tapped.clear();pointer.clear()
    for(const b of touchButtons)b.classList.remove('active')
    stick.x=stick.y=0;stick.id=null
    $('stick').firstElementChild.style.transform=''
  }
  function read(t){
    const isRight=t===1||humans===1
    const has=(a,b,edge=false)=>{
      const check=k=>pressed.has(k)||(edge&&tapped.has(k))
      return (!t&&check(a))||(isRight&&check(b))
    }
    const touch=a=>!t && humans===1 && ([...pointer.values()].includes(a) || tapped.has(a))
    return {
      x:Number(has('KeyD','ArrowRight'))-Number(has('KeyA','ArrowLeft'))+(!t?stick.x:0),
      y:Number(has('KeyS','ArrowDown'))-Number(has('KeyW','ArrowUp'))+(!t?stick.y:0),
      shoot:has('KeyF','KeyJ',true)||(!t&&humans===1&&(pressed.has('Space')||tapped.has('Space')))||touch('shoot'),
      pass:has('KeyG','KeyK',true)||touch('pass'),
      boost:has('KeyH','KeyL')||(!t&&humans===1&&pressed.has('ShiftLeft'))||touch('boost')
    }
  }
  function animate(){
    previous=performance.now();accumulator=0
    frame=requestAnimationFrame(loop)
  }
  function loop(now){
    if(dialog||!match)return
    const dt=Slam.clamp((now-previous)/1000,0,.1)
    previous=now;accumulator+=dt
    while(accumulator>=1/60){
      match.step(1/60,[read(0),read(1)])
      tapped.clear()
      accumulator-=1/60
    }
    for(const event of match.events) {
      Arcade.effect(event,match)
      soundFX(event.type)
    }
    match.events.length=0
    rhythm()
    Arcade.render(match,dt)
    if(match.phase==='over'){show('over');return}
    const attack=match.offense===0
    if(innerWidth<innerHeight){
      const t=Math.ceil(match.time)
      const setLabel=(el,value)=>{if(el.textContent!==value)el.textContent=value}
      setLabel(one,label(0)+'   '+match.score[0])
      setLabel(two,match.score[1]+'   '+label(1))
      setLabel(timer,Math.floor(t/60)+':'+String(t%60).padStart(2,'0'))
      setLabel($('mobileTip'),!humans?'電腦示範賽':humans===2?'雙人對戰請共用鍵盤':attack?'按住投籃，指標進入綠色區間時放開':'靠近對手按防守鍵抄截或封阻')
    }
    const owner=match.players[match.owner]
    const shot=owner&&match.superReady(owner)?'超灌':owner&&match.isDunk(owner)?'灌籃':'投籃'
    const labels=['加速',attack?'傳球':'換防',attack?shot:'防守']
    touchButtons.forEach((b,i)=>{if(b.textContent!==labels[i])b.textContent=labels[i]})
    frame=requestAnimationFrame(loop)
  }
  function moveStick(e){
    if(e.pointerId!==stick.id)return
    const box=$('stick').getBoundingClientRect()
    const x=(e.clientX-box.left-box.width/2),y=(e.clientY-box.top-box.height/2)
    const a=box.width*.3,k=Math.max(a,Math.hypot(x,y))
    stick.x=x/k;stick.y=y/k
    $('stick').firstElementChild.style.transform='translate('+stick.x*a+'px,'+stick.y*a+'px)'
  }
  $('stick').onpointerdown=e=>{
    if(stick.id!=null)return
    stick.id=e.pointerId
    $('stick').setPointerCapture(e.pointerId)
    moveStick(e)
  }
  $('stick').onpointermove=moveStick
  $('stick').onlostpointercapture=e=>{
    if(stick.id===e.pointerId){stick.x=stick.y=0;stick.id=null;$('stick').firstElementChild.style.transform=''}
  }
  for(const button of touchButtons){
    button.onpointerdown=e=>{
      button.setPointerCapture(e.pointerId)
      pointer.set(e.pointerId,button.dataset.action)
      tapped.add(button.dataset.action)
      button.classList.add('active')
    }
    button.onlostpointercapture=e=>{
      pointer.delete(e.pointerId)
      if(![...pointer.values()].includes(button.dataset.action))button.classList.remove('active')
    }
    button.oncontextmenu=e=>e.preventDefault()
  }
  const playKeys=['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','KeyW','KeyA','KeyS','KeyD','KeyJ','KeyK','KeyL','KeyF','KeyG','KeyH','Space','ShiftLeft']

  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return
    unlock()
    const k=e.code
    if(dialog) {
      if(k==='KeyP'&&dialog==='pause'&&!e.repeat)resume()
      return
    }
    if(match){
      if(k==='Escape'||k==='KeyP'){if(!e.repeat)pause();e.preventDefault();return}
      if(playKeys.includes(k)){
        e.preventDefault()
        if(!e.repeat)tapped.add(k)
        pressed.add(k)
      }
      return
    }
    if(e.repeat&&k==='Enter'){e.preventDefault();return}
    const select=game.dataset.page==='draft'
    if(k==='Escape'&&select) {
      if(selected>=0){selected=-1;refresh()}
      else home()
      return
    }
    if(select&&k==='Space'){e.preventDefault();$('play').click();return}
    const buttons=select?[...sidesUI,...flags,...cards,$('venue'),$('play')].filter(b=>!b.disabled):Object.keys(modes).map($)
    const i=buttons.indexOf(document.activeElement)
    if(k.startsWith('Arrow')){
      e.preventDefault()
      const delta=['ArrowUp','ArrowLeft'].includes(k)?-1:1
      buttons[i<0?0:(i+delta+buttons.length)%buttons.length].focus()
    }
    if(k==='Enter'&&document.activeElement===document.body){
      e.preventDefault()
      $(select?'play':'solo').click()
    }
  })
  document.addEventListener('keyup',e=>pressed.delete(e.code))
  window.addEventListener('blur',()=>{resetKeys();pause()})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
  document.addEventListener('pointerdown',unlock)
  document.addEventListener('click',e=>{if(e.target.closest('button:not([data-action])'))soundFX('pick')})
  for(const id of Object.keys(modes))$(id).onclick=()=>draft(id)
  $('backHome').onclick=$('home').onclick=home
  $('retry').onclick=()=>{
    if(dialog==='tour'){closeModal();draft('cup')}
    else play()
  }
  $('pause').onclick=pause
  $('cup').onclick=chooseTour
  for(const id of Object.keys(modes))$(id).disabled=false
  $('guide').onclick=()=>show('guide')
  $('audio').onclick=()=>{
    sound=!sound
    $('audio').setAttribute('aria-pressed',String(sound))
    if(sound)unlock()
  }
  if(!document.fullscreenEnabled)$('full').hidden=true
  $('full').onclick=async()=>{
    try {
      if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch { $('full').hidden=true }
  }
})()
