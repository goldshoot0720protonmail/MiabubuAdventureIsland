"use strict";
(() => {
  const $=id=>document.getElementById(id);
  const {Game,stages,sprites,characters,colors,shots,clamp}=Miao;
  const paths={
    cup:"M4 2h12v2h3v6h-2v2h-3v1h-2v3h3v2H5v-2h3v-3H6v-1H3v-2H1V4h3zM3 6v3h2V6zm12 0v3h2V6z",
    sound:"M1 7h4V5h2V3h3v14H7v-2H5v-2H1zm11-1h2v2h1v4h-1v2h-2zm3-4h2v2h1v2h1v8h-1v2h-1v2h-2v-3h1v-2h1V7h-1V5h-1z",
    mute:"M1 7h4V5h2V3h3v14H7v-2H5v-2H1zm11-1h2v2h3V6h2v3h-2v2h2v3h-2v-2h-3v2h-2v-3h2V9h-2z",
    full:"M2 2h6v2H4v4H2zm10 0h6v6h-2V4h-4zM2 12h2v4h4v2H2zm14 0h2v6h-6v-2h4z",
    shrink:"M6 2h2v6H2V6h4zm6 0h2v4h4v2h-6zM2 12h6v6H6v-4H2zm10 0h6v2h-4v4h-2z",
    pad:"M3 4h14v2h2v4h1v7h-4v-2h-2v-2H6v2H4v2H0v-7h1V6h2zm1 2v1H3v4H2v3h1v-1h2v-2h10v2h2v1h1v-3h-1V7h-1V6zm2 1h1v1h2v1H7v2H6V9H4V8h2zm7 0h2v2h-2zm-2 2h2v2h-2z",
    one:"M7 2h6v2h1v5h-2v1H8V9H6V4h1zM6 11h8v1h2v2h1v4H3v-4h1v-2h2z",
    two:"M4 3h6v6H4zM2 11h10v2h1v4H1v-4h1zm10-7h5v5h-5zm2 7h4v2h1v4h-4v-5h-1z",
    play:"M4 2h2v1h2v1h1v1h2v1h1v1h2v1h2v1h1v2h-1v1h-2v1h-2v1h-1v1H9v1H8v1H6v1H4z",
    pause:"M4 3h4v14H4zm8 0h4v14h-4z",
    left:"M11 3h4v2h-2v2h-2v2H9v2h2v2h2v2h2v2h-4v-2H9v-2H7v-2H5V9h2V7h2V5h2z",
    right:"M5 3h4v2h2v2h2v2h2v2h-2v2h-2v2H9v2H5v-2h2v-2h2v-2h2V9H9V7H7V5H5z",
    close:"M3 3h3v2h2v2h4V5h2V3h3v3h-2v2h-2v4h2v2h2v3h-3v-2h-2v-2H8v2H6v2H3v-3h2v-2h2V8H5V6H3z"
  };
  function icon(el,key) {
    el.innerHTML='<svg viewBox="0 0 20 20" fill="currentColor" fill-rule="evenodd" aria-hidden="true" shape-rendering="crispEdges"><path d="'+paths[key]+'"/></svg>';
  }
  document.querySelectorAll("[data-icon]").forEach(el=>icon(el,el.dataset.icon));
  Art.brand($("cat")); Art.wordmark($("logo"));
  const draw=Art.renderer($("world"));
  const read=(key,fallback)=>{
    try {return localStorage.getItem("miao.force."+key)??fallback;}catch{return fallback;}
  };
  function save(key,value) {try{localStorage.setItem("miao.force."+key,String(value));}catch{}}
  const scoreText=n=>String(n).padStart(6,"0");
  const no=n=>String(n+1).padStart(2,"0");
  let audio,sound=read("sound","1")==="1",best=Number(read("best",0))||0;
  $("best").textContent=scoreText(best);
  function wake(){
    if(!sound)return;
    try{
      audio??=new (window.AudioContext||window.webkitAudioContext)();
      if(audio.state==="suspended") audio.resume().catch(()=>{});
    }catch{}
  }
  function note(hz,duration=.06,type="square",gain=.025,to=hz,delay=0) {
    if(!sound||audio?.state!=="running")return;
    const at=audio.currentTime+delay, osc=audio.createOscillator(), vol=audio.createGain();
    osc.type=type;osc.frequency.setValueAtTime(hz,at);
    osc.frequency.exponentialRampToValueAtTime(to,at+duration);
    vol.gain.setValueAtTime(gain,at);vol.gain.exponentialRampToValueAtTime(.0001,at+duration);
    osc.connect(vol);vol.connect(audio.destination);osc.start(at);osc.stop(at+duration+.01);
  }
  function effect(k) {
    if(k==="pew")note(950,.072,"square",.016,140);
    if(k==="jump")note(275,.15,"triangle",.05,740);
    if(k==="pop")note(162,.21,"sawtooth",.044,33);
    if(k==="hurt")note(260,.22,"square",.038,49);
    if(k==="blast")note(550,.18,"triangle",.06,90);
    if(k==="alert")for(let i=0;i<3;i++)note(270,.2,"square",.03,540,i*.3);
    if(k==="bonus"||k==="win")[440,660,880,1320].forEach((n,i)=>note(n,.15,"square",.026,n,i*(k==="win"?.12:.043)));
  }
  const riff=[0,7,12,15,14,7,10,7,0,7,10,14,15,17,19,14];
  function music(){
    const beat=Math.floor(game.tick/8), base=[110,123.47,98,130.81][game.id];
    if(game.tick%8)return;
    const hz=base*2**(([0,-5,-2,-7][(beat>>3)%4]+riff[beat%16])/12);
    note(hz*2,.116,"square",.012);
    if(beat%2===0)note(base*2**([0,-5,-2,-7][(beat>>3)%4]/12),.23,"triangle",.054);
    if(beat%4===0)note(140,.12,"sine",.07,36);
    if(beat%4===2)note(130,.08,"sawtooth",.018,57);
  }
  function soundState() {
    for(const id of ["sound","play-sound"]){
      const el=$(id);
      el.title=sound?"關閉音效":"開啟音效";
      el.setAttribute("aria-pressed",String(sound));
      icon(el.querySelector("i"),sound?"sound":"mute");
    }
  }
  $("sound").onclick=$("play-sound").onclick=()=>{
    sound=!sound;save("sound",Number(sound));soundState();
    if(sound){wake();note(880);}else audio?.suspend().catch(()=>{});
  };
  soundState();
  const root=$("arcade");
  const expanded=()=>document.fullscreenElement || root.classList.contains("expanded");
  function fullState(){
    for(const id of ["full","play-full"]){
      const btn=$(id);
      btn.title=expanded()?"離開全螢幕":"全螢幕";
      btn.setAttribute("aria-label",btn.title);icon(btn.firstElementChild,expanded()?"shrink":"full");
    }
  }
  $("full").onclick=$("play-full").onclick=async()=>{
    if(document.fullscreenElement) await document.exitFullscreen().catch(()=>{});
    else if(expanded()) root.classList.remove("expanded");
    else try {await root.requestFullscreen();}catch{root.classList.add("expanded");}
    fullState();
  };
  document.addEventListener("fullscreenchange",fullState);

  let game=null, stage=0, count=1, slot=0, frame=0, last=0, elapsed=0;
  const party=[0,1];
  const roster=$("roster");
  const pressed=(el,v)=>el.setAttribute("aria-pressed",String(v));
  const single=[["← ↑ ↓ →","Z","X"]], dual=[["W A S D","F","G"],["← ↑ ↓ →",",","."]];
  function bindings(){
    const rows=(count===2?dual:single).map(([move,jump,fire],i)=>{
      const key=s=>s.split(" ").map(k=>"<kbd>"+k+"</kbd>").join("");
      return '<div><b>'+(i+1)+'P</b><span>'+key(move)+' 移動／瞄準</span><span>'+key(jump)+' 跳躍</span><span>'+key(fire)+' 射擊</span></div>';
    }).join("");
    $("keys").innerHTML=rows+"<span><kbd>ESC</kbd> 暫停</span>";
    document.querySelector(".bindings").innerHTML=rows+"<p>按 Esc 或 P 暫停、繼續。"+(count===1?"單人也可以用 WASD 移動、J 跳躍、K 射擊。":"")+"</p>";
  }
  function menu(){
    pressed($("solo"),count===1);pressed($("duo"),count===2);
    $("assign").hidden=count===1; pressed($("p1"),slot===0);pressed($("p2"),slot===1);
    $("stage-no").textContent="STAGE "+no(stage);
    $("stage-name").textContent=stages[stage].name;
    [...roster.children].forEach((el,i)=>{
      const n=party.slice(0,count).indexOf(i);
      el.dataset.slot=String(n+1);pressed(el,n>=0);
      el.querySelector("b").textContent=n>=0?n+1+"P":"";
      el.setAttribute("aria-label",characters[i]+(n>=0?"，"+(n+1)+"P 已選擇":""));
    });
  }
  function choose(i){
    if(party[1-slot]===i)party[1-slot]=party[slot];
    party[slot]=i;
    wake();note(490+i*42);
    menu();
  }
  characters.forEach((name,i)=>{
    const el=document.createElement("button");
    el.style.setProperty("--accent",colors[i]);
    el.innerHTML='<span class="face"><img alt="" src="assets/player-'+sprites[i]+'-0.png"></span><b></b><span class="name">'+name+'</span>';
    el.onclick=()=>choose(i);
    roster.append(el);
  });
  function changeStage(dir){stage=(stage+dir+stages.length)%stages.length;menu();wake();note(380);}
  $("prev").onclick=()=>changeStage(-1);
  $("next").onclick=()=>changeStage(1);
  function setMode(n){count=n;slot=n-1;bindings();menu();wake();note(n===1?480:660);}
  $("solo").onclick=()=>setMode(1);
  $("duo").onclick=()=>setMode(2);
  $("p1").onclick=()=>{slot=0;menu();};
  $("p2").onclick=()=>{slot=1;menu();};
  menu();bindings();

  // Multiple keys and touch contacts may hold the same action concurrently.
  const arrows={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"up",ArrowDown:"down"};
  const letters={KeyA:"left",KeyD:"right",KeyW:"up",KeyS:"down"};
  const maps=[
    [{...arrows,...letters,KeyZ:"jump",KeyX:"shoot",KeyJ:"jump",KeyK:"shoot",Space:"jump"}],
    [{...letters,KeyF:"jump",KeyG:"shoot"},{...arrows,Comma:"jump",Period:"shoot"}]
  ];
  const held=new Map();
  const clear=()=>{
    held.clear();
    $("pad").querySelectorAll("button").forEach(el=>{
      el.classList.remove("down");el.style.removeProperty("--dx");el.style.removeProperty("--dy");
    });
  };
  function controls(){
    const result=[{},{}];
    for(const [slot,actions] of held.values())Object.assign(result[slot],actions);
    return result;
  }
  function pads(){
    $("pad").replaceChildren();
    for(let i=0;i<count;i++){
      const set=document.createElement("div");
      set.innerHTML='<button class="stick" aria-label="方向盤"><b></b></button><div class="actions"><button data-hold="shoot">射擊</button><button data-hold="jump">跳躍</button></div>';
      set.setAttribute("aria-label",(i+1)+"P");
      $("pad").append(set);
      for(const b of set.querySelectorAll("button")){
        const action=b.dataset.hold;
        const stick=e=>{
          const r=b.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
          const length=Math.hypot(x,y), scale=Math.min(1,r.width*.26/(length||1));
          b.style.setProperty("--dx",Math.round(x*scale)+"px");b.style.setProperty("--dy",Math.round(y*scale)+"px");
          const k={},min=Math.max(length*.38,r.width*.09);
          if(Math.abs(x)>min) k[x<0?"left":"right"]=true;
          if(Math.abs(y)>min) k[y<0?"up":"down"]=true;
          held.set(e.pointerId,[i,k]);
        };
        b.onpointerdown=e=>{
          e.preventDefault();
          if(game?.mode!=="play")return;
          b.setPointerCapture(e.pointerId);b.classList.add("down");
          if(action)held.set(e.pointerId,[i,{[action]:true}]);else stick(e);
        };
        b.onpointermove=e=>{if(!action && held.has(e.pointerId))stick(e);};
        b.onlostpointercapture=b.onpointerup=b.onpointercancel=e=>{
          held.delete(e.pointerId);b.classList.remove("down");
          b.style.removeProperty("--dx");b.style.removeProperty("--dy");
        };
      }
    }
  }
  const manual=$("manual");
  $("help").onclick=$("play-help").onclick=()=>{
    if(game?.mode==="play")pause();
    manual.showModal();
  };
  $("ok").onclick=$("close").onclick=()=>manual.close();
  manual.onclick=e=>{
    if(e.target!==manual)return;
    const r=manual.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)manual.close();
  };
  window.addEventListener("keydown",e=>{
    if(manual.open||e.altKey||e.ctrlKey||e.metaKey)return;
    if(!game) {
      if(e.repeat)return;
      if(["ArrowLeft","ArrowRight"].includes(e.code)){
        e.preventDefault();choose((party[slot]+(e.code==="ArrowLeft"?5:1))%6);
        roster.children[party[slot]].focus({preventScroll:true});
      }else if(e.code==="Enter" && (!e.target.closest("button, a") || roster.contains(e.target))) {
        e.preventDefault();$("start").click();
      }else if(e.code==="Escape" && expanded())$("full").click();
      return;
    }
    if(["KeyP","Escape"].includes(e.code)){
      e.preventDefault();
      if(!e.repeat && ["play","pause"].includes(game.mode))pause();
      return;
    }
    if(game.mode!=="play")return;
    maps[count-1].forEach((mapping,n)=>{
      if(!mapping[e.code])return;
      e.preventDefault();
      if(!e.repeat) held.set(e.code,[n,{[mapping[e.code]]:true}]);
    });
  });
  window.addEventListener("keyup",e=>held.delete(e.code));
  const onBlur=()=>{if(game?.mode==="play")pause();clear();};
  window.addEventListener("blur",onBlur);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)onBlur();});

  let hudKey="";
  function hud(){
    const key=[game.id,game.score,game.boss?.hp,game.tick<game.until?game.label:"",
      ...game.players.flatMap(p=>[p.hp,p.gun,!!p.shield])].join("|");
    const progress=Math.floor(100*game.cam/game.length);
    const bar=$("progress").firstElementChild;
    if(bar.style.width!==progress+"%")bar.style.width=progress+"%";
    if(hudKey===key)return;
    hudKey=key;
    $("team").innerHTML=game.players.map((p,i)=>
      '<div><img alt="" src="assets/player-'+sprites[p.id]+'-0.png"><div><strong>'+(i+1)+'P</strong> '+
      (p.hp?(p.shield?"◆ ":"")+shots[p.gun]:"待援")+
      '<div class="hp" aria-label="體力 '+p.hp+' / 5">'+Array.from({length:5},(_,j)=>'<b class="'+(p.hp>j?"on":"")+'"></b>').join("")+'</div></div></div>').join("");
    $("zone").textContent="STAGE "+no(game.id);
    $("total").textContent=scoreText(game.score);
    $("banner").hidden=game.tick>=game.until;
    $("banner").textContent=game.label;
    document.querySelector(".bossbar").hidden=!game.boss;
    if(game.boss){
      $("boss-name").textContent=game.info.boss;
      $("boss-hp").max=game.boss.max;$("boss-hp").value=game.boss.hp;
    }
  }
  function record(){
    if(game.score>best){
      best=game.score;save("best",best);$("best").textContent=scoreText(best);
    }
  }
  function overlay(){
    clear();cancelAnimationFrame(frame);
    const state=game.mode;
    const [tag,title,label]={
      pause:["PAUSED","任務暫停","繼續任務"],
      lost:["MISSION FAILED","全隊失去訊號",game.save.x?"從存檔點再戰":"重試本關"],
      clear:["STAGE CLEAR","能源站已奪回","前往下一關"],
      victory:["MISSION COMPLETE","星環危機解除！","再玩一次"]
    }[state];
    $("hud").hidden=true;$("banner").hidden=true;
    document.querySelector(".bossbar").hidden=true;
    $("tag").textContent=tag;$("title").textContent=title;
    $("desc").textContent=game.info.name+"　／　"+scoreText(game.score)+" 分";
    $("resume").textContent=label;
    $("end").hidden=false;
    $("resume").focus({preventScroll:true});
    if(state!=="pause") {record();effect(state==="lost"?"hurt":"win");}
  }
  function animate(now){
    elapsed+=Math.min((now-last)/1000,.1);last=now;
    while(elapsed>=1/60 && game.mode==="play"){
      game.step(controls());music();elapsed-=1/60;
    }
    draw(game);hud();
    if(game.mode==="play")frame=requestAnimationFrame(animate);
    else overlay();
  }
  function run(){
    clear();wake();cancelAnimationFrame(frame);
    $("end").hidden=true;$("hud").hidden=false;
    hudKey="";draw(game);hud();
    $("world").focus({preventScroll:true});
    last=performance.now();elapsed=0;
    frame=requestAnimationFrame(animate);
  }
  function start(id=stage,points=0,cp=0){
    stage=id;
    game=new Game(id,party.slice(0,count),points,effect,cp);
    $("cover").hidden=$("selection").hidden=true;
    $("play").hidden=$("pad").hidden=document.querySelector(".utilities").hidden=false;
    root.classList.add("gaming");pads();run();
    root.scrollTop=0;window.scrollTo(0,0);
  }
  function pause(){
    if(game.mode==="play"){game.mode="pause";overlay();}
    else if(game.mode==="pause"){game.mode="play";run();}
  }
  $("start").onclick=()=>start();
  $("pause").onclick=pause;
  $("resume").onclick=()=>{
    if(game.mode==="pause")pause();
    else if(game.mode==="lost")start(stage,game.save.score,game.save.x);
    else if(game.mode==="clear")start(stage+1,game.score);
    else start(0);
  };
  $("return").onclick=()=>{
    record();clear();cancelAnimationFrame(frame);game=null;
    root.classList.remove("gaming");
    $("cover").hidden=$("selection").hidden=false;
    $("play").hidden=$("pad").hidden=document.querySelector(".utilities").hidden=true;
    menu();$("start").focus({preventScroll:true});
  };
  Art.ready.then(()=>{$("start").disabled=false;}).catch(()=>{$("warning").hidden=false;});
})();
