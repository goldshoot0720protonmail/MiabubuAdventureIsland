"use strict";

// The simulation uses a fixed 60 Hz clock and world-space pixels.
const Miao = (() => {
  const W = 480, H = 240, floor = 202;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const characters = ["喵布布", "小白", "小鯨", "企鵝妹", "阿哲", "小宇"];
  const sprites = [0, 5, 1, 2, 3, 4];
  const colors = ["#ffb045", "#51defd", "#698dff", "#ff729a", "#68e4a6", "#b395ff"];
  const shots = { N:"脈衝", S:"散射", L:"穿透" };
  const drops = { S:"#ffd84a", L:"#4bfaff", "+":"#ff5682", D:"#8aff92" };
  // Each sector is 400 pixels. Air routes, gaps, enemies and supplies
  // are independent so a shortcut can also be a risk.
  const stages = [
    {name:"霓虹港灣", boss:"鐵鉗號", tint:"#39dafa", trim:"#3d75a1", hp:46,
      route:"ABCDAB", waves:["r f","t r","f r","t f","r r","f t"], gifts:"S+LD+S"},
    {name:"赤焰工廠", boss:"熔爐巨輪", tint:"#ff9740", trim:"#bd6041", hp:58,
      route:"EBCFGDA", waves:["t f","j r","f f","r t","j f","t j","r f"], gifts:"LS+D+SL"},
    {name:"翠光晶洞", boss:"裂晶水母", tint:"#48f9b6", trim:"#21948a", hp:64,
      route:"CFBHGDEC", waves:["j t","f j","r j","t r","f f","j t","t f","j r"], gifts:"DS+LD+SL"},
    {name:"星環要塞", boss:"零號星核", tint:"#e18fff", trim:"#8455bb", hp:80,
      route:"GFHECDHBA", waves:["j f","r t","t j","f j","f t","j r","r f","j t","j f"], gifts:"LS+D+L+DS"}
  ];
  const sectors = {
    A:[null,[113,150,94],[253,112,93]],
    B:[[182,240],[165,154,90],[313,115,70]],
    C:[null,[55,147,85],[165,103,90],[310,151,85]],
    D:[[205,300],[110,154,88],[232,115,92]],
    E:[null,[75,146,110],[208,94,130],[315,149,78]],
    F:[[180,298],[87,155,70],[205,126,62],[310,153,80]],
    G:[null,[20,151,86],[149,111,92],[271,148,78]],
    H:[[140,267],[73,152,75],[190,152,50],[284,101,92]]
  };
  function mapStage(id) {
    const definition = stages[id], length = definition.route.length*400;
    const tiles = [], enemies = [], items = [];
    let start = 0;
    [...definition.route].forEach((key,i)=>{
      const x = i * 400;
      const [gap,...ledges] = sectors[key];
      if (gap) {
        tiles.push({x:start,y:floor,w:x+gap[0]-start});
        start = x+gap[1];
      }
      for (const [dx,y,w] of ledges) tiles.push({x:x+dx,y,w});
      definition.waves[i].split(" ").forEach((type,index)=>{
        const home = x+(index ? 354 : i ? 88 : 280);
        const y = type==="f" ? 102 : floor-(type==="t"?14:11);
        enemies.push({type,home,x:home,y,base:y,age:0,hp:type==="t"?5:type==="j"?3:2,
          r:type==="t"?14:11,cd:55+(i*7)%40,hit:0,fire:0});
      });
      const [px,py,pw] = ledges[0];
      items.push({kind:definition.gifts[i],x:x+px+pw/2,y:py-17});
    });
    tiles.push({x:start,y:floor,w:length+W-start});
    return {length,tiles,enemies,items};
  }
  function spawn(id, slot, x) {
    return {id,slot,x,y:floor,vx:0,vy:0,face:1,aim:0,hp:5,gun:"N",cool:0,
      ground:true,coyote:6,jumps:0,inv:80,shield:0,hurt:0,walk:0,duck:false,fire:0,
      jumping:false,buffer:0};
  }
  function centerY(p) { return p.y-(p.duck?9:17); }
  class Game {
    constructor(stage, ids, points=0, notify=()=>{}, checkpoint=0) {
      this.id=stage;
      this.info=stages[stage];
      this.notify=notify;
      this.score=points;
      this.mode="play";
      this.tick=0;
      this.cam=checkpoint;
      this.save={x:checkpoint,score:points};
      this.players=ids.map((id,i)=>spawn(id,i,checkpoint+54+i*39));
      Object.assign(this,mapStage(stage));
      this.enemies=this.enemies.filter(e=>e.x>checkpoint+110);
      this.items=this.items.filter(e=>e.x>checkpoint);
      if(checkpoint===this.length){
        this.items=ids.map((_,i)=>({kind:i?"L":"S",x:checkpoint+132+i*56,y:floor-18}));
      }
      this.friendly=[];
      this.hostile=[];
      this.fx=[];
      this.boss=null;
      this.shake=0;
      this.label=this.info.name;
      this.until=96;
    }
    message(text,time=75) { this.label=text; this.until=this.tick+time; }
    burst(x,y,color,n=9,size=2) {
      for(let i=0;i<n;i++) {
        const a=6.283*i/n, v=0.65+(i*7%11)*.24;
        this.fx.push({x,y,vx:v*Math.cos(a),vy:v*Math.sin(a)-.7,color,life:10+i%13,size});
      }
    }
    safe(x) {
      x=clamp(x,this.cam+17,this.cam+W-22);
      for (const tile of this.tiles) {
        if (tile.y===floor && x>=tile.x-10 && x<=tile.x+tile.w+10)
          return clamp(x,tile.x+12,tile.x+tile.w-12);
      }
      const choices=this.tiles.filter(t=>t.y===floor)
        .map(t=>clamp(x,t.x+14,t.x+t.w-14)).filter(pt=>pt>this.cam+10 && pt<this.cam+W-10);
      return choices.sort((a,b)=>Math.abs(a-x)-Math.abs(b-x))[0];
    }
    recover(p,x) {
      p.x=this.safe(x); p.y=floor; p.vx=p.vy=p.jumps=0;
      p.ground=true; p.inv=Math.max(p.inv,80);
    }
    damage(p,pit=false) {
      if(!p.hp || (!pit && p.inv)) return;
      if(p.shield && !pit) p.shield=0;
      else p.hp--;
      p.inv=86; p.hurt=12; this.shake=6;
      this.burst(p.x,centerY(p),"#ff6944",15);
      this.notify("hurt");
      if (p.hp && pit) this.recover(p,p.x-64);
      else if(!p.hp) {
        this.burst(p.x,centerY(p),"#fff486",21,4);
        if(!this.players.some(q=>q.hp)) this.mode="lost";
      }
    }
    move(p,k) {
      if(!p.hp) return;
      const dx=Number(!!k.right)-Number(!!k.left), dy=Number(!!k.down)-Number(!!k.up);
      for(const key of ["inv","hurt","cool","shield","fire","buffer","coyote"]) if(p[key]) p[key]--;
      if(k.jump && !p.jumping) p.buffer=7;
      if(!k.jump && p.jumping && p.vy < -3.3) p.vy=-3.3;
      p.jumping=!!k.jump;
      if(p.ground) p.coyote=6;
      if(p.buffer && (p.coyote || p.jumps<2)) {
        const first=p.coyote>0;
        p.jumps=first?1:2; p.buffer=p.coyote=0;
        p.vy=first?-6.95:-6.1;
        p.ground=false;
        this.burst(p.x,p.y,first?"#b2cde0":"#66ffff",first?4:10,1);
        this.notify("jump");
      }
      if(dx) p.face=dx;
      p.duck=p.ground && dy>0 && !dx;
      p.vx+=clamp(dx*2.15-p.vx,-.5,.5);
      p.walk+=Math.abs(p.vx);
      p.x=clamp(p.x+p.vx,this.cam+12,this.cam+W-15);
      const prev=p.y;
      p.vy=Math.min(7,p.vy+.32);
      p.y+=p.vy;
      p.ground=false;
      if(p.vy>=0) {
        for(const t of this.tiles) {
          if(p.x<t.x-4 || p.x>t.x+t.w+4 || prev>t.y || p.y<t.y) continue;
          p.y=t.y; p.vy=0; p.ground=true; p.jumps=0;
        }
      }
      if(!p.ground && !p.coyote && !p.jumps) p.jumps=1;
      if(p.y>H+26) { this.damage(p,true); return; }
      const vertical=dy && !p.duck;
      p.aim=Math.atan2(vertical?dy:0,vertical&&!dx?0:p.face);
      if(k.shoot && !p.cool) {
        const sx=p.x+Math.cos(p.aim)*17, sy=centerY(p)+3+Math.sin(p.aim)*17;
        const beam=p.gun==="L";
        for(const offset of (p.gun==="S"?[-.23,0,.23]:[0])) {
          const a=p.aim+offset, speed=beam?8:6.1;
          this.friendly.push({x:sx,y:sy,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,
            owner:p.slot,beam,power:beam?3:1,hits:beam?new Set():null});
        }
        p.cool=beam?14:p.gun==="S"?11:8; p.fire=4;
        this.notify("pew");
      }
      for(const item of this.items) {
        if(item.used || Math.abs(p.x-item.x)>18 || Math.abs(centerY(p)-item.y)>23) continue;
        item.used=true;
        if(item.kind==="+") p.hp=Math.min(5,p.hp+2);
        else if(item.kind==="D") p.shield=720;
        else p.gun=item.kind;
        this.score+=100;
        this.burst(item.x,item.y,drops[item.kind],14,3);
        this.notify("bonus");
      }
    }
    target(e) {
      return this.players.filter(p=>p.hp).sort((a,b)=>Math.abs(a.x-e.x)-Math.abs(b.x-e.x))[0];
    }
    bullet(e,a,speed=1.6,r=3) {
      this.hostile.push({x:e.x,y:e.y,vx:speed*Math.cos(a),vy:speed*Math.sin(a),r});
    }
    aimAt(e,p) { return Math.atan2(centerY(p)-e.y,p.x-e.x); }
    enemy(e) {
      if(e.x>this.cam+W+20 || e.x<this.cam-35) return;
      const p=this.target(e);
      if(!p) return;
      e.age++;
      if(e.hit) e.hit--;
      e.face=p.x<e.x?-1:1;
      if(e.type==="f") {
        e.x-=.78; e.y=e.base+Math.sin(e.age*.051)*32;
      } else if(e.type!=="t") {
        e.x=e.home+Math.sin(e.age*.038)*27;
        if(e.type==="j") e.y=e.base-Math.max(0,Math.sin(e.age*.055))*69;
      }
      if(e.type!=="r" && --e.cd<=0) {
        this.bullet(e,this.aimAt(e,p),1.42+this.id*.12);
        e.cd=e.type==="t"?106-this.id*6:133;
      }
    }
    startBoss() {
      const hp=Math.ceil(this.info.hp*(this.players.length===2?1.5:1));
      this.boss={type:"boss",x:this.cam+W-64,y:149,hp,max:hp,age:0,hit:0,cd:86,r:34,phase:0};
      this.enemies=[this.boss];
      this.hostile=[];
      this.message("警報　"+this.info.boss,84);
      this.notify("alert");
    }
    bossStep(e) {
      const p=this.target(e);
      if(!p) return;
      const t=++e.age;
      if(e.hit) e.hit--;
      const hot=e.hp<e.max*.48;
      const a=t*.028;
      e.x=this.cam+W-76+Math.sin(a*.72)*24;
      e.y=[157+19*Math.cos(a), 165-78*Math.max(0,Math.sin(a)),
        126+51*Math.cos(a), 125+50*Math.sin(a)][this.id];
      if(this.id===1) e.x-=Math.max(0,-Math.sin(a))**4*144;
      if(this.id===2) e.x-=40*(1+Math.sin(a*.5));
      if(this.id===3) e.x-=64*(1+Math.sin(a*.6));
      if(--e.cd>0) return;
      e.phase++;
      const dir=this.aimAt(e,p);
      if(this.id===0 || (this.id===3 && e.phase%2)) {
        for(let n=-1;n<=1;n++) this.bullet(e,dir+n*.31,hot?2.18:1.77,4);
      } else if(this.id===1) {
        for(let n=0;n<5;n++) this.bullet(e,Math.PI*(.74+n*.126),2.12,4);
      } else if(this.id===2) {
        for(let n=0;n<4;n++) {
          const x=this.cam+40+((n*115+e.phase*38)%410);
          this.bullet({x,y:24},Math.PI/2,1.55,4);
        }
        this.bullet(e,dir,1.75,4);
      } else {
        for(let n=0;n<14;n++) this.bullet(e,dir+n*Math.PI/7,1.6,4);
      }
      this.notify("blast");
      e.cd=(hot?62:86)-this.id*4;
    }
    projectiles() {
      const inView=b=>b.x>=this.cam-12 && b.x<=this.cam+W+12 && b.y>=-12 && b.y<=H;
      this.friendly=this.friendly.filter(b=>{
        b.x+=b.vx; b.y+=b.vy;
        if(!inView(b)) return false;
        for (const e of this.enemies) {
          if(e.hp<=0 || b.hits?.has(e) || Math.hypot(b.x-e.x,b.y-e.y)>e.r+4) continue;
          e.hp=Math.max(0,e.hp-b.power); e.hit=4;
          this.burst(b.x,b.y,"#ffde69",3,1);
          if(!e.hp) {
            const guard=e===this.boss;
            this.score+=guard?1800:e.type==="t"?250:150;
            this.shake=guard?12:3;
            this.burst(e.x,e.y,"#ff782d",guard?36:14,guard?5:3);
            this.burst(e.x,e.y,"#fff693",guard?28:9,guard?3:2);
            this.notify("pop");
            if(guard) {
              this.mode=this.id===stages.length-1?"victory":"clear";
              this.hostile=[];
            }
          }
          if(!b.beam) return false;
          b.hits.add(e);
        }
        return true;
      });
      this.enemies=this.enemies.filter(e=>e.hp && e.x>this.cam-35);
      this.hostile=this.hostile.filter(b=>{
        b.x+=b.vx; b.y+=b.vy;
        if(!inView(b)) return false;
        for(const p of this.players) {
          if(p.hp && !p.inv && Math.abs(p.x-b.x)<7+b.r && Math.abs(centerY(p)-b.y)<(p.duck?7:13)+b.r) {
            this.damage(p); return false;
          }
        }
        return true;
      });
    }
    step(inputs) {
      if(this.mode!=="play") return;
      this.tick++;
      if(this.shake) this.shake--;
      for(const p of this.players) this.move(p,inputs[p.slot]||{});
      if(this.mode!=="play") return;
      const active=this.players.filter(p=>p.hp);
      const lead=Math.max(...active.map(p=>p.x));
      this.cam=clamp(lead-156,this.cam,this.length);
      for(const p of active) if(p.x<this.cam+12 && active.length>1) this.recover(p,this.cam+74);
      const checkpoint=Math.floor(this.cam/800)*800;
      if(checkpoint>this.save.x || (this.cam===this.length && !this.boss)) {
        this.save={x:this.cam===this.length?this.length:checkpoint,score:this.score};
        this.message("存檔點",50);
      }
      if(this.cam===this.length && !this.boss) this.startBoss();
      for(const e of this.enemies) e===this.boss?this.bossStep(e):this.enemy(e);
      this.projectiles();
      if(this.mode==="play") for(const p of active) for(const e of this.enemies)
        if(Math.hypot(p.x-e.x,centerY(p)-e.y)<e.r+7) this.damage(p);
      this.fx=this.fx.filter(f=>{ f.x+=f.vx; f.y+=f.vy; f.vy+=.13; return --f.life>0; });
    }
  }
  return {Game,stages,characters,sprites,colors,shots,drops,W,H,centerY,clamp};
})();
if(typeof module!=="undefined") module.exports=Miao;
