const test=require('node:test')
const assert=require('node:assert/strict')
const {Match,idle,rim}=require('./court')
const step=1/60
function setup(humans=2,rand=()=>0.55) {
  const m=new Match([0,1,2,5],humans,rand)
  m.phase='live'
  return m
}
function advance(m,n,a={},b={}) {
  for(let i=0;i<n;i++)m.step(step,[{...idle,...a},{...idle,...b}])
}
test('Pass follows a moving teammate and transfers active control',()=>{
  const m=setup()
  advance(m,1,{pass:true})
  assert.equal(m.flight.kind,'pass')
  const x=m.players[1].x
  advance(m,30)
  assert.equal(m.owner,1)
  assert.equal(m.control[0],1)
  assert.ok(m.players[1].x>x)
  assert.ok(m.shotClock<12)
})
test('Defense can switch, steal and retain possession through the immunity window',()=>{
  const m=setup(2,()=>.01)
  advance(m,1,{}, {pass:true})
  assert.equal(m.control[1],3)
  advance(m,31)
  m.players[3].x=m.players[0].x+68
  m.players[3].y=m.players[0].y
  advance(m,1,{}, {shoot:true})
  assert.equal(m.owner,3)
  assert.equal(m.players[3].stats.steals,1)
  advance(m,1,{shoot:true})
  assert.equal(m.owner,3)
})
test('Dunks score two at both baskets and switch possession',()=>{
  for(const t of [0,1]){
    const m=setup()
    m.start(t)
    const p=m.players[2*t]
    p.x=rim(t).x+(t?94:-94);p.y=0
    const u=[{},{}];u[t].shoot=true
    advance(m,1,...u)
    assert.equal(m.flight.kind,'dunk')
    advance(m,40)
    assert.equal(m.score[t],2)
    assert.equal(p.stats.dunks,1)
    advance(m,80)
    assert.equal(m.offense,1-t)
  }
})
test('A late three released before the buzzer still counts',()=>{
  const m=setup()
  m.players[0].x=770
  m.players[0].y=-40
  m.time=.7
  advance(m,39,{shoot:true})
  advance(m,1)
  assert.equal(m.flight.perfect,true)
  advance(m,4)
  assert.equal(m.time,0)
  assert.equal(m.phase,'live')
  advance(m,180)
  assert.equal(m.phase,'over')
  assert.deepEqual(m.score,[3,0])
})
test('Shot-clock expiry even during a pass, plus tied overtime',()=>{
  const m=setup()
  m.shotClock=.03
  advance(m,1,{pass:true})
  advance(m,2)
  assert.equal(m.reason,'violation')
  advance(m,60)
  assert.equal(m.offense,1)
  m.time=.005
  advance(m,1)
  assert.ok(m.ot)
  assert.equal(m.time,15)
  assert.equal(m.phase,'ready')
})
test('Rebound resets the shot clock',()=>{
  const m=setup(2,()=>.99)
  advance(m,2,{shoot:true})
  advance(m,75)
  assert.equal(m.flight.kind,'loose')
  m.players[3].x=300 // leave the landing zone clear for the offensive rebound
  const p=m.players[0]
  p.x=m.flight.goal.x;p.y=m.flight.goal.y
  advance(m,38)
  assert.equal(m.owner,0)
  assert.ok(m.shotClock>11)
})
test('Seeded CPU games finish, preserve bounds and balance individual totals',()=>{
  const played=new Set()
  for(let seed=1;seed<=25;seed++){
    let s=seed
    const m=setup(0,()=>{s=s*16807%2147483647;return s/2147483647})
    for(let f=0;f<15000 && m.phase!=='over';f++){
      m.step(step)
      if(f%15!==0)continue
      assert.ok(m.owner!==-1||m.flight||m.phase!=='live')
      assert.ok(Number.isFinite(m.ball.h))
      for(const p of m.players){
        assert.ok(p.x>=93&&p.x<=1187&&Math.abs(p.y)<=264)
        assert.ok(p.energy>=0 && p.energy<=1)
      }
    }
    for(const e of m.events)played.add(e.type)
    assert.equal(m.phase,'over')
    assert.notEqual(...m.score)
    for(const t of [0,1])assert.equal(m.score[t],m.players[2*t].stats.points+m.players[2*t+1].stats.points)
  }
  for(const type of ['steal','pass','block','rebound','launch','perfect','score'])assert.ok(played.has(type))
})
