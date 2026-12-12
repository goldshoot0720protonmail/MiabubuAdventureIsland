"use strict";
const Art = (() => {
  const { W,H,sprites,centerY,drops } = Miao;
  const sky=new Image(), guards=new Image(), bots=new Image();
  bots.src="assets/bots.png";
  guards.src="assets/guards.png";
  const sheets=sprites.map(i=>[0,1,2,3].map(p=>{
    const img=new Image();
    img.src="assets/player-"+i+"-"+p+".png";
    return img;
  }));
  sky.src="assets/worlds.png";
  const ready=Promise.all([sky,guards,bots,...sheets.flat()].map(img=>img.decode()));
  const navy="#080b20", cream="#fffbd5", gold="#ffbe3e", red="#ff483f", cyan="#64fcff";
  function stamp(ctx,rows,colors) {
    rows.forEach((row,y)=>[...row].forEach((k,x)=>{
      if(colors[k]) { ctx.fillStyle=colors[k];ctx.fillRect(x,y,1,1); }
    }));
  }
  function brand(el) {
    const ctx=el.getContext("2d");
    stamp(ctx,[
      " cc                  cc ",
      " ccc                ccc ",
      " cwwc              cwwc ",
      " cwwwc            cwwwc ",
      " cwddccccccccccccccddwc ",
      " cwwddwwwwwwwwwwwwddwwc ",
      " cwwwwwwwwwwwwwwwwwwwwc ",
      "cwwddddddddddddddddddwwc",
      "cwd                  dwc",
      "cwd   gg        gg   dwc",
      "cwd   gg        gg   dwc",
      "cwd   gg        gg   dwc",
      "cwwd                dwwc",
      " cwwddddddddddddddddwwc ",
      " cccwwwwwwwwwwwwwwwwccc ",
      "   ccwwwwddwwddwwwwcc   ",
      "     cccwwddddwwccc     ",
      "        cccccccc        ",
    ],{w:"#dcfffe",c:"#36e3ef",d:"#3786ae",g:"#ffb233"});
  }
  function wordmark(el) {
    const g=el.getContext("2d");
    const glyphs=[
      [
        "........##....##..",
        "........##....##..",
        "######.###########",
        "######.###########",
        "##..##..##....##..",
        "##..##............",
        "##..##.###########",
        "##..##.###########",
        "##..##.##..###..##",
        "##..##.##..###..##",
        "##..##.###########",
        "##..##.###########",
        "######.##..###..##",
        "######.##..###..##",
        "##.....##..###..##",
        ".......###########",
        ".......###########",
      ],[
        "...##......###....",
        "...#####...###....",
        ".....####..###....",
        ".......##..###....",
        ".##........###....",
        ".#####.....###....",
        "...####....###....",
        ".....##....###....",
        "...........###....",
        "##################",
        "##################",
        "##################",
        "...........###....",
        "...........###....",
        "...........###....",
        "...........###....",
        "...........###....",
      ],[
        "##################",
        "##...##....##...##",
        "##################",
        "##################",
        "..##.....##..##...",
        ".##..##.##....##..",
        "#######.##########",
        "..###..###...##...",
        ".##..##.##########",
        "#######.##...##...",
        "#######.##########",
        "...##...##...##...",
        "##.####.##########",
        "##.####.##...##...",
        "##.####.##...##...",
        "#.###...##########",
        "..###...##########",
      ]
    ];
    const mask=document.createElement("canvas");
    mask.width=el.width;mask.height=el.height;
    const m=mask.getContext("2d");
    glyphs.forEach((glyph,i)=>glyph.forEach((row,y)=>[...row].forEach((ch,x)=>{
      if(ch!=="#")return;
      for(let j=0;j<3;j++){
        const yy=y*3+j;
        m.fillRect(5+i*61+x*3+Math.floor((51-yy)/5),yy+3,3,1);
      }
    })));
    function layer(dx,dy,color) {
      m.globalCompositeOperation="source-in";
      m.fillStyle=color;
      m.fillRect(0,0,198,69);
      g.drawImage(mask,dx,dy);
    }
    for(let y=-2;y<=10;y+=2)for(let x=-3;x<=3;x+=3)layer(x,y,"#02071a");
    for(let y=7;y>=4;y--) layer(0,y,"#871329");
    layer(0,2,"#dc3723");
    layer(0,0,"#fffde8");
    const gradient=m.createLinearGradient(0,3,0,54);
    ["#ffffef","#ffef9e","#ffca43","#ffae20","#ff8428","#ff6228"].forEach((c,i)=>gradient.addColorStop(i/5,c));
    layer(0,1,gradient);
  }
  function renderer(canvas) {
    const g=canvas.getContext("2d",{alpha:false});
    g.imageSmoothingEnabled=false;
    const reduced=matchMedia("(prefers-reduced-motion: reduce)");
    const box=(x,y,w,h,c)=>{
      g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h);
    };
    function pix(x,y,w,h,c,n=2) {
      box(x+n,y,w-2*n,h,c); box(x,y+n,w,h-2*n,c);
    }
    function disk(x,y,r,c){
      for(let i=-r;i<=r;i++){
        const l=Math.round(Math.sqrt(r*r-i*i));
        box(x-l,y+i,2*l+1,1,c);
      }
    }
    function backdrop(game) {
      const {id,cam,tick}=game;
      const u=id%2*887+3,v=id>1?447:3;
      // Pan within a single vista to keep the moon and tower unique.
      const drift=Math.round(cam/game.length*62);
      g.drawImage(sky,u,v,880,436,-drift,-4,542,270);
      box(0,0,W,H,"#050e2f36");
      // Two parallax layers of moving motes and support structures.
      for(let i=0;i<36;i++) {
        const x=(i*71+tick*.24+4800-cam*.38)%W, y=(i*47+tick*.13)%H;
        box(x,y, i%3?1:2,1,i%2?game.info.tint:"#fff4a4");
      }
      for(let i=0;i<5;i++) {
        const x=i*146-Math.floor(cam*.48)%146;
        const y=164+(i*7+Math.floor(cam*.48/146)*7)%31;
        box(x,y,27,H-y,"#0b1533");box(x+3,y-5,14,5,"#132040");
        box(x+12,y-12,2,11,"#142143");
        if(tick%80<49)box(x+12,y-14,2,2,red);
        for(let j=0;j<3;j++)box(x+3+j*7,y+4,4,2,game.info.trim);
      }
    }
    function platform(t,info){
      const {x,y,w}=t, high=y<202, h=high?13:43;
      box(x,y,w,h,navy);
      for(let i=x;i<x+w-8;i+=24){
        const span=Math.min(x+w-i,24);
        box(i+1,y+3,span-2,7,"#344868");
        box(i+3,y+5,span-6,4,"#1b2546");
        box(i+3,y+5,2,2,"#8d9fb3");
        if(high)box(i+6,y+6,span-10,2,info.tint);
        if(!high){
          box(i+2,y+13,span-4,24,"#202b49");
          box(i+3,y+13,span-6,2,"#3c5571");
          box(i+4,y+16,span-8,17,"#101932");
          if(Math.floor(i/24)%3) for(let j=0;j<4;j++)box(i+6,y+18+j*4,span-12,2,"#334363");
          else if(span>15)for(let j=0;j<3;j++)box(i+6+j*4,y+19,2,8,info.trim);
        }
      }
      box(x,y,w,3,info.trim);
      box(x+1,y,w-2,1,cream);
      for(const a of [x,x+w-9]) {
        box(a,y+1,9,9,navy);
        for(let k=0;k<6;k++)box(a+5-Math.floor(k*.55),y+2+k,3,1,gold);
      }
      box(x+3,y+10,w-6,1,info.trim);
      if(high)box(x+5,y+13,w-10,2,"#0b1329be");
    }
    function player(p,game) {
      if(!p.hp)return;
      const x=Math.round(p.x),y=Math.round(p.y);
      const c=p.slot?"#54ecff":"#ffaf38";
      if(p.ground)box(x-11,y-1,23,3,"#0109179c");
      if(game.players.length>1 || game.tick<106){
        g.fillStyle=c;g.font="10px Arcade, monospace";g.textAlign="center";
        const dy=p.duck?28:45;
        box(x-9,y-dy-9,18,12,navy);
        g.fillStyle=c;g.fillText((p.slot+1)+"P",x,y-dy);
        box(x-2,y-dy+3,5,2,c);box(x,y-dy+5,1,1,c);
      }
      if(p.inv && game.tick>80 && p.inv%8<3 && !reduced.matches)g.globalAlpha=.45;
      g.save();
      g.translate(x,y);
      g.scale(p.face,1);
      const frame=p.duck?0:!p.ground?3:Math.abs(p.vx)<.2?0:1+Math.floor(p.walk/13)%2;
      const img=sheets[p.id][frame];
      const h=p.duck?25:37, w=Math.round(h*img.width/img.height);
      const tail=p.id<2?3:0;
      g.drawImage(img,-Math.floor(w/2)-tail,-h,w,h);
      g.restore();
      if(p.shield) {
        for(let i=0;i<28;i++){
          const a=game.tick*.05+i*Math.PI/14;
          box(x+23*Math.cos(a),y-17+23*Math.sin(a),2,2,"#82ffad");
        }
      }
      g.save();
      g.translate(x,Math.round(centerY(p))+3);g.rotate(p.aim);
      if(p.face<0)g.scale(1,-1);
      const recoil=p.fire>=3?2:0;
      g.translate(-recoil,0);
      const glow=p.gun==="N"?c:drops[p.gun];
      pix(-1,-5,20,10,navy,1);
      box(2,-4,11,5,glow);box(3,-4,9,1,cream);
      box(4,-2,5,2,"#713b39");box(4,1,8,2,"#5a6388");
      box(14,-3,3,6,"#bccae2");box(18,-2,2,4,cyan);
      pix(-2,0,7,6,navy,1);box(-1,1,5,3,"#ffe2c5");
      if(p.fire>1){
        box(21,-2,7,4,gold);box(24,-4,2,8,cream);box(21,-1,10,2,cream);
      }
      g.restore();g.globalAlpha=1;
    }
    // Source bounds, followed by destination rectangles centered on the collider.
    const atlas={
      r:[28,94,562,474,-14,-12,28,24],
      f:[605,73,642,484,-16,-12,32,24],
      t:[28,718,552,492,-17,-16,34,31],
      j:[646,619,548,599,-13,-17,26,29]
    };
    function enemy(e){
      g.save();
      g.translate(Math.round(e.x),Math.round(e.y));
      g.scale(e.face>0?-1:1,1);
      if(e.hit>1 && !reduced.matches)g.filter="brightness(170%)";
      g.drawImage(bots,...atlas[e.type]);
      if(e.cd<=15 && e.type!=="r"){
        const x=e.type==="t"?-13:-8;
        const y=e.type==="t"?-5:0;
        const r=e.cd<6?4:2;
        box(x-r,y,2*r+1,1,gold);box(x,y-r,1,2*r+1,cream);
      }
      g.restore();
    }
    function boss(e,id) {
      const x=Math.round(e.x),y=Math.round(e.y);
      const r=[43,42,42,47][id];
      g.save();g.translate(x,y);
      // Satellites orbit behind the last guardian. Charge builds at its core.
      if(id===3) {
        for(let i=0;i<6;i++){
          const a=e.age*.028+i*Math.PI/3;
          const dx=Math.cos(a)*53,dy=Math.sin(a)*53;
          disk(dx,dy,4,navy);disk(dx,dy,3,"#cb65f7");disk(dx,dy,1,cream);
        }
      }
      if(e.hit>1 && !reduced.matches)g.filter="brightness(170%)";
      g.drawImage(guards,(id%2)*627,id>1?627:0,627,627,-r,-r,r*2,r*2);
      g.restore();
      const coreX=x- [9,16,7,14][id],coreY=y-[3,3,10,2][id];
      if(e.cd<=24){
        const pulse=Math.round(9+e.cd*.7);
        for(let i=0;i<8;i++){
          const a=i*.785+e.cd*.1;
          box(coreX+Math.cos(a)*pulse,coreY+Math.sin(a)*pulse,2,2,cream);
        }
        box(coreX-12,coreY,25,1,cream);
        box(coreX,coreY-8,1,17,cream);
      }
    }
    function draw(game) {
      backdrop(game);
      g.save();
      const shake=reduced.matches?0:game.shake*.38;
      g.translate(-Math.round(game.cam)+Math.round(shake*Math.sin(game.tick*5)),Math.round(shake*Math.cos(game.tick*4)));
      for(const t of game.tiles) if(t.x+t.w>=game.cam && t.x<=game.cam+W) platform(t,game.info);
      if(!game.boss){
        const x=game.cam+W-29+Math.floor(game.tick/12)%3;
        for(let i=-1;i<=1;i+=2)for(let j=0;j<6;j++){
          box(x-j*2,158+i*j*2,8,6,navy);
          box(x-j*2+1,159+i*j*2,5,3,gold);
        }
      }
      for(const item of game.items) if(!item.used && item.x>game.cam-12 && item.x<game.cam+W+12) {
        const x=Math.round(item.x),y=Math.round(item.y+Math.sin(game.tick*.07)*3);
        pix(x-12,y-12,24,24,navy,4);pix(x-10,y-10,20,20,drops[item.kind],3);
        box(x-6,y-9,12,2,cream);
        g.fillStyle=navy;g.textAlign="center";g.font="bold 15px Arcade,monospace";
        g.fillText(item.kind==="D"?"◆":item.kind,x,y+6);
      }
      for(const e of game.enemies) if(e.x<=game.cam+W+65)
        e===game.boss?boss(e,game.id):enemy(e);
      for(const p of game.players)player(p,game);
      for(const b of game.friendly) {
        g.save();g.translate(Math.round(b.x),Math.round(b.y));g.rotate(Math.atan2(b.vy,b.vx));
        const w=b.beam?28:10;
        box(-w,-3,w+3,6,navy);box(-w,-2,w+2,4,b.beam||b.owner?cyan:gold);box(-w+4,-1,w-3,2,cream);
        g.restore();
      }
      for(const b of game.hostile){
        disk(b.x,b.y,b.r+2,navy);disk(b.x,b.y,b.r+1,"#ff2956");disk(b.x,b.y,b.r-1,"#fff0a4");
      }
      for(const f of game.fx)box(f.x,f.y,f.size,f.size,f.color);
      g.restore();
    }
    return draw;
  }
  return {ready,brand,wordmark,renderer};
})();
