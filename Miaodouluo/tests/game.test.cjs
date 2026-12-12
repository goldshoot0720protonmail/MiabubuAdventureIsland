const test = require('node:test')
const assert = require('node:assert/strict')
const { Game, stages, W, centerY } = require('../game.js')

test('八個方向都能瞄準，站在地面按下會蹲低', () => {
  for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) {
    if (!x && !y) continue
    const g = new Game(0,[0])
    g.step([{jump:true, shoot:true, left:x<0, right:x>0, up:y<0, down:y>0}])
    const [shot] = g.friendly
    const len = Math.hypot(x,y)
    assert.ok(Math.abs(shot.vx/6.1 - x/len) < 1e-6)
    assert.ok(Math.abs(shot.vy/6.1 - y/len) < 1e-6)
  }
  const g = new Game(0,[0])
  g.step([{down:true,shoot:true}])
  assert.ok(g.players[0].duck)
  assert.equal(g.friendly[0].vy,0)
})

test('跳躍要放開才能再跳，空中只有一次追加機會', () => {
  let jumps = 0
  const g = new Game(0,[3],0,event => {if(event==='jump') jumps++})
  const p=g.players[0]
  for(let i=0;i<10;i++) g.step([{jump:true}])
  assert.equal(jumps,1)
  g.step([{}])
  g.step([{jump:true}])
  assert.equal(jumps,2)
  g.step([{}])
  g.step([{jump:true}])
  assert.equal(jumps,2)
  for(let i=0;i<60;i++) g.step([{}])
  assert.ok(p.ground)
  g.step([{jump:true}])
  assert.equal(jumps,3)
})

test('補給限領一次，體力有上限，護盾會抵消一次碰撞', () => {
  const g=new Game(2,[2])
  const p=g.players[0]
  p.hp=4
  p.inv=0
  g.items=['+','D','S'].map(kind=>({kind,x:p.x,y:centerY(p)}))
  g.step([{}])
  g.step([{shoot:true}])
  assert.equal(g.score,300)
  assert.equal(p.hp,5)
  assert.equal(p.gun,'S')
  assert.equal(g.friendly.length,3)
  assert.ok(p.shield>0)
  g.damage(p)
  assert.equal(p.shield,0)
  assert.equal(p.hp,5)
  g.damage(p)
  assert.equal(p.hp,5)
  p.inv=0
  g.damage(p)
  assert.equal(p.hp,4)
})

test('穿透光束對走過的每個目標只計傷一次', () => {
  const g=new Game(0,[0])
  const p=g.players[0]
  p.gun='L'
  const target=x=>({x,y:centerY(p),r:14,hp:5})
  g.enemies=[target(100),target(144)]
  g.move(p,{shoot:true})
  for(let i=0;i<14;i++)g.projectiles()
  assert.deepEqual(g.enemies.map(e=>e.hp),[2,2])
})

test('各關的落穴重生點都在畫面內的地面上', () => {
  stages.forEach((_,id)=>{
    const g=new Game(id,[4])
    const ground=g.tiles.filter(t=>t.y===202)
    for(let cam=0;cam<=g.length;cam+=5){
      g.cam=cam
      const x=g.safe(cam+92)
      assert.ok(x>=cam+10 && x<cam+W)
      assert.ok(ground.some(t=>x>=t.x && x<=t.x+t.w))
    }
    const p=g.players[0]
    g.cam=0
    p.x=ground[0].w+24
    p.y=265
    p.vy=6
    g.step([{}])
    assert.equal(p.hp,4)
    assert.equal(p.y,202)
    assert.ok(p.ground)
  })
})

test('雙人共用鏡頭，只有落後畫面的隊員才會跟上', () => {
  const g=new Game(0,[4,5])
  const [one,two]=g.players
  for(let i=0;i<40;i++)g.step([{left:true},{}])
  assert.equal(one.x,12)
  const start=one.x
  for(let i=0;i<48;i++)g.step([{}, {right:true}])
  assert.ok(g.cam>0 && one.x>start && one.x>g.cam)
  one.hp=1
  g.damage(one,true)
  assert.equal(g.mode,'play')
  const x=two.x
  g.step([{}, {right:true}])
  assert.ok(two.x>x)
  two.hp=1
  g.damage(two,true)
  assert.equal(g.mode,'lost')
})

test('暫停期間角色、計時與關卡狀態保持不變', () => {
  const g=new Game(1,[1])
  g.step([{jump:true,shoot:true}])
  g.mode='pause'
  const snapshot=JSON.stringify(g)
  for(let i=0;i<30;i++)g.step([{right:true,shoot:true}])
  assert.equal(JSON.stringify(g),snapshot)
})

test('頭目戰重試會還原存檔分數、隊員與補給', () => {
  const g=new Game(1,[5,3],2700)
  for(const p of g.players)p.x=g.length+156
  g.cam=g.length-1
  g.step([{},{}])
  assert.equal(g.save.x,g.length)
  g.score+=200
  const retry = new Game(g.id,g.players.map(p=>p.id),g.save.score,undefined,g.save.x)
  retry.step([{},{}])
  assert.equal(retry.score,2700)
  assert.deepEqual(retry.players.map(p=>p.hp),[5,5])
  assert.deepEqual(retry.items.map(i=>i.kind),['S','L'])
  assert.equal(retry.boss.hp,retry.boss.max)
})

// Simulate only normal controls through a complete run, including retries.
for (const ids of [[0],[0,1]]) {
  test(ids.length+' 人模式可以從第一關打到最終結局',()=>{
    let score=0
    for (const [id,level] of stages.entries()) {
      let g=new Game(id,ids,score)
      for (let frame=0;frame<6500 && g.mode==='play';frame++){
        const input=g.boss?{shoot:true,jump:g.tick%50<19}:{right:true,shoot:true,jump:g.tick%58<32}
        g.step(ids.map(()=>input))
        if (g.mode==='lost') g=new Game(id,ids,g.save.score,undefined,g.save.x)
      }
      assert.equal(g.mode,id===stages.length-1?'victory':'clear',level.name)
      assert.equal(g.boss.hp,0)
      assert.ok(g.score>=score+1800)
      score=g.score
    }
  })
}
