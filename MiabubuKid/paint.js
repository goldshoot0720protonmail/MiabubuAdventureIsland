"use strict";

const artwork = file => "art/" + file;
const Scenery = (() => {
  const { tau, clamp } = Kid;
  const ink = "#11173d";
  const palettes = [
    ["#f9ff99","#aee931","#41bb4a","#008375","#f3ad52","#c76b38","#873c38","#512843"],
    ["#f9fd67","#6bde45","#12a155","#086454","#c49458","#986443","#5c3e43","#2c2442"],
    ["#f1fffd","#72eaff","#259fff","#314dbd","#9a63d6","#5c419b","#3b2b70","#1f1b51"],
    ["#fbffc4","#bce95b","#5eb853","#218380","#d3d6ee","#828bcf","#5561a1","#353473"],
    ["#fff073","#ffb42c","#f46b38","#aa3458","#d56651","#a74251","#702854","#381d55"],
    ["#adfffe","#39edc6","#1285a1","#234872","#4467a6","#354581","#27285f","#171941"]
  ];
  const load = src => new Promise((resolve,reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(src));
    img.src = artwork(src);
  });
  const box = (c,x,y,w,h,color) => {
    c.fillStyle = color;
    c.fillRect(Math.round(x),Math.round(y),w,h);
  };
  function path(c,points,fill,edge,width=1) {
    c.beginPath();
    for(let i=0;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
    if (fill) { c.closePath(); c.fillStyle=fill; c.fill(); }
    if (edge) { c.lineWidth=width; c.strokeStyle=edge; c.stroke(); }
  }
  function disc(c,x,y,r,fill,edge,width=1,from=0,to=tau) {
    c.beginPath();
    c.arc(x,y,r,from,to);
    if(fill) { c.fillStyle=fill; c.fill(); }
    if(edge) { c.strokeStyle=edge; c.lineWidth=width; c.stroke(); }
  }
  function twinkle(c,x,y,r,co="#fff") {
    path(c,[x,y-r,x+r*.22,y-r*.22,x+r*.78,y,x+r*.22,y+r*.22,x,y+r,x-r*.22,y+r*.22,x-r*.78,y,x-r*.22,y-r*.22],co);
  }
  function prize(c,bell) {
    if (bell) {
      disc(c,0,6,3,"#ff9f25",ink,1.6);
      path(c,[0,-9,-8,-13,-10,-7,-1,-6,9,-7,8,-13],"#ff4763",ink,1.6);
      path(c,[-10,6,-10,3,-8,1,-7,-5,-4,-8,4,-8,7,-5,8,1,10,3,10,6],"#ffb900",ink,1.6);
      box(c,-6,-4,8,7,"#ffed37"); box(c,-5,-5,3,5,"white");
      box(c,-9,3,18,2,"#ffff95");
      box(c,4,-3,2,6,"#ed721e");
    } else {
      const vertices=[];
      for(let i=0;i<10;i++) {
        const a = i*tau/10, r = i%2 ? 4.2 : 8;
        vertices.push(Math.sin(a)*r,-Math.cos(a)*r);
      }
      path(c,vertices,"#ffd01c","#793911",1.7);
      path(c,[0,-6,1,-1,6,-2,2,1,4,5,0,3,-4,5,0,0],"#ff971a");
      path(c,[-6,-2,-1,-3,0,-6,1,-2,-2,1],"#fffeaf");
      box(c,-3,-2,2,2,"white");
    }
  }
  // A seamless strip of basalt and turf. It follows the same height samples as collision.
  function tile(p) {
    const el=document.createElement("canvas");
    el.width=96; el.height=182;
    const c=el.getContext("2d");
    let seed=23;
    function random(n) {
      seed=(seed*16807)%2147483647;
      return Math.floor(seed/2147483647*n);
    }
    box(c,0,0,96,182,p[7]);
    for(let j=0;j<10;j++) {
      for(let i=-1;i<4;i++) {
        const x=i*24+(j%2)*12,y=j*17+10;
        const body=random(3)?p[5]:p[6];
        box(c,x+2,y+1,20,15,p[6]); box(c,x,y+3,23,11,p[6]);
        box(c,x+2,y+1,18,12,body); box(c,x,y+3,21,8,body);
        box(c,x+2,y+1,9,2,p[4]); box(c,x+1,y+3,4,2,p[4]);
        box(c,x+16,y+8,6,3,p[6]);
        for(let k=0;k<4;k++) box(c,x+random(18),y+random(11)+3,2,2,p[6]);
      }
    }
    for(let i=0;i<96;i+=3) {
      const h=8+random(5);
      box(c,i,0,3,h+4,p[7]); box(c,i,0,3,h+1,p[3]);
      box(c,i,0,3,h-2,p[2]); box(c,i,0,3,3+random(5),p[1]);
      box(c,i,0,3,1+random(2),p[0]);
    }
    for(let k=0;k<26;k++) box(c,random(96),random(7)+2,2,2,k%2?p[0]:p[2]);
    return el;
  }
  function plants(c,x,y,seed,p,stage) {
    if (stage===2) {
      for (let k=-1;k<=1;k++) {
        const h=12+((seed+k+4)*59%23),dx=x+k*9;
        path(c,[dx-6,y+6,dx-5,y-h+7,dx+k*6,y-h,dx+6,y-h+6,dx+6,y+6],"#2752b6","#211555");
        path(c,[dx-4,y+5,dx-4,y-h+7,dx+k*6,y-h+2,dx,y-4],"#4de4f2");
      }
      return;
    }
    for(let k=-4;k<=4;k++) {
      const h=4+(seed+11+k)*113%15, dx=x+k*3;
      path(c,[dx-4,y+4,dx+k*2,y-h,dx+2,y-h*.52,dx+6,y+4],k%2?p[3]:p[2]);
      path(c,[dx,y+1,dx+k*2,y-h,dx+1,y-h*.5],p[1]);
    }
    for(let k=0;k<2;k++) {
      const a=x-7+k*14, b=y-11-(seed+k)*43%9;
      box(c,a-1,b,2,y-b,p[3]);
      const petals=["#ff5179","#fffce5","#ffac33"][seed%3];
      box(c,a-2,b-5,4,10,petals); box(c,a-5,b-2,10,4,petals);
      box(c,a-2,b-2,4,4,"#f67c27"); box(c,a-2,b-2,3,3,"#ffea39");
    }
  }
  function orbit(c,l,t,p) {
    const {x,y,radius:r}=l;
    c.save(); c.translate(x,y);
    for(const side of [-1,1]) {
      path(c,[side*66,75,side*89,7,side*105,80],null,ink,6);
      path(c,[side*66,75,side*89,7,side*105,80],null,p[4],3);
    }
    disc(c,0,0,r+6,null,ink,15);
    disc(c,0,0,r+6,null,p[6],12);
    disc(c,0,0,r+3,null,p[1],7);
    disc(c,0,0,r+1,null,p[0],2);
    for(let i=0;i<48;i++) {
      c.rotate(tau/48);
      box(c,-2,r+7,4,4,i%4?"#ffae31":"#fff8a5");
      if (!(i%6)) {
        box(c,-4,r+9,8,6,ink);
        box(c,-2,r+10,4,4,"#65f5fb");
      }
    }
    c.rotate(t*2);
    for(let i=0;i<3;i++) { c.rotate(tau/3); twinkle(c,0,r+2,6); }
    c.restore();
  }
  function gadget(c,g,t) {
    c.save(); c.translate(g.x,g.y);
    if(g.kind==="boost") {
      path(c,[-23,1,-18,-9,17,-9,24,1],"#102052",ink,2);
      box(c,-18,-10,35,2,"#c0ffff");
      for(let i=0;i<4;i++) {
        const x=i*8-15;
        path(c,[x,-8,x+5,-5,x,-2],null,(Math.floor(12*t)%4===i || t<g.lit)?"#fff637":"#37faff",3);
      }
      box(c,-21,0,42,2,"#009bce");
    } else {
      const h=t<g.lit?16+Math.cos((g.lit-t)*27)*(g.lit-t)*10:12;
      for(let i=0;i<3;i++) {
        box(c,-9,-h*i/3-4,18,4,ink);
        box(c,-8,-h*i/3-3,16,2,"#a7fdff");
      }
      box(c,-14,-h-5,28,8,ink); box(c,-13,-h-4,26,5,"#ef3460");
      box(c,-12,-h-4,24,2,"#ffec75");
      path(c,[-6,-h-8,0,-h-12,6,-h-8],null,"#fff482",3);
    }
    c.restore();
  }
  function marker(c,x,y,active,finish,t) {
    const h=finish?99:54;
    box(c,x-3,y-h,6,h,ink);
    box(c,x-1,y-h,2,h,"#eaffff");
    const col=active?"#00f7c2":"#ff5363";
    if(finish) {
      for(let i=0;i<7;i++) for(let j=0;j<4;j++)
        box(c,x+3+i*7,y-h+4+j*7+Math.sin(i+t*4)*2,7,7,(i+j)%2?ink:"#fff");
      box(c,x-5,y-5,12,5,"#fff366");
    } else {
      path(c,[x+2,y-h+3,x+32,y-h+4+Math.cos(t*6)*3,x+22,y-h+13,x+30,y-h+22,x+2,y-h+21],col,ink,1.8);
      twinkle(c,x+13,y-h+12,7);
    }
    disc(c,x,y-h,5,"#ffda40",ink,2); box(c,x-2,y-h-3,3,3,"white");
  }
  function machine(c,e,t,boss=false) {
    c.save(); c.translate(e.x,e.y);
    if(boss) {
      c.scale(2.28,2.28);
      if(e.flash && Math.floor(t*17)%2) c.globalAlpha=.42;
    }
    const alert=boss && e.phase>.85 && e.phase<1.35;
    const top=alert?"#fffa68":boss?"#b378ff":"#ff5962", side=boss?"#6131bd":"#bc2145";
    if(e.flying||boss) {
      const a=9+4*Math.sin(65*t);
      path(c,[-9,7,-6,a+5,-4,8,0,a+9,4,7,7,a+5,9,7],alert?"#ff375d":"#47faff");
      if(!boss) {
        box(c,-1,-14,2,6,ink);
        const s=Math.abs(Math.sin(t*29))*13+2;
        box(c,-s,-15,2*s,3,ink); box(c,-s,-15,2*s,1,"#f0fbff");
      } else {
        for (const i of [-1,1]) {
          path(c,[i*3,-7,i*11,-15,i*10,0],top,ink,1.4);
          box(c,i*14-3,Math.sin(t*8)*2,6,7,ink);
          box(c,i*14-2,Math.sin(t*8)*2+1,4,4,"#ffcd47");
        }
      }
    } else {
      for(const i of [-6,6]) {
        disc(c,i,8,5,ink); disc(c,i,8,2.8,"#8398c8");
        box(c,i-1+Math.sin(t*11),7+Math.cos(t*11),2,2,"white");
      }
    }
    path(c,[-12,4,-12,-4,-6,-10,6,-10,12,-4,12,4,7,9,-7,9],side,ink,2);
    path(c,[-11,2,-11,-4,-6,-9,6,-9,11,-4,11,2],top);
    box(c,-6,-8,6,2,"#fff4db"); box(c,-10,-4,20,9,ink);
    for(const i of [-1,1]) path(c,[i*2,2,i*7,-2],null,alert?"#fa2461":"#fff46a",2);
    box(c,-4,6,8,2,"#fbe784");
    if(alert) {
      box(c,-1,-22,3,6,"#ffdd37"); box(c,-1,-15,3,2,"#fff");
    }
    c.restore();
  }
  class View {
    constructor(canvas) {
      this.ctx=canvas.getContext("2d",{alpha:false});
      this.ctx.setTransform(canvas.width/360,0,0,canvas.height/270,0,0);
      this.ctx.lineJoin="round";
      this.tiles=palettes.map(tile);
      this.tiles[0]=Bay.ground();
      this.players=Kid.runners.map((_,i)=>[0,1,2,3].map(j=>load("player-"+i+"-"+j+".png")));
      this.scenes=Kid.courses.map(m=>load(m.scene+".webp"));
    }
    async prepare(stage,runner) {
      [this.bg,this.sprites]=await Promise.all([this.scenes[stage],Promise.all(this.players[runner])]);
      this.bits=[]; this.ghosts=[]; this.flash=0; this.last=0;
    }
    effect(kind,x,y) {
      const sparks={star:5,bell:22,pop:14,boom:55,hurt:17,flag:22,jump:7,dash:9,spring:12,boost:14};
      const colors=kind==="hurt"?["#ff4761","#ffd8dc"]:kind==="star"||kind==="bell"||kind==="pop"?["#fff6ac","#ffc32c"]:["#eaffff","#4beeff"];
      if(kind==="hurt") this.flash=.25;
      for(let i=0;i<sparks[kind];i++) {
        this.bits.push({x,y,vx:Math.random()*156-78,vy:-Math.random()*133-15,
          life:Math.random()*.32+.22,r:Math.random()*2+1,co:colors[i%2]});
      }
    }
    background(c,run) {
      if(run.map.id===0) return Bay.draw(c,run);
      const bg=this.bg,h=296,w=Math.round(bg.width/bg.height*h);
      const shift=run.cam*.24+Math.floor(w*.28);
      const y=clamp(-16-run.cy*.16,270-h,0);
      for(let i=Math.floor(shift/w);i*w<shift+360;i++) {
        c.save(); c.translate(Math.round(i*w-shift),Math.round(y));
        if(i%2) { c.translate(w,0); c.scale(-1,1); }
        c.drawImage(bg,0,0,w,h);
        c.restore();
      }
      for(let i=0;i<19;i++) {
        const x=((i*1532-run.cam*.5-run.time*13)%500+500)%500;
        const v=Math.sin(run.time*2+i);
        if(v>0) twinkle(c,x,35+i*83%170,v*3);
      }
    }
    course(c,run) {
      const {cam,map:m,time:t}=run, p=palettes[m.id],tile=this.tiles[m.id];
      const visible=(v,margin=42)=>v.x>cam-margin&&v.x<cam+360+margin;
      if (!m.id) Bay.trees(c,run);
      for(const l of m.loops) if(visible(l,110)) orbit(c,l,t,p);
      for(let i=Math.floor(cam/73);i*73<cam+395;i++) {
        const x=i*73+(i%5)*7;
        if(m.solid(x-15)&&m.solid(x+15)&&i%4!==2 && m.id) plants(c,x,m.floor(x),i,p,m.id);
      }
      for (const [a,b] of m.pits) if(b>cam-50&&a<cam+410) {
        const y=m.floor(a);
        box(c,a-17,y-37,4,37,ink);
        path(c,[a-27,y-26,a-15,y-46,a-3,y-26],"#ffdf2b",ink,2);
        box(c,a-16,y-39,3,7,ink);box(c,a-16,y-31,3,3,ink);
        for(let x=a;x<b;x+=14) {
          const top=run.cy+255+Math.sin(t*4+x)*2;
          path(c,[x,run.cy+275,x+7,top,x+14,run.cy+275],"#ff4672",ink,1.5);
        }
      }
      c.imageSmoothingEnabled=false;
      for(let x=Math.floor(cam);x<cam+362;x++) {
        if(!m.solid(x)) continue;
        const y=Math.round(m.floor(x));
        c.drawImage(tile,x%tile.width,0,1,tile.height,x,y,1,tile.height);
      }
      for(const s of m.platforms) if(visible(s,175)) {
        const {x,y,w}=s;
        path(c,[x,y,x+w,y,x+w-8,y+14,x+w-16,y+17,x+16,y+17,x+8,y+14],p[7],ink,1.5);
        box(c,x+8,y+7,w-16,6,p[5]);box(c,x,y,w,7,p[2]);
        box(c,x,y,w,3,p[0]);box(c,x,y+3,w,2,p[1]);
        for(let i=13;i<w-10;i+=12) box(c,x+i,y+9,6,3,p[4]);
      }
      for(const g of m.gadgets) if(visible(g)) gadget(c,g,t);
      for(const f of m.flags) if(visible(f)) marker(c,f.x,f.y,f.active,false,t);
      if(m.finish<cam+425) marker(c,m.finish,m.floor(m.finish),true,true,t);
      for(const item of m.pickups) {
        if(item.taken||!visible(item)) continue;
        const bell=item.kind==="bell",phase=t*5+item.x*.05;
        c.save(); c.translate(item.x,item.y+Math.sin(phase)*2);
        if(bell) {
          disc(c,0,0,16+Math.sin(phase)*2,"#ffdf3a66","#fff89b",1.5);
          twinkle(c,12,-11,4+Math.cos(phase)*2);
        } else c.scale(.78+Math.sin(phase)*.22,1);
        prize(c,bell);
        c.restore();
      }
      for(const f of m.foes) if(!f.dead&&visible(f)) machine(c,f,t);
      if(m.boss?.hp && visible(m.boss,120)) {
        if(m.boss.swing) Bay.pendulum(c,m.boss,t);
        else machine(c,m.boss,t,true);
      }
    }
    player(c,run,dt) {
      const {p,time:t}=run;
      const speed=Math.abs(p.vx), stride=p.distance*.155;
      const pose=!p.ground||p.roll?3:speed<14?0:1+Number(Math.sin(stride)>0);
      const img=this.sprites[pose];
      const roll=p.roll&&!p.loop;
      const rot=p.loop?-p.angle:roll?p.distance*.094*p.face:p.hurt?-.38*p.face:p.ground?Math.atan2(run.map.floor(p.x+3)-run.map.floor(p.x-3),6)*.65:0;
      const bounce=pose===0?Math.sin(t*4):pose===3?0:Math.abs(Math.sin(stride))*3;
      const height=(roll?34:41)+bounce, width=img.width/img.height*height;
      const sprite={x:p.x,y:p.y,face:p.face,rot,img,height,width,roll,pose};
      function draw(s,alpha) {
        c.save(); c.globalAlpha=alpha;
        c.translate(s.x,s.y);
        if(s.roll) {
          c.translate(0,-17);
          disc(c,0,0,19,"#00deff77","#fdffff",2);
          disc(c,0,0,22,null,"#02ecff",2,t*28,t*28+4);
        }
        c.rotate(s.rot); c.scale(s.face,1);
        if(s.roll) c.translate(0,17);
        c.imageSmoothingEnabled=true;
        c.drawImage(s.img,-s.width*(s.pose===0?.61:.55),-s.height+(s.pose===0?2:1),s.width,s.height);
        c.restore();
      }
      if(p.ground && !p.loop) {
        c.fillStyle="#1a204780"; c.beginPath();c.ellipse(p.x,p.y,16,3,0,0,tau); c.fill();
      }
      for(const g of this.ghosts) { g.life-=dt; if(g.life>0) draw(g,g.life*2.6); }
      this.ghosts=this.ghosts.filter(g=>g.life>0);
      if((speed>320||p.loop)&&dt>0 && t-(this.ghosts.at(-1)?.t??-1)>.023)
        this.ghosts.push({...sprite,t,life:.14});
      if(speed>105&&p.ground&&!p.loop&&dt>0&&Math.floor(t*30)!==Math.floor((t-dt)*30))
        this.bits.push({x:p.x-p.face*9,y:p.y-2,vx:-p.vx*.3,vy:-40,life:.18,r:3,co:"#ffffda"});
      if(p.dash) {
        for(let i=0;i<7;i++) {
          const len=25+(i*89+t*330)%51;
          const y=p.y-4-i*5;
          path(c,[p.x-p.face*len,y,p.x,y-2,p.x,y],i%2?"#fffbad":"#90ffff");
        }
      }
      if(run.shield) {
        disc(c,p.x,p.y-19,26+Math.sin(8*t), "#3f82fe40", "#caffff",1.2);
        disc(c,p.x,p.y-19,23,null,"#8bfaff",2,t*4,t*4+1.6);
        twinkle(c,p.x-18,p.y-36,4);
      }
      draw(sprite,p.immune&&Math.floor(t*16)%2?.42:1);
    }
    render(run) {
      const c=this.ctx, dt=Math.min(.1,run.time-this.last);
      this.last=run.time;
      c.imageSmoothingEnabled=false;
      this.background(c,run);
      c.save(); c.translate(-Math.round(run.cam*2)/2,-Math.round(run.cy*2)/2);
      this.course(c,run);
      this.player(c,run,dt);
      for(const b of this.bits) {
        b.x+=b.vx*dt; b.y+=b.vy*dt; b.vy+=330*dt; b.life-=dt;
        if(b.life>0) twinkle(c,b.x,b.y,b.r*Math.min(1,b.life*10)*1.65,b.co);
      }
      this.bits=this.bits.filter(b=>b.life>0);
      c.restore();
      if(this.flash>0) {
        c.fillStyle="rgba(255,18,65,"+this.flash+")"; c.fillRect(0,0,360,270);
        this.flash-=dt;
      }
    }
  }
  return View;
})();
