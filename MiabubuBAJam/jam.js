(() => {
  'use strict'
  const $=id=>document.getElementById(id)
  const modal=$('modal'), game=$('game'), roster=Jam.roster
  const pressed=new Set(), tapped=new Set()
  const [one,timer,two]=$('mobileScore').children
  const pointer=new Map(), stick={x:0,y:0,id:null}
  let humans=1, picks=[], cpu=[], match, dialog, previous=0, accumulator=0, frame=0
  let audio, sound=true, lastBeat=-1, lastBounce=0
  const touchButtons=[...document.querySelectorAll('[data-action]')]

  function unlock(){
    if(!sound || !window.AudioContext) return
    if(!audio)audio=new AudioContext()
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
    if(type==='launch'||type==='jump')tone(145,815,.35,.045,'triangle')
    if(type==='pass'||type==='swipe')tone(600,120,.13,.04,'triangle')
    if(type==='perfect')tone(1175,1568,.3)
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
  function page(name){
    for(const id of ['home','draft','match'])$(id).hidden=id!==name
    game.dataset.page=name
    $('pause').hidden=name!=='match'
  }
  function home(){
    cancelAnimationFrame(frame)
    closeModal()
    match=null
    resetKeys()
    page('home')
  }
  function draft(n){
    humans=n;game.dataset.humans=n
    picks=[];cpu=[]
    $('mode').textContent=n===1?'SOLO  /  1P VS CPU':'VERSUS  /  1P VS 2P'
    page('draft')
    syncDraft()
  }
  function choose(id){
    if(picks.includes(id)||picks.length>=2*humans)return
    picks.push(id)
    if(picks.length===2 && humans===1){
      const candidates=roster.map(p=>p.id).filter(k=>!picks.includes(k))
      for(let i=0;i<2;i++)cpu.push(candidates.splice(Math.floor(Math.random()*candidates.length),1)[0])
    }
    syncDraft()
    if(!$('play').disabled)$('play').focus({preventScroll:true})
  }
  const cards=roster.map(p=>{
    const card=document.createElement('button')
    card.className='card'
    card.style.setProperty('--accent',p.color)
    card.innerHTML='<img alt=""><b>'+p.name+'</b><span>'+p.role+'</span><em hidden></em>'
    card.querySelector('img').src=Arcade.asset('player-'+p.id+'-0')
    card.title=p.name+' ∙ 速度 '+p.speed+'　投籃 '+p.shot+'　力量 '+p.power
    card.onclick=()=>choose(p.id)
    $('cards').append(card)
    return card
  })
  function syncDraft(){
    const ids=picks.concat(cpu)
    const complete=ids.length===4
    const rival=humans===1?'CPU':'2P'
    $('undo').disabled=!picks.length
    $('play').disabled=!complete
    $('turn').textContent=complete?'雙方就位，準備開打！':(ids.length<2?'1P':'2P')+'  選擇'+(ids.length%2?'隊友':'主將')
    if(humans===2 && !complete && matchMedia('(pointer:coarse)').matches)$('turn').textContent+='　需鍵盤'
    $('turn').style.color=ids.length<2?'var(--ice)':complete?'var(--gold)':'var(--red)'
    cards.forEach((card,id)=>{
      const idx=ids.indexOf(id), picked=idx!==-1
      card.disabled=picked||complete
      card.classList.toggle('picked',picked)
      card.style.setProperty('--side',idx<2?'var(--ice)':'var(--red)')
      const tag=card.querySelector('em')
      tag.hidden=!picked
      tag.textContent=idx<2?'1P':rival
    })
    for(let t=0;t<2;t++){
      const tag=t?rival:'1P'
      $(t?'rivals':'party').innerHTML=[0,1].map(i=>{
        const p=roster[ids[i+t*2]]
        return '<span>'+(p?p.name:tag+' '+(i?'隊友':'主將'))+'</span>'
      }).join('')
    }
  }
  function undo(){
    if(!picks.length)return
    picks.pop();cpu=[]
    syncDraft()
  }
  async function play(){
    if(picks.length+cpu.length!==4)return
    closeModal()
    cancelAnimationFrame(frame)
    try{await Arcade.ready}
    catch(err){$('turn').textContent='無法載入球場或球員，請確認資源資料夾完整。';return}
    page('match')
    resetKeys()
    match=new Jam.Match([...picks,...cpu],humans)
    lastBeat=-1;lastBounce=0
    Arcade.reset()
    Arcade.render(match,0)
    animate()
  }
  function stats(){
    const [a,b]=match.score
    const header='<strong>'+a+'　–　'+b+'</strong><table><tr><th>球員</th><th>得分</th><th>灌籃</th><th>三分</th><th>抄截</th><th>封阻</th></tr>'
    return header+match.players.map(p=>'<tr><td>'+p.name+'</td>'+
      ['points','dunks','threes','steals','blocks'].map(k=>'<td>'+p.stats[k]+'</td>').join('')+'</tr>').join('')+'</table>'
  }
  function show(kind){
    dialog=kind
    cancelAnimationFrame(frame)
    resetKeys()
    const manual=kind==='manual', over=kind==='over'
    const won=over && match.score[0]>match.score[1]
    $('eyebrow').textContent=manual?'HOW TO PLAY':over?'FINAL SCORE':'TIME OUT'
    $('heading').textContent=manual?'操作說明':over?(humans===1?(won?'挑戰成功':'再接再厲'):(won?'1P':'2P')+' 獲勝'):'比賽暫停'
    $('manual').hidden=!manual
    $('stats').hidden=manual
    $('stats').innerHTML=manual?'':stats()
    $('review').hidden=manual
    $('leave').hidden=manual
    $('resume').textContent=manual?'返回':over?'再來一場':'繼續比賽'
    $('review').textContent=over?'重新選角':'操作說明'
    if(!modal.open)modal.showModal()
    modal.scrollTop=0
    $('resume').focus({preventScroll:true})
  }
  function closeModal(){
    dialog=null
    if(modal.open)modal.close()
  }
  function resume(){
    if(dialog==='manual' && match)show('pause')
    else if(dialog==='over')play()
    else{
      closeModal()
      if(match)animate()
    }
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
    const dt=Math.min(.1,(now-previous)/1000)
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
      setLabel(one,'1P   '+match.score[0])
      setLabel(two,match.score[1]+(humans===1?'   CPU':'   2P'))
      setLabel(timer,Math.floor(t/60)+':'+String(t%60).padStart(2,'0'))
      setLabel($('mobileTip'),humans===2?'雙人對戰請共用鍵盤':attack?'按住投籃，指標進入綠色區間時放開':'靠近對手按防守鍵抄截或封阻')
    }
    const labels=[ '加速',attack?'傳球':'換防',attack?(match.owner>=0&&match.isDunk(match.players[match.owner])?'灌籃':'投籃'):'防守']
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
    if(dialog)return
    if(match){
      if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat)pause();e.preventDefault();return}
      if(playKeys.includes(e.code)){
        e.preventDefault()
        if(!e.repeat)tapped.add(e.code)
        pressed.add(e.code)
      }
      return
    }
    const select=game.dataset.page==='draft'
    if(e.code==='Escape'&&select){
      if(picks.length)undo()
      else home()
      return
    }
    const buttons=select?cards.filter(b=>!b.disabled):[$('solo'),$('versus'),$('guide')]
    if(!buttons.length)return
    const i=buttons.indexOf(document.activeElement)
    if(e.code.startsWith('Arrow')){
      e.preventDefault()
      const delta=['ArrowUp','ArrowLeft'].includes(e.code)?-1:1
      buttons[i<0?0:(i+delta+buttons.length)%buttons.length].focus()
    }
    if(e.code==='Enter'&&document.activeElement===document.body&&!e.repeat){e.preventDefault();buttons[0].click()}
  })
  document.addEventListener('keyup',e=>pressed.delete(e.code))
  window.addEventListener('blur',()=>{resetKeys();pause()})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
  document.addEventListener('pointerdown',unlock)
  document.addEventListener('click',e=>{if(e.target.closest('button:not([data-action])'))soundFX('pick')})
  $('solo').onclick=()=>draft(1)
  $('versus').onclick=()=>draft(2)
  $('solo').disabled=$('versus').disabled=false
  $('backHome').onclick=home
  $('undo').onclick=undo
  $('play').onclick=play
  $('pause').onclick=pause
  $('guide').onclick=()=>show('manual')
  $('resume').onclick=resume
  $('review').onclick=()=>{
    if(dialog==='over'){closeModal();match=null;draft(humans)}
    else show('manual')
  }
  $('leave').onclick=home
  modal.oncancel=e=>{
    e.preventDefault()
    if(dialog==='over')home()
    else resume()
  }
  $('audio').onclick=()=>{
    sound=!sound
    if(sound)unlock()
    else if(audio)audio.suspend().catch(()=>{})
    $('audio').setAttribute('aria-label',sound?'關閉音效':'開啟音效')
    $('audio').querySelector('use').setAttribute('href',sound?'#sound':'#quiet')
  }
  $('full').hidden=!document.fullscreenEnabled
  $('full').onclick=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else await game.requestFullscreen()
    }catch{$('full').hidden=true}
  }
})()
