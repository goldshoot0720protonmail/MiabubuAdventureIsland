// Match coordinates are normalized to half the width and height of the strike zone.
const Miao = (() => {
  const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
  const players=[
    ['喵布布','強打',10,7,8], ['小鯨','控球',7,8,10], ['企鵝妹','巧打',6,10,9],
    ['阿哲','速球',8,7,10], ['小宇','長打',9,8,8], ['小白','全能',8,9,8]
  ].map(([name,role,power,contact,pitch],id)=>({name,role,power,contact,pitch,id}))
  const teams=['烈焰隊','極光隊']
  const types=[
    {name:'四縫線',speed:149,time:.68,curve:0,drop:.05},
    {name:'滑球',speed:133,time:.81,curve:.84,drop:.25},
    {name:'指叉球',speed:124,time:.91,curve:-.15,drop:.93}
  ]
  const norm=v=>Math.hypot(v.x,v.y)
  const inside=v=>Math.abs(v.x)<=1 && Math.abs(v.y)<=1
  const baseNames=['','一壘安打','二壘安打','三壘安打','全壘打']
  class Game {
    constructor(ids=[0,1,2,3,4,5],innings=1,humans=1,random=Math.random){
      this.ids=ids.slice()
      this.innings=innings
      this.humans=humans
      this.rng=random
      this.half=0
      this.scores=[0,0]
      this.hits=[0,0]
      this.homers=[0,0]
      this.ks=[0,0]
      this.meter=[0,0]
      this.line=[[],[]]
      this.turn=[0,0]
      this.events=[]
      this.tick=0
      this.serial=0
      this.beginHalf()
    }
    get offense(){return this.half%2}
    get defense(){return 1-this.offense}
    get inning(){return 1+Math.floor(this.half/2)}
    get batter(){return players[this.ids[3*this.offense+this.turn[this.offense]%3]]}
    get pitcher(){return players[this.ids[3*this.defense+(this.inning-1)%3]]}
    get charged(){return this.meter[this.offense]>=3}
    get vsCPU(){return this.humans===1}
    cpu(side){return side>=this.humans}
    emit(type){this.events.push(type)}
    enter(phase){this.phase=phase;this.age=0}
    beginHalf(){
      this.outs=0
      this.strikes=this.balls=0
      this.bases=[null,null,null]
      if(this.inning>this.innings)this.bases[1]=this.ids[3*this.offense+(this.turn[this.offense]+2)%3]
      this.line[this.offense].push(0)
      this.pick=0
      this.clearPitch()
      this.enter('switch')
      this.emit('switch')
    }
    clearPitch(){
      this.pitch=null
      this.swing=null
      this.hit=null
      this.result=null
      this.aim={x:0,y:0}
      this.target={x:0,y:0}
      this.strong=false
    }
    prepare(){
      this.clearPitch()
      this.enter('ready')
      this.pick=this.cpu(this.defense)?Math.floor(this.rng()*3):this.pick??0
      this.autoDelay=.88+this.rng()*.48
    }
    // A keyboard or pointer moves just the side which is taking an action.
    steer(team,x,y,absolute=false){
      const pitching=team===this.defense
      if((pitching&&this.phase!=='ready')||(!pitching&&!['wind','flight','ready'].includes(this.phase)))return
      if(this.cpu(team))return
      const pos=pitching?this.target:this.aim
      const max=pitching?1.46:1.35
      pos.x=clamp((absolute?0:pos.x)+x,-max,max)
      pos.y=clamp((absolute?0:pos.y)+y,-max,max)
    }
    option(team){
      if(this.cpu(team))return
      if(team===this.defense && this.phase==='ready')this.pick=(this.pick+1)%3
      else if(team===this.offense && ['ready','wind','flight'].includes(this.phase)&& !this.swing)this.strong=!this.strong
      else return
      this.emit('click')
    }
    action(team){
      if(this.cpu(team))return
      if(this.phase==='ready' && team===this.defense)this.throwBall()
      else if(this.phase==='flight' && team===this.offense)this.swingBat()
      else if(this.phase==='field'&& team===this.defense && this.hit.chance && this.hit.attempt==null)this.fieldAction()
    }
    throwBall(){
      if(this.phase!=='ready')return
      const kind=types[this.pick],skill=this.pitcher.pitch
      const noise=()=>((this.rng()-.5)*(12-skill)*.09)
      if(this.cpu(this.defense)){
        const wide=this.rng()<.24
        this.target={x:(this.rng()-.5)*1.7,y:(this.rng()-.5)*1.7}
        if(wide)this.target[this.rng()<.5?'x':'y']=(this.rng()<.5?-1:1)*(1.17+this.rng()*.24)
      }
      const x=this.target.x+noise(),y=this.target.y+noise()
      this.pitch={...kind,x,y,time:kind.time+(9-skill)*.017,speed:kind.speed+(skill-8)*2+Math.round(noise()*20)}
      this.serial++
      if(this.cpu(this.offense)){
        const miss=(this.rng()-.5)*(this.pick===0 ? .445 : .475)
        const edge=Math.max(0,Math.abs(x)-.66,Math.abs(y)-.66)
        const swings=this.rng()<(inside(this.pitch)?.87:.22)
        this.autoSwing=swings?this.pitch.time+miss-.044:Infinity
        this.strong=this.rng()<.28
        this.aim={x:x*.78+(this.rng()-.5)*(.7+edge),y:y*.78+(this.rng()-.5)*(.7+edge)}
      }
      this.enter('wind')
      this.emit('wind')
    }
    swingBat(){
      if(this.swing || this.phase!=='flight')return
      const dx=this.aim.x-this.pitch.x,dy=this.aim.y-this.pitch.y
      const delta=this.age-this.pitch.time+.05
      this.swing={delta,offset:Math.hypot(dx,dy),dy,at:this.age}
      this.emit('swing')
    }
    window(){
      return (this.strong ? .114 : .169)+(this.batter.contact-7)*.004+(this.charged ? .027 : 0)
    }
    decide(){
      const sw=this.swing
      if(!sw){
        if(inside(this.pitch))this.strike('看球好球')
        else if(++this.balls===4)this.advance(1,true)
        else this.report('壞球','BALL',false)
        return
      }
      const power=this.strong,boost=this.charged
      const time=Math.abs(sw.delta),accuracy=sw.offset
      const win=this.window()
      const reach=(power?.99:1.36)+this.batter.contact*.029+(boost?.24:0)
      if(time>win || accuracy>reach){
        this.strike(time>win?(sw.delta<0?'揮棒太早':'揮棒太晚'):'偏離球心')
        return
      }
      const q=1-.54*(time/win)-.46*(accuracy/reach)
      const angle=sw.delta/win*48+(this.rng()-.5)*17
      if(Math.abs(angle)>45||q<.28){
        this.strikes=Math.min(2,this.strikes+1)
        this.report('界外球','FOUL',false)
        return
      }
      const strength=q*.82+(power?.10:0)+(boost?.19:0)+.018*(this.batter.power-7)+(this.rng()-.5)*.115
      const distance=clamp(Math.round(22+strength*108),36,157)
      const wall=119-Math.abs(angle)*.36
      const homeRun=distance>wall
      const low=sw.dy<-.44 && !homeRun
      const near=distance>65 && distance<=wall && this.rng()<(q>.77?.23:.52)
      const weak=distance<75 && !near && this.rng()<.76
      const value=homeRun?4:distance>108 && Math.abs(angle)>20?3:distance>93?2:1
      this.hit={angle,distance,wall,value,low,boost,batter:this.batter.id,
        chance:near,out:weak,attempt:null,span:homeRun?2.4:1.85,
        runners:this.bases.slice(),perfect:q>.86}
      if(boost)this.meter[this.offense]=0
      else this.charge(this.offense,1)
      this.enter('field')
      this.emit(homeRun?'smash':'contact')
    }
    charge(team,n){this.meter[team]=Math.min(3,this.meter[team]+n)}
    fieldAction(){
      const h=this.hit
      h.attempt=this.age/h.span
      h.out=Math.abs(h.attempt-.68)<=.112
      this.emit(h.out?'catch':'miss')
    }
    finishHit(){
      const h=this.hit
      if(h.out){
        this.outs++
        this.charge(this.defense,1)
        this.report(h.low?'滾地出局':'飛球接殺','OUT',true)
      } else this.advance(h.value)
    }
    advance(n,walk=false){
      let runs=0
      const b=this.bases
      if(walk){
        let carry=this.batter.id
        for(let k=0;k<3 && carry!=null;k++)[carry,b[k]]=[b[k],carry]
        if(carry!=null)runs++
      }else{
        this.hits[this.offense]++
        if(n===4)this.homers[this.offense]++
        for(let i=2;i>=-1;i--){
          const id=i<0?this.batter.id:b[i]
          if(i>=0)b[i]=null
          if(id==null)continue
          if(i+n>=3)runs++
          else b[i+n]=id
        }
      }
      this.scores[this.offense]+=runs
      this.line[this.offense][this.inning-1]+=runs
      this.report(walk?'四壞保送':n===4&&runs===4?'滿貫全壘打':baseNames[n],
        walk?'WALK':['','SINGLE','DOUBLE','TRIPLE','HOME RUN'][n],true,runs)
    }
    strike(why){
      if(++this.strikes===3){
        this.outs++
        this.ks[this.defense]++
        this.charge(this.defense,1)
        this.report('三振出局','STRIKEOUT',true,0,why)
      } else this.report('好球','STRIKE',false,0,why)
    }
    report(title,en,done,runs=0,hint=''){
      this.result={title,en,done,runs,hint}
      this.enter('result')
      this.emit(runs?'run':en==='STRIKEOUT'||en==='OUT'?'out':en==='STRIKE'?'strike':'call')
    }
    finishPlay(){
      if(this.result.done){
        this.turn[this.offense]++
        this.strikes=this.balls=0
      }
      const [away,home]=this.scores
      const last=this.inning>=this.innings
      if(last&&home>away&&(this.offense===1||this.outs>=3))return this.end()
      if(this.outs>=3){
        if(last&&this.offense===1&&(home!==away||this.inning>=this.innings+2))return this.end()
        this.half++
        this.beginHalf()
      }else this.prepare()
    }
    end(){this.enter('over');this.emit('end')}
    step(dt){
      if(this.phase==='over')return
      this.age+=dt
      this.tick+=dt
      switch(this.phase){
        case 'switch': if(this.age>=1.45)this.prepare();break
        case 'ready':
          if(this.cpu(this.defense)&&this.age>=this.autoDelay)this.throwBall()
          break
        case 'wind':
          if(this.age>=.58){this.enter('flight');this.emit('pitch')}
          break
        case 'flight':
          if(this.cpu(this.offense)&&this.age>=this.autoSwing)this.swingBat()
          // Freeze the ball at the plate for a late swing rather than letting it travel through the batter.
          if(this.age>=this.pitch.time+(this.swing && this.swing.delta<=.08 ? .045 : .169))this.decide()
          break
        case 'field':
          if(this.hit.chance&&this.hit.attempt==null&&this.cpu(this.defense)&&this.age>=.68*this.hit.span){
            if(this.rng()<.63)this.fieldAction()
            else this.hit.attempt=.97
          }
          if(this.age>=this.hit.span)this.finishHit()
          break
        case 'result':
          if(this.age>=(this.result.runs?1.65:this.result.done?1.26:.93))this.finishPlay()
          break
      }
    }
  }
  return {Game,players,teams,types,clamp,inside,norm}
})()
if(typeof module!=='undefined')module.exports=Miao
