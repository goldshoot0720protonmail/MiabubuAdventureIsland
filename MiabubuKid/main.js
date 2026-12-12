"use strict";

(() => {
  const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
  const audio=new Chip(), view=new Scenery($("canvas"));
  const storeKey="miabubu-kid-v1";
  let prefs={};
  try { prefs=JSON.parse(localStorage.getItem(storeKey))||{}; } catch {}
  const valid=(list,i)=>Number.isInteger(i)&&list[i]?i:0;
  let stage=valid(Kid.courses,prefs.stage),runner=valid(Kid.runners,prefs.runner);
  const records=Array.isArray(prefs.records)?prefs.records:[];
  audio.enabled=prefs.sound!==false;
  const save=()=>{
    try { localStorage.setItem(storeKey,JSON.stringify({runner,stage,sound:audio.enabled,records})); }
    catch { /* Browsers can disable local file storage. */ }
  };
  const pad=n=>String(n).padStart(2,"0");
  const clock=t=>pad(Math.floor(t/60))+":"+pad(Math.floor(t)%60)+"."+pad(Math.floor(t*100)%100);
  let run=null, pending=false, frameId=0,prev=0,carry=0,cueUntil=0,messageTimeout;
  const buttons=new Map(), held=new Map();
  const titles=["SUNNY BAY","JADE FALLS","STAR CAVE","CLOUD RIDGE","AMBER SEA","MOON WOODS"];
  const lobby=$("#lobby"),intro=$("#intro"),race=$("#race"),result=$("#result"),manual=$("#manual");
  const playBtn=$("#start"),go=$("#go"),zone=$("#zone"),cue=$("#cue");
  const hud=Object.fromEntries(["score","time","stars","bells","hp","boss"].map(k=>[k,$("#"+k)]));
  const bar=$(".meter i"),progress=$("#progress i");
  function write(el,text) {
    if(el.textContent!==String(text)) el.textContent=String(text);
  }
  function notice(text) {
    const msg=$("#message");
    clearTimeout(messageTimeout);
    write(msg,text);
    msg.hidden=false;
    messageTimeout=setTimeout(()=>msg.hidden=true,2500);
  }
  function refresh() {
    const m=Kid.courses[stage], best=records[stage]?.time;
    all(".runner").forEach((el,i)=>el.setAttribute("aria-pressed",String(i===runner)));
    $("#track").style.setProperty("--scene","url("+artwork(m.scene+".webp")+")");
    write($("#trackName"),m.name);
    $("#stageNum").innerHTML="<b>"+pad(stage+1)+"</b> / "+pad(Kid.courses.length);
    write($("#record span"),Number.isFinite(best)?clock(best):"--:--.--");
    for(const btn of all("[data-audio]")) {
      btn.setAttribute("aria-pressed",String(audio.enabled));
      btn.querySelector("use").setAttribute("href",audio.enabled?"#speaker":"#silent");
      btn.title=audio.enabled?"關閉聲音":"開啟聲音";
    }
    save();
  }
  function select(r,s) {
    runner=(r+Kid.runners.length)%Kid.runners.length;
    stage=(s+Kid.courses.length)%Kid.courses.length;
    audio.unlock();audio.fx("select");refresh();
  }
  Kid.runners.forEach(([name,color],i)=>{
    const b=document.createElement("button");
    b.className="runner";
    b.style.setProperty("--tone",color);
    b.innerHTML='<div class="portrait"><img alt="" src="'+artwork("player-"+i+"-0.png")+'"></div><span>'+name+'</span>';
    b.onclick=()=>select(i,stage);
    $("#roster").append(b);
  });
  $("#back").onclick=()=>select(runner,stage-1);
  $("#forward").onclick=()=>select(runner,stage+1);
  $("#enter").onclick=()=>{
    intro.hidden=true;lobby.hidden=false;
    audio.unlock();audio.fx("start");
    refresh();
  };
  $("#enter span").textContent="PRESS START";
  $("#enter").disabled=false;
  $("#replay").onclick=()=>{intro.hidden=false;lobby.hidden=true;};
  $("#guide").onclick=()=>manual.showModal();
  $("#dismiss").onclick=$("#gotIt").onclick=()=>manual.close();
  all("[data-audio]").forEach(b=>b.onclick=()=>{
    audio.set(!audio.enabled);audio.fx("select");refresh();b.blur();
  });
  const fullscreen=$("[data-full]");
  if (!document.fullscreenEnabled) fullscreen.hidden=true;
  fullscreen.onclick=async ()=>{
    try {
      if(document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { notice("此瀏覽器暫時無法進入全螢幕"); }
  };
  document.addEventListener("fullscreenchange",()=>{
    fullscreen.querySelector("use").setAttribute("href",document.fullscreenElement?"#shrink":"#fullscreen");
    fullscreen.title=document.fullscreenElement?"離開全螢幕":"全螢幕";
  });
  function event(kind,x,y) {
    view.effect(kind,x,y);audio.fx(kind);
    const alerts={bell:"金鈴  "+run.bells+" / 3",flag:"已通過存檔旗",boss:run.map.boss?.swing?"閃過擺球，跳起衝撞飛行器！":"避開俯衝，反擊夜巡號！",
      boom:"首領擊破！",shield:"護盾啟動",shieldBreak:"護盾抵消傷害"};
    if(alerts[kind]) {
      write(cue,alerts[kind]);cue.hidden=false;
      cueUntil=run.time+(kind==="boss"?1.55:.85);
    }
  }
  function draw() {
    view.render(run);
    write(hud.score,run.points);
    write(hud.time,Math.floor(run.time/60)+":"+pad(Math.floor(run.time)%60));
    write(hud.stars,run.stars);
    write(hud.bells,run.bells+"/3");
    write(hud.hp,"× "+run.hp);
    bar.style.setProperty("--fill",(100-run.p.cooldown/1.05*100).toFixed(1)+"%");
    progress.style.setProperty("--fill",Math.min(100,run.p.x/run.map.finish*100).toFixed(2)+"%");
    const b=run.map.boss;
    hud.boss.hidden=!(b?.active&&b.hp);
    if(!hud.boss.hidden) {
      write($("#boss b"),b.swing?"擺鐘號":"夜巡號");
      write($("#boss span"),"◆".repeat(b.hp));
    }
    if(run.time>=cueUntil) cue.hidden=true;
    if(run.time>1.38 && !zone.hidden) zone.classList.add("leave");
    if(run.time>1.75 && !zone.hidden) zone.hidden=true;
  }
  function frame(now) {
    if(run?.state!=="run") return;
    carry+=Math.min(.1,(now-prev)/1000);
    prev=now;
    while(carry>=Kid.step&&run.state==="run") {
      run.advance();
      carry-=Kid.step;
    }
    draw();
    if(run.state==="run") {
      audio.play(stage);
      frameId=requestAnimationFrame(frame);
    } else end();
  }
  function schedule() {
    carry=0;prev=performance.now();
    cancelAnimationFrame(frameId);
    frameId=requestAnimationFrame(frame);
  }
  async function launch(next=stage) {
    if(pending) return;
    pending=true;
    cancelAnimationFrame(frameId);
    audio.unlock();
    try { await view.prepare(next,runner); }
    catch { notice("無法載入圖片，請確認 art 資料夾完整");pending=false;return; }
    stage=next;
    clearInputs();
    result.close();
    run=new Kid.Run(stage,runner,event);
    intro.hidden=lobby.hidden=true;race.hidden=false;
    document.body.classList.add("playing");
    $(".face img").src=artwork("player-"+runner+"-0.png");
    write($("#who"),Kid.runners[runner][0]);
    zone.hidden=false;zone.classList.remove("leave");
    write($("#zone b"),titles[stage]);write($("#zone strong"),run.map.name);write($("#zone em"),stage+1);
    cue.hidden=true;cueUntil=0;
    audio.beat=0;audio.fx("start");
    pending=false;
    save();draw();schedule();
  }
  function end() {
    clearInputs();
    const clear=run.state==="clear",pause=run.state==="paused";
    const last=stage===Kid.courses.length-1;
    const before=records[stage]||{};
    let pb=false;
    if(clear) {
      pb=!before.time||before.time>run.time;
      records[stage]={time:pb?run.time:before.time,score:Math.max(run.points,before.score||0),bells:Math.max(run.bells,before.bells||0)};
      save();
    }
    write($("#caption"),"STAGE "+pad(stage+1)+"　"+run.map.name+"　·　"+Kid.runners[runner][0]);
    const allClear=Kid.courses.every(c=>records[c.id]?.time);
    write($("#headline"),pause?"遊戲暫停":!clear?"再試一次！":last&&allClear?"全關制霸！":pb?"最佳紀錄！":"關卡完成！");
    const rows=[["時間",clock(run.time)],["得分",run.points],["星星",run.stars],["金鈴",run.bells+" / 3"]];
    if(clear) rows.push(["最佳時間",clock(records[stage].time)],["最高分",records[stage].score]);
    $("#numbers").innerHTML=rows.map(([k,n])=>"<div>"+k+"<b>"+n+"</b></div>").join("");
    write(go,pause?"繼續衝刺":!clear?"重新挑戰":last?"回到選單":"下一關");
    $("#retry").hidden=!clear&&!pause;
    $("#home").hidden=last&&clear;
    result.showModal();go.focus();
  }
  function pause() {
    if(!run||pending) return;
    if(run.state==="run") {
      cancelAnimationFrame(frameId);
      run.pause();end();
    } else if(run.state==="paused") {
      result.close();audio.unlock();run.pause();schedule();
    }
  }
  function home() {
    result.close();clearInputs();run=null;
    lobby.hidden=false;race.hidden=true;
    document.body.classList.remove("playing");
    refresh();
  }
  playBtn.onclick=()=>launch();
  $("#pauseBtn").onclick=pause;
  $("#retry").onclick=()=>launch();
  $("#home").onclick=home;
  go.onclick=()=>{
    if(run.state==="paused") pause();
    else if(run.state==="lost") launch();
    else if(stage+1<Kid.courses.length) launch(stage+1);
    else home();
  };
  result.oncancel=e=>{ e.preventDefault(); if(run.state==="paused") pause();else home(); };
  const keys={ArrowRight:"right",KeyD:"right",ArrowLeft:"left",KeyA:"left",Space:"jump",
    KeyZ:"jump",ArrowUp:"jump",KeyW:"jump",KeyX:"dash",ShiftLeft:"dash",ShiftRight:"dash",ArrowDown:"down",KeyS:"down"};
  function press(source,action) {
    if(run?.state!=="run"||held.has(source)) return;
    held.set(source,action);
    buttons.get(action)?.classList.add("held");
    run.press(action);
  }
  function release(source) {
    const action=held.get(source);
    if(!action) return;
    held.delete(source);
    if(![...held.values()].includes(action)) {
      buttons.get(action)?.classList.remove("held");
      if(run?.state==="run") run.release(action);
    }
  }
  function clearInputs() {
    held.clear();
    buttons.forEach(b=>b.classList.remove("held"));
  }
  for(const b of all("[data-key]")) {
    const action=b.dataset.key;buttons.set(action,b);
    b.onpointerdown=e=>{
      e.preventDefault();b.setPointerCapture(e.pointerId);press(e.pointerId,action);
    };
    b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>release(e.pointerId);
  }
  race.oncontextmenu=e=>e.preventDefault();
  document.addEventListener("keydown",e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||manual.open||pending||e.target.closest?.(".game-room")) return;
    const k=e.code;
    if(e.repeat) { if(keys[k]||k==="Enter"||k==="Escape") e.preventDefault();return; }
    if(result.open) {
      if(k==="KeyP"&&run.state==="paused") pause();
      return;
    }
    if(run) {
      if(k==="KeyP"||k==="Escape") { e.preventDefault();pause(); }
      else if(keys[k]) { e.preventDefault();press(k,keys[k]); }
    } else if(!intro.hidden) {
      if(["Enter","Space","KeyZ"].includes(k)) { e.preventDefault();$("#enter").click(); }
    } else if(k==="Enter" && (e.target===document.body||e.target.closest(".runner,#track"))) {
      e.preventDefault();launch();
    } else if(k==="Escape") $("#replay").click();
    else if(k==="ArrowRight"||k==="ArrowLeft") {
      e.preventDefault();select(runner+(k==="ArrowRight"?1:-1),stage);
    } else if(k==="ArrowDown"||k==="ArrowUp") {
      e.preventDefault();select(runner,stage+(k==="ArrowDown"?1:-1));
    }
  });
  document.addEventListener("keyup",e=>release(e.code));
  const autoPause=()=>{ if(run?.state==="run") pause(); };
  window.addEventListener("blur",autoPause);
  document.addEventListener("visibilitychange",()=>{ if(document.hidden) autoPause(); });
  refresh();
})();
