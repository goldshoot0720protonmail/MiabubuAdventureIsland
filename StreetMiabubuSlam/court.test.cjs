const test=require('node:test')
const assert=require('node:assert/strict')
const {Match,idle,rim}=require('./court')
const step=1/60
function setup(humans=2,rand=()=>0.55) {
  const m=new Match([0,1,2,5,3,4],humans,rand)
  m.phase='live'
  return m
}
function advance(m,n,a={},b={}) {
  for(let i=0;i<n;i++)m.step(step,[{...idle,...a},{...idle,...b}])
}
test('Pass follows a moving teammate and transfers active control',()=>{
  const m=setup()
  advance(m,1,{pass:true,y:-1})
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
  assert.equal(m.control[1],4)
  advance(m,31)
  m.players[4].x=m.players[0].x+68
  m.players[4].y=m.players[0].y
  advance(m,1,{}, {shoot:true})
  assert.equal(m.owner,4)
  assert.equal(m.players[4].stats.steals,1)
  advance(m,1,{shoot:true})
  assert.equal(m.owner,4)
})
test('Dunks score two at both baskets and switch possession',()=>{
  for(const t of [0,1]){
    const m=setup()
    m.start(t)
    const p=m.players[3*t]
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
  advance(m,1,{pass:true,y:-1})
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
  // Clear the lane for this test, including the third defender.
  for(const q of m.players.slice(1)) q.x=150+q.i*90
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
        assert.ok(p.h>=0)
        assert.ok(m.meter[p.team]>=0 && m.meter[p.team]<=100)
      }
    }
    for(const e of m.events)played.add(e.type)
    assert.equal(m.phase,'over')
    assert.notEqual(...m.score)
    for(const t of [0,1])assert.equal(m.score[t],m.players.filter(p=>p.team===t).reduce((total,p)=>total+p.stats.points,0))
  }
  for(const type of ['steal','pass','block','rebound','launch','perfect','score','super'])assert.ok(played.has(type))
})

test('The third player receives a down-court pass and the team gains energy',()=>{
  const m=setup()
  advance(m,1,{pass:true,y:1})
  assert.equal(m.flight.target,2)
  advance(m,30)
  assert.equal(m.owner,2)
  assert.equal(m.control[0],2)
  assert.equal(m.meter[0],9)
})
test('Defender cycles through all three positions',()=>{
  const m=setup()
  for(const i of [4,5,3]){
    advance(m,1,{}, {pass:true})
    assert.equal(m.control[1],i)
    advance(m,1)
  }
})
test('A super dunk consumes a full gauge, scores four and cannot be blocked',()=>{
  const m=setup()
  const p=m.players[0]
  p.x=rim(0).x-270
  p.y=0
  m.gain(0,110)
  advance(m,1,{shoot:true})
  assert.ok(m.flight.superDunk)
  assert.equal(m.meter[0],0)
  advance(m,58,{}, {shoot:true})
  assert.equal(p.stats.points,4)
  assert.equal(p.stats.dunks,1)
})
test('All ten teams apply their roster bonuses',()=>{
  const {teams,roster}=require('./court')
  assert.equal(teams.length,10)
  for(const t of teams) {
    const m=new Match([0,1,2,3,4,5],1,()=>.2,[t.id,(t.id+1)%10])
    for(const p of m.players.slice(0,3)){
      for(const skill of ['power','speed','shot']) assert.equal(p[skill],roster[p.id][skill]+t[skill])
    }
  }
})


test('Shots cannot start after the game clock reaches zero',()=>{
  const m=setup()
  m.score=[0,1]
  m.time=step
  m.players[0].charge=.65
  advance(m,1)
  assert.equal(m.phase,'over')
  assert.equal(m.flight,null)
  assert.deepEqual(m.score,[0,1])
})
test('Shot clock expires on the exact 720th live frame',()=>{
  const m=setup()
  m.safe=999
  advance(m,719)
  assert.equal(m.phase,'live')
  advance(m,1)
  assert.equal(m.reason,'violation')
})
test('Release feedback is early, perfect, then late at both baskets',()=>{
  for(const side of [0,1]) for(const [charge,expected] of [[.1,'early'],[.65,'perfect'],[1.05,'late']]){
    const m=setup()
    m.start(side)
    m.shoot(m.players[m.owner],charge)
    assert.equal(m.events.at(-1).type,expected)
    assert.equal(m.events.at(-1).i,3*side)
  }
})
test('The assist window is measured at release, not when the ball reaches the basket',()=>{
  for(const [elapsed,count] of [[2.99,1],[3.01,0]]){
    const m=setup()
    advance(m,1,{pass:true,y:1})
    advance(m,30)
    const p=m.players[m.owner]
    assert.equal(p.i,2)
    m.clock=m.lastPass.at+elapsed
    p.x=765
    p.y=0
    m.attach(p)
    m.shoot(p,.65)
    advance(m,58)
    assert.equal(m.score[0],3)
    assert.equal(m.players[0].stats.assists,count)
    assert.equal(m.players[2].stats.assists,0)
  }
})
test('A rebound clears the assist and credits only the player who secures it',()=>{
  const m=setup()
  advance(m,1,{pass:true,y:-1})
  advance(m,30)
  assert.equal(m.lastPass.passer,0)
  m.rebound(m.ball,0,false)
  m.flight.t=m.flight.duration
  m.flight.goal={x:m.players[2].x,y:m.players[2].y,h:16}
  m.moveBall(step)
  assert.equal(m.owner,2)
  assert.equal(m.players[2].stats.boards,1)
  assert.equal(m.lastPass,null)
  assert.equal(m.players.reduce((n,p)=>n+p.stats.boards,0),1)
})
