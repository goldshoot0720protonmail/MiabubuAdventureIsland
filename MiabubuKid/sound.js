"use strict";

// A small four-voice chip score. Schedule a short phrase ahead of each frame.
class Chip {
  constructor() {
    this.enabled=true;
    this.beat=0;
    this.next=0;
    this.scale=[0,2,4,7,9,12,14,16,19];
    this.riffs=[
      "0245-42-1356-531","2054-302-435-420","52-64-203-1-024-",
      "0476-520435-6420","0243-2457124-32-","2035420-13-67653"
    ];
  }
  unlock() {
    if(!this.enabled) return;
    try {
      if(!this.ctx) {
        this.ctx=new (window.AudioContext || window.webkitAudioContext)();
        this.master=this.ctx.createGain();
        this.master.gain.value=.48;
        this.master.connect(this.ctx.destination);
      }
      if(this.ctx.state==="suspended") this.ctx.resume().catch(()=>{});
    } catch { this.enabled=false; }
  }
  set(on) {
    this.enabled=on;
    if(on) this.unlock();
    if(this.master) this.master.gain.setTargetAtTime(this.enabled?.48:0,this.ctx.currentTime,.008);
  }
  tone(hz,end,length,gain,wave="square",delay=0) {
    if(!this.enabled||!this.ctx) return;
    const time=this.ctx.currentTime+delay;
    const v=this.ctx.createGain(),o=this.ctx.createOscillator();
    o.type=wave;
    o.frequency.setValueAtTime(hz,time);
    o.frequency.exponentialRampToValueAtTime(end,time+length);
    v.gain.setValueAtTime(.0001,time);
    v.gain.linearRampToValueAtTime(gain,time+.009);
    v.gain.exponentialRampToValueAtTime(.0001,time+length);
    o.connect(v);v.connect(this.master);
    o.start(time);o.stop(time+length+.02);
  }
  fx(kind) {
    const jingle=(tones,d=.066)=>tones.forEach((f,i)=>this.tone(f,f,.31,.128,"square",d*i));
    switch(kind) {
      case "select": this.tone(534,826,.08,.084); break;
      case "start": jingle([440,659,880,1318]); break;
      case "star": jingle([1046,1568],.042); break;
      case "bell": jingle([784,987,1175,1568,2093],.08); break;
      case "jump": this.tone(274,912,.2,.16,"triangle");break;
      case "loop": this.tone(184,1050,.35,.12,"triangle");break;
      case "dash": case "boost": this.tone(673,73,.32,.1,"sawtooth");break;
      case "pop": this.tone(270,53,.19,.16); break;
      case "spring": this.tone(170,1430,.29,.1); break;
      case "hurt": this.tone(260,64,.35,.16,"sawtooth"); break;
      case "flag": jingle([784,1175,1568]);break;
      case "boss": jingle([165,110,82,110,82],.13);break;
      case "boom": this.tone(380,23,.72,.22,"sawtooth");jingle([659,988,1318],.17);break;
      case "clear": jingle([523,659,784,1046,987,1175,1568,2093],.112);break;
      case "lost": jingle([440,415,330,294,220,164],.16);break;
    }
  }
  play(id) {
    if(!this.enabled||this.ctx?.state!=="running") return;
    const now=this.ctx.currentTime;
    if(this.next<now) this.next=now;
    while(this.next<now+.09) {
      const d=this.next-now, k=this.beat%16, bar=Math.floor(this.beat/16)%8;
      const base=[262,294,220,330,247,196][id], hz=n=>base*2**(n/12);
      const root=[0,0,-3,-5,0,-3,2,-5][bar];
      const note=this.riffs[id][k];
      if(note!=="-" && !(bar===3&&k>12)) {
        const f=hz(root+this.scale[Number(note)]+(bar===7?12:0));
        this.tone(f,f,k%4?.15:.26,.045,"square",d);
      }
      if(k%2===0) {
        const f=hz(root+(k%6?0:7)-12);
        this.tone(f,f,.19,.17,"triangle",d);
      }
      if(k%4===0) this.tone(132,34,.14,.19,"sine",d);
      if(k%4===2) this.tone(5790,1970,.047,.024,"sawtooth",d);
      this.beat++; this.next+=[.114,.121,.131,.105,.117,.102][id];
    }
  }
}
