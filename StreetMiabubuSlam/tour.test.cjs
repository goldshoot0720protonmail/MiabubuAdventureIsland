const test=require('node:test')
const assert=require('node:assert/strict')
const Tour=require('./tour')
const initial=()=>Tour.create([6,2],[4,2,0,5,1,3],1)
function memory(){
  const entries=new Map()
  return {
    getItem:key=>entries.get(key)??null,
    setItem:(key,value)=>entries.set(key,value),
    removeItem:key=>entries.delete(key)
  }
}
test('Reloading between all nine rounds keeps the opponent, venue and lineup',()=>{
  const storage=memory()
  const original=initial()
  const save=Tour.open(storage)
  save.write(original)
  const faced=[]
  for(let i=0;i<Tour.rounds;i++){
    const loaded=Tour.open(storage).current
    assert.deepEqual(loaded,{...original,round:i})
    faced.push(loaded.opponents[loaded.round])
    save.write(Tour.advance(loaded))
  }
  assert.equal(faced[0],2)
  assert.ok(!faced.includes(original.team))
  assert.equal(new Set(faced).size,9)
  assert.equal(Tour.open(storage).current,null)
})
test('A damaged or outdated tour cannot supply arbitrary roster or nation IDs',()=>{
  for(const bad of ['?',null,'{}',...[
    {venue:2},{round:9},{round:-1},{round:'1'},{opponents:[1,1,1,1,1,1,1,1,1]},
    {players:[0,1,2,3,4,50]},{team:2},{team:900}
  ].map(edit=>JSON.stringify({...initial(),...edit}))]){
    assert.equal(Tour.open({getItem:()=>bad}).current,null)
  }
})
test('Blocked storage still supports continuing a tour in memory',()=>{
  const restricted={getItem(){throw Error('Denied')},setItem(){throw Error('Denied')}}
  const save=Tour.open(restricted)
  save.write(initial())
  assert.equal(save.persistent,false)
  assert.deepEqual(save.current,initial())
  save.write(null)
  assert.equal(save.current,null)
})
