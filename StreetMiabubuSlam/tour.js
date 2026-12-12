'use strict'

// Store the next playable round, not the transient physics of a live game.
const Tour=(()=>{
  const key='street-miabubu-slam.tour.v1'
  const game=typeof module==='undefined' ? Slam : require('./court')
  const rounds=game.teams.length-1
  const permutation=(list,n)=>Array.isArray(list) && list.length===n &&
    new Set(list).size===n && list.every(i=>Number.isInteger(i)&&i>=0&&i<n)

  function valid(save) {
    return !!save && permutation(save.players,game.roster.length) &&
      Array.isArray(save.opponents) && permutation([save.team,...save.opponents],rounds+1) &&
      Number.isInteger(save.round) && save.round>=0 && save.round<rounds &&
      Number.isInteger(save.venue) && !!game.venues[save.venue]
  }
  function create(sides,picks,venue) {
    const [team,first]=sides
    const rest=game.teams.map(t=>t.id).filter(i=>!sides.includes(i))
    const save={team,opponents:[first,...rest],players:[...picks],venue,round:0}
    if(!valid(save))throw Error('隊伍或球場設定不完整')
    return save
  }
  function advance(save) {
    if(save.round===rounds-1)return null
    return {...save,round:save.round+1}
  }
  function open(storage) {
    let current=null, persistent=false
    try {
      storage=storage || window.localStorage
      persistent=true
      const stored=JSON.parse(storage.getItem(key))
      if(valid(stored))current=stored
    } catch { /* Invalid records are replaced when the next cup starts. */ }
    return {
      get current(){return current},
      get persistent(){return persistent},
      write(save){
        if(save!==null&&!valid(save))throw Error('巡迴進度格式錯誤')
        current=save
        try {
          if(save)storage.setItem(key,JSON.stringify(save))
          else storage.removeItem(key)
          persistent=true
        } catch {persistent=false}
      }
    }
  }
  return {create,advance,open,rounds}
})()
if(typeof module!=='undefined')module.exports=Tour
