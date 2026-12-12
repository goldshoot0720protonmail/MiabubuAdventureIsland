"use strict";

// The first stage uses a low-resolution animated backdrop, terrain and foreground palms.
const Bay=(()=>{
  function surface(w,h) {
    const el=document.createElement("canvas");
    el.width=w;el.height=h;
    return el.getContext("2d");
  }
  const d=surface(360,270), treesLayer=surface(360,270);
  function rect(c,x,y,w,h,co) {
    c.fillStyle=co;
    c.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h));
  }
  function ellipse(c,x,y,a,b,color) {
    for(let i=-b;i<=b;i++) {
      const dx=Math.ceil(a*Math.sqrt(1-i*i/(b*b)));
      rect(c,x-dx,y+i,dx*2+1,1,color);
    }
  }
  function rand(seed) {
    return ()=>((seed=(seed*48271)%2147483647)/2147483647);
  }
  function ground() {
    const c=surface(144,194),random=rand(127);
    for(let i=0;i<12;i++) for(let j=0;j<17;j++) {
      const bright=(i+j)%2;
      const x=i*12,y=j*12, shade=j<3;
      rect(c,x,y,12,12,bright?(shade?"#7d2e00":"#ba520a"):(shade?"#310902":"#62220c"));
      if(j>2) rect(c,x,y,12,1,bright?"#ec7b1a":"#7d330b");
    }
    for(let i=0;i<144;i++) {
      const h=12+Math.floor(random()*6)+2*Math.abs(i%8-4);
      rect(c,i,0,1,h+2,"#291100");
      rect(c,i,0,1,h,"#125c08");
      rect(c,i,0,1,h-2-random()*3,"#2f9e00");
      rect(c,i,0,1,h*.62-random()*3,"#77d000");
      rect(c,i,0,1,random()*5+2,"#aaff00");
    }
    return c.canvas;
  }
  function draw(c,run) {
    const t=run.time,cam=run.cam;
    const y=137-Math.round((run.cy+28)*.16);
    rect(d,0,0,360,270,"#2010b2");
    const r=rand(33);
    for(let i=0;i<9;i++){
      const x=((i*95-cam*.078-t*3)%600+600)%600-66;
      const v=(i*41+33)%76;
      for(let j=0;j<7;j++) {
        const w=4+Math.floor(r()*11);
        ellipse(d,x+j*7,v+2,w+2,Math.floor(w*.48)+2,"#524fda");
        ellipse(d,x+j*7,v,w,Math.floor(w*.45)+1,"#8eb7ff");
        ellipse(d,x+j*7,v-1,w-2,Math.floor(w*.4),"#d8f5ff");
      }
    }
    const off=Math.floor(cam*.2);
    for(let i=Math.floor(off/3);i*3<off+360;i++){
      const x=i*3-off;
      const n=(i*139%87)/87;
      const h=26+n*13+Math.pow(.5+.5*Math.cos(i*.145),3)*31+Math.sin(i*.82)*6;
      rect(d,x,y-h,3,h+3,"#2c050c");
      rect(d,x,y-h,2,3+h%20,"#903308");
      if(n>.27) rect(d,x,y-h,1,h*.23,"#ff9400");
      if(i%12===0) rect(d,x,y-h,1,5,"#ffea3d");
      if(i%17>1 && i%17<11) {
        const g=10+(i*37%20);
        rect(d,x,y-g,3,g,"#733009");rect(d,x,y-g,2,g*.67,"#ac4e0d");
      }
    }
    rect(d,0,y,360,160,"#2593ee");
    for(let i=0;i<720;i++){
      const a=(r()*408-cam*.32+t*(i%3+1)*4)%408;
      const b=y+Math.pow(r(),2)*113;
      rect(d,(a+408)%408-11,b,2+r()*5,1,r()<.33?"#d8efff":"#66b5ff");
    }
    const shift=Math.floor(cam*.29);
    for(let k=Math.floor(shift/210)-1;k*210<shift+360;k++){
      const x=k*210-shift+83;
      const width=k%2?50:22;
      for(let i=0;i<width;i++) {
        const top=32-5*Math.pow((i/width-.5)*2,6);
        rect(d,x+i,y-top,1,top,"#80bfff");
        for(let j=0;j<4;j++) rect(d,x+i,y-((j*8+Math.floor(t*43)+(i%5)*2)%30),1,3,i%3?"#b3e0ff":"#427ad5");
      }
      for(let j=0;j<width;j+=4) ellipse(d,x+j,y+Math.round(Math.sin(t*6+j)*2),4,2,"#bfefff");
      for(let j=0;j<15;j++){
        const a=x+width+10+j*10,b=y-Math.abs(Math.sin(j*43))*22;
        rect(d,a-4,b,9,y-b,"#380e08");
        ellipse(d,a,b,10,9,"#0a4509");
        ellipse(d,a-2,b-3,8,6,"#068009");
        ellipse(d,a-4,b-5,4,4,"#5ad815");
        rect(d,a-5,b-7,3,2,"#a5ff27");
      }
    }
    c.drawImage(d.canvas,0,0);
  }
  function palm(c,x,y,h,t) {
    const top=y-h;
    rect(c,x-4,top,9,h,"#300e0b");
    for(let i=0;i<h;i+=9) {
      rect(c,x-3,y-i-9,6,8,"#7d3506");rect(c,x-2,y-i-9,2,7,"#e6a131");
      rect(c,x-5,y-i-2,11,2,"#905609");rect(c,x-3,y-i-2,4,1,"#ffe246");
    }
    for(const side of [1,-1]) for(let j=0;j<3;j++) {
      const wide=[28,41,30][j],rise=[29,16,1][j],drop=[15,29,36][j];
      for(let i=0;i<wide;i++) {
        const s=i/wide;
        const v=top+drop*s*s-rise*Math.sin(s*Math.PI*.93)+s*2*Math.sin(t*3+x);
        const a=x+i*side;
        const size=Math.sin(s*Math.PI)*12+3;
        rect(c,a,v,1,size+2,"#003a20");
        rect(c,a,v,1,size,j===2?"#088a03":"#2cb509");
        rect(c,a,v-1,1,size*(1-s),j===2?"#4dce00":"#a6f210");
        if(i%6===0&&i>5) rect(c,a,v+size-4,1,6,"#01531f");
      }
    }
    ellipse(c,x,top+2,6,6,"#734108");rect(c,x-2,top-2,2,7,"#ffb921");
  }
  function flower(c,x,y,t,big) {
    const size=big?14:10;
    const h=big?69:46;
    rect(c,x-2,y-h,4,h,"#227600");rect(c,x-1,y-h,2,h,"#a1ff10");
    for(let i=0;i<3;i++){
      const v=y-13-i*11,a=x+(i%2?-5:5);
      ellipse(c,a,v,6,3,"#389b04");rect(c,a-4,v-2,8,2,"#87ed10");
    }
    const a=x+Math.floor(Math.sin(t*3+x)*2),b=y-h;
    for(let i=0;i<8;i++){
      const angle=i*Math.PI/4;
      ellipse(c,a+Math.cos(angle)*(size-3),b+Math.sin(angle)*(size-3),4,4,big?"#ffe321":"#ba8fff");
    }
    ellipse(c,a,b,size-5,size-5,big?"#395f21":"#82e207");
    rect(c,a-3,b-size+6,5,2,big?"#89bc20":"#daff68");
  }
  function trees(c,run) {
    const s=treesLayer, cam=Math.floor(run.cam), cy=Math.floor(run.cy);
    s.clearRect(0,0,360,270);
    const paint=(x,fn)=>{
      if(x<cam-51||x>cam+412||!run.map.solid(x)) return;
      if(run.map.boss && x>run.map.boss.left-50) return;
      fn(x-cam,Math.round(run.map.floor(x))-cy+3);
    };
    const start=Math.floor((cam-55)/397);
    for(let i=start;i*397<cam+420;i++) {
      if(i<0) continue;
      const a=i*397;
      if(i%3!==2) {
        for(const [n,h] of [[51,179],[143,143],[239,186],[348,169]])
          if(!i||n!==143) paint(a+n,(x,y)=>palm(s,x,y,h,run.time));
      }
      for(const n of [16,102,280,321]) paint(a+n,(x,y)=>flower(s,x,y,run.time,n===16||n===321));
    }
    for(let x=0;x<360;x++) {
      if(!run.map.solid(cam+x)) continue;
      const h=(x+cam)*59%5;
      rect(s,x,run.map.floor(x+cam)-cy-h,1,h+3,h>2?"#79dc00":"#9afa00");
    }
    c.drawImage(s.canvas,cam,cy);
  }
  function pendulum(c,b,t) {
    const ball=b.weight||{x:b.x,y:b.y+89};
    c.save();
    if(b.flash&&Math.floor(t*15)%2) c.globalAlpha=.5;
    const dot=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();};
    for(let i=1;i<6;i++) {
      const x=b.x+(ball.x-b.x)*i/6,y=b.y+(ball.y-b.y)*i/6;
      for(const [color,width] of [["#21132e",5],["#f2f7ff",3]]) {
        c.beginPath();c.arc(x,y,7.6,0,Math.PI*2);c.strokeStyle=color;c.lineWidth=width;c.stroke();
      }
    }
    dot(ball.x,ball.y,23,"#260e1f");dot(ball.x,ball.y,21,"#793003");
    dot(ball.x-4,ball.y-5,15,"#a54204");dot(ball.x-9,ball.y-11,6,"#e69305");
    dot(ball.x-9,ball.y-11,3,"#fffcc0");
    c.translate(Math.round(b.x),Math.round(b.y));
    ellipse(c,0,-5,31,25,"#070e26");ellipse(c,0,-8,29,21,"#707ea6");
    ellipse(c,-3,-15,22,17,"#a2eaff");ellipse(c,-5,-16,19,15,"#3084ce");
    for(const i of [-1,1]) {
      rect(c,i*9-5,-30,9,10,"#371138");
      rect(c,i*9-3,-28,5,8,"#ff643c");
    }
    ellipse(c,-1,-17,14,10,"#f23f44");rect(c,-13,-21,25,8,"#19133d");
    rect(c,-10,-19,5,3,"#ffea57");rect(c,3,-19,5,3,"#ffea57");
    rect(c,-33,-11,66,13,"#0e1232");rect(c,-32,-10,64,9,"#d3e7ff");
    rect(c,-28,2,56,6,"#657490");rect(c,-22,8,44,5,"#38445f");
    for(let i=-2;i<=2;i++){
      rect(c,i*9-5,-9,8,6,"#211938");
      for(let j=0;j<6;j++) rect(c,i*9+1-j,-9+j,4,1,"#ffde0d");
    }
    for (const k of [-30,30]){
      rect(c,k-3,-4,8,15,"#122141");rect(c,k-2,0,6,8,"#ff8432");
      rect(c,k-1,5,4,7+Math.sin(t*27)*3,"#fffa70");
    }
    c.restore();
  }
  return {ground,draw,trees,pendulum};
})();
