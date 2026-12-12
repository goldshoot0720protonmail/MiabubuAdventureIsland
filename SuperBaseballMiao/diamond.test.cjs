const test=require('node:test'), assert=require('node:assert/strict')
const {Game}=require('./diamond')
function match(){
  const m=new Game(undefined,1,2,()=>.5)
  m.prepare()
  return m
}
function play(m,action){
  m.action(m.defense)
  for(let i=0;i<420&&m.phase!=='result';i++){
    action?.(m);m.step(1/60)
  }
  assert.equal(m.phase,'result')
  const r=m.result
  m.finishPlay()
  return r
}
test('Switch sides after nine called strikes and record three strikeouts',()=>{
  const m=match()
  for(let i=0;i<9;i++)play(m)
  assert.equal(m.half,1)
  assert.equal(m.outs,0)
  assert.equal(m.ks[1],3)
  assert.equal(m.turn[0],3)
  assert.equal(m.phase,'switch')
  assert.deepEqual(m.aim,{x:0,y:0})
})
test('Four balls force only occupied, connected bases',()=>{
  const m=match()
  m.bases=[null,1,2]
  for(let i=0;i<4;i++){m.steer(1,1.4,.5,true);play(m)}
  assert.deepEqual(m.bases,[0,1,2])
  assert.equal(m.hits[0],0)
  for(let i=0;i<4;i++){m.steer(1,1.4,.5,true);play(m)}
  assert.equal(m.scores[0],1)
  assert.equal(m.turn[0],2)
})
test('Correctly timed power swing drives in four and uses charge',()=>{
  const m=match()
  m.meter[0]=3
  m.bases=[2,1,0]
  m.option(0)
  const r=play(m,g=>{if(g.phase==='flight'&&g.age>=g.pitch.time-.05)g.action(0)})
  assert.equal(r.en,'HOME RUN')
  assert.equal(r.runs,4)
  assert.deepEqual(m.bases,[null,null,null])
  assert.equal(m.meter[0],0)
  assert.equal(m.homers[0],1)
})
test('A two-strike foul stays alive. An early miss then strikes out',()=>{
  const m=match()
  m.strikes=2
  m.throwBall()
  m.swing={delta:.165,offset:.1,dy:0}
  m.decide()
  assert.equal(m.result.en,'FOUL')
  m.finishPlay()
  assert.equal(m.strikes,2)
  const r=play(m,g=>g.action(0))
  assert.equal(r.en,'STRIKEOUT')
  assert.equal(m.outs,1)
})
test('Pitcher chooses pitch type and target. Batter cannot launch a pitch',()=>{
  const m=match()
  m.action(0);assert.equal(m.phase,'ready')
  m.option(1);m.option(1);m.steer(1,-.7,.8,true)
  m.action(1)
  assert.equal(m.pitch.name,'指叉球')
  assert.equal(m.pitch.x,-.7)
  assert.equal(m.pitch.y,.8)
})
test('One timed fielding chance, no retries or forced runner advances on outs',()=>{
  for(const caught of [true,false]){
    const m=match()
    m.bases=[2,null,null]
    m.enter('field')
    m.hit={out:false,span:1.85,chance:true,value:2,attempt:null}
    m.age=m.hit.span*(caught?.67:.41)
    m.action(m.defense)
    m.age=.68*m.hit.span
    m.action(m.defense)
    m.finishHit()
    assert.equal(m.outs,caught?1:0)
    assert.deepEqual(m.bases,caught?[2,null,null]:[null,0,2])
  }
})
test('Skip an unnecessary bottom half, walk off on a lead and start extras with a runner',()=>{
  const m=match()
  m.scores[1]=1;m.outs=3;m.report('飛球接殺','OUT',true);m.finishPlay()
  assert.equal(m.phase,'over')
  const x=match()
  x.half=1;x.beginHalf();x.outs=3;x.report('飛球接殺','OUT',true);x.finishPlay()
  assert.equal(x.inning,2)
  assert.ok(x.bases[1]!=null)
  x.half=3;x.beginHalf();x.advance(2);x.finishPlay()
  assert.equal(x.phase,'over')
  assert.deepEqual(x.scores,[0,1])
})
test('120 complete seeded CPU games with matching inning totals and finite positions',()=>{
  const all=new Set()
  for(let i=1;i<=120;i++){
    let seed=i*35087
    const m=new Game(undefined,i%2?1:3,0,()=>{seed=seed*16807%2147483647;return seed/2147483647})
    for(let n=0;n<90000&&m.phase!=='over';n++){
      m.step(1/60)
      if(m.age===0&&m.phase==='result')all.add(m.result.en)
    }
    assert.equal(m.phase,'over')
    assert.ok(m.inning<=m.innings+2)
    assert.deepEqual(m.scores,m.line.map(row=>row.reduce((n,v)=>n+v,0)))
    assert.ok(m.bases.every(id=>id==null||Number.isInteger(id)&&id>=0&&id<=5))
  }
  for(const k of ['OUT','STRIKEOUT','WALK','HOME RUN','SINGLE','DOUBLE','TRIPLE','FOUL'])assert.ok(all.has(k),k)
})
