const test=require('node:test');
const assert=require('node:assert/strict');
const {Run,courses}=require('../engine.js');

// Only send gameplay input. No teleporting or directly advancing checkpoints.
function drive(run) {
  const {p,map,keys}=run;
  const b=map.boss;
  let right=true,left=false,jump=false,dash=false,down=true;
  if(b?.active&&b.hp) {
    const dx=b.x-p.x;
    right=dx>12;left=dx<-12;
    jump=(p.ground&&Math.abs(dx)<148&&!b.flash)||(keys.jump&&!p.ground);
    if(!p.ground&&Math.abs(dx)<100&&Math.abs(p.y-15-b.y)<28&&!b.flash&&!p.cooldown) dash=true;
  }else{
    const pit=map.pits.find(([a,end])=>p.x<end&&a-p.x<Math.max(38,p.vx*.19));
    const pos=p.x%940; const grove=map.route[Math.floor(p.x/940)]==="grove"&&pos>(p.vx>340?285:310)&&pos<340;
    jump=!!pit || grove || (keys.jump&&!p.ground);
    if(p.ground&&pit&&keys.jump) jump=false;
  }
  for(const [k,v] of Object.entries({right,left,down,jump,dash})) if(v)run.press(k);else run.release(k);
}
for (const {id,name} of courses) test(name+" · 三鈴全收集通關",()=>{
  const seen=[];
  const r=new Run(id,id,e=>seen.push(e));
  for(let i=0;i<120*90&&r.state==="run";i++){
    drive(r);
    r.advance();
    assert.ok(r.p.x-r.cam>=0 && r.p.x-r.cam<360);
  }
  assert.equal(r.state,"clear");
  assert.equal(r.bells,3);
  assert.equal(r.hp,3);
  assert.ok(seen.includes('loop'));
  assert.ok(seen.includes('shield'));
  if(r.map.boss) {
    assert.equal(r.map.boss.hp,0);
    assert.ok(seen.includes('boom'));
  }
  assert.ok(r.map.flags.every(f=>f.active));
  const old=r.time;
  r.advance();
  assert.equal(r.time,old);
});
test("暫停會凍結計時並清除方向鍵",()=>{
  const r=new Run();
  r.press('right');r.pause();r.advance();
  assert.equal(r.time,0);
  r.pause();r.advance();
  assert.equal(r.p.x,80);
});
test("護盾擋一次傷害，落坑從旗子重生，耗盡生命後停止",()=>{
  const r=new Run();
  r.shield=true;r.hit();
  assert.equal(r.shield,false);
  assert.equal(r.hp,3);
  r.p.x=r.map.flags[0].x;
  r.collect();
  r.hit(true);
  assert.equal(r.p.x,r.map.flags[0].x+6);
  r.hit(true);r.hit(true);
  assert.equal(r.state,'lost');
});
test("跳躍長按高度大於短按，高速衝刺有冷卻時間",()=>{
  const jump=long=>{
    const r=new Run();
    r.press('jump');r.advance();
    if(!long)r.release('jump');
    for(let i=0;i<40;i++)r.advance();
    return r.p.y;
  };
  assert.ok(jump(true)<jump(false));
  const r=new Run();
  r.press('dash');r.advance();
  assert.ok(r.p.vx>400);
  r.release('dash');
  for(let i=0;i<50;i++)r.advance();
  r.press('dash');r.advance();
  assert.equal(r.p.dash,0);
});
