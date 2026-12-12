// World units are floor coordinates (x, y) and height above the floor (h).
'use strict'
// Adapted from the local project's basketball simulation. Each side has
// three independently controlled positions and a shared power gauge.
const Slam = (() => {
  const roster = [
    ['喵布布', '飛天扣將', 8, 7, 10, '#ff8c28'],
    ['小鯨', '外線射手', 7, 10, 6, '#478dff'],
    ['企鵝妹', '閃電後衛', 10, 8, 5, '#ff649d'],
    ['阿哲', '禁區鐵壁', 6, 7, 10, '#f59c6d'],
    ['小宇', '快攻好手', 9, 8, 7, '#a481ff'],
    ['小白', '全能前鋒', 8, 8, 8, '#26dab5']
  ].map(([name, role, speed, shot, power, color], id) => ({id, name, role, speed, shot, power, color}))
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
  const dist = (p, q) => Math.hypot(p.x-q.x, p.y-q.y)
  const dir = team => team === 0 ? 1 : -1
  const rim = team => ({ x:640+dir(team)*503, y:0, h:182 })
  const arc=338, limit=12, releaseTime=.65, assistWindow=3
  const rims=[rim(0),rim(1)]
  const countdown=(time,dt)=>time-dt<1e-8 ? 0 : time-dt
  // Frequent queries use stable rosters. Scan once, keeping roster order on ties.
  function nearest(list,point,grounded=false) {
    let best=null, bestDist=Infinity
    for(const p of list) {
      if(grounded && p.h>=30) continue
      const d=(p.x-point.x)**2+(p.y-point.y)**2
      if(d<bestDist) { best=p; bestDist=d }
    }
    return best
  }
  const teams=[
    ['台灣','TWN','🇹🇼','三分神射',0,3,0],
    ['美國','USA','🇺🇸','空中霸主',0,0,3],
    ['日本','JPN','🇯🇵','高速外線',2,1,0],
    ['韓國','KOR','🇰🇷','快速傳切',1,2,0],
    ['法國','FRA','🇫🇷','內外兼修',0,2,1],
    ['巴西','BRA','🇧🇷','極速快攻',3,0,0],
    ['德國','GER','🇩🇪','籃板高牆',0,1,2],
    ['加拿大','CAN','🇨🇦','全能攻守',1,1,1],
    ['澳洲','AUS','🇦🇺','強力突破',1,0,2],
    ['西班牙','ESP','🇪🇸','閃電切入',2,0,1]
  ].map(([name,code,flag,style,speed,shot,power],id)=>({id,name,code,flag,style,speed,shot,power}))
  const venues=['晴海堤岸','台北天台']
  const cycle=i=>3*Math.floor(i/3)+(i+1)%3
  const mix = (a, b, t) => a + (b-a)*t
  const jump = t => 4*t*(1-t)
  const idle = Object.freeze({x:0, y:0, shoot:false, pass:false, boost:false})

  class Match {
    constructor(ids, humans=1, random=Math.random, nations=[0,1], venue=0) {
      if(ids.length!==6 || new Set(ids).size!==6 || !ids.every(i=>roster[i])) throw Error("選好六位不同球員才能開賽")
      this.nations=nations.map(i=>teams[i])
      this.venue=venue
      this.meter=[0,0]
      this.rng = random
      this.humans = humans
      this.players = ids.map((id,i) => ({
        ...roster[id], i, team:Math.floor(i/3), energy:1, face:dir(Math.floor(i/3)),
        step:0, jump:0, reach:0, lock:0, charge:0, vx:0, vy:0,
        stats:{points:0, assists:0, boards:0, steals:0, blocks:0, dunks:0, threes:0}
      }))
      for(const p of this.players){
        const t=this.nations[p.team]
        p.speed+=t.speed
        p.shot+=t.shot
        p.power+=t.power
      }
      this.squads=[this.players.slice(0,3),this.players.slice(3)]
      this.time=90
      this.score=[0,0]
      this.clock=0
      this.ot=false
      this.events=[]
      this.last=[idle,idle]
      this.start(0)
      this.wait=2.2
      this.phase='ready'
    }
    emit(type, info={}) { this.events.push({type,...info}) }
    start(team) {
      this.phase='live'
      this.control=[0,3]
      this.flight=null
      this.ball={}
      this.players.forEach(p=>{
        p.x=640-dir(p.team)*[145,245,228][p.i%3]
        p.y=[0,-181,181][p.i%3]
        p.face=dir(p.team)
        p.h=p.jump=p.reach=p.lock=p.charge=p.vx=p.vy=0
        p.sprint=false
        p.energy=1
      })
      this.give(this.players[3*team], true)
    }
    give(p, reset=false) {
      if(reset || p.team!==this.offense) {
        this.passes=0
        this.lastPass=null
        this.shotClock=limit
      }
      this.offense=p.team
      this.control[p.team]=p.i
      this.owner=p.i
      this.flight=null
      this.held=0
      this.aim=this.rng()
      this.plan=this.rng()
      this.contest=this.rng()
      this.safe=0.45
      this.dribble=0
      this.players.forEach(q=>q.charge=0)
      this.attach(p)
    }
    attach(p) {
      const lift=p.charge ? 83+Math.min(1,p.charge*4)*36 : 17+57*Math.abs(Math.cos(this.dribble))
      this.ball.x=p.x+40*p.face
      this.ball.y=p.y
      this.ball.h=p.h+lift
    }
    end() {
      if(this.score[0]===this.score[1]) {
        this.ot=true
        this.time=15
        this.start(1-this.offense)
        this.phase='ready'
        this.wait=2
        this.emit('overtime')
      } else {
        this.phase='over'
        this.emit('end')
      }
    }
    breakPlay(team, why) {
      this.phase='break'
      this.wait=why==='score' ? 1.25 : 0.95
      this.next=team
      this.reason=why
      this.owner=-1
      this.flight=null
      this.players.forEach(p=>{p.charge=0; p.sprint=false})
      this.emit(why, {team:1-team})
    }
    gain(team,n) {
      const previous=this.meter[team]
      this.meter[team]=Math.min(100,previous+n)
      if(previous<100&&this.meter[team]===100) this.emit('hot',{team})
    }
    superReady(p) {return this.meter[p.team]===100 && dist(p,rim(p.team))<=arc}
    isDunk(p) { return this.superReady(p) || (dist(p,rim(p.team))<=78+p.power*6 && p.energy>0.06) }
    zone(p) { return 0.075+0.008*p.shot }
    receiver(p,input=idle) {
      const directed=Math.hypot(input.x,input.y)>.18
      const opponents=this.squads[1-p.team]
      let target=null, best=-Infinity
      for(const q of this.squads[p.team]){
        if(q===p) continue
        const rating=directed
          ? ((q.x-p.x)*input.x+(q.y-p.y)*input.y)/Math.max(1,dist(q,p))
          : Math.min(dist(nearest(opponents,q),q),230)-dist(q,rims[q.team])*.42
        if(rating>best){target=q;best=rating}
      }
      return target
    }
    pass(p,input=idle) {
      const q=this.receiver(p,input)
      this.flight={kind:'pass',passer:p.i,from:{...this.ball},target:q.i,t:0,duration:0.12+dist(p,q)/1500}
      this.owner=-1
      p.charge=0
      p.face=Math.sign(q.x-p.x)||p.face
      this.passes++
      this.emit('pass')
    }
    shoot(p, charge) {
      const goal=rim(p.team), d=dist(p,goal)
      const dunk=this.isDunk(p), superDunk=this.superReady(p)
      if(superDunk) this.meter[p.team]=0
      const perfect=!dunk && Math.abs(charge-releaseTime)<=this.zone(p)
      const timing=perfect?'perfect':charge<releaseTime?'early':'late'
      const close=this.players.filter(q=>q.team!==p.team && dist(q,p)<112)
      const contest=close.some(q=>q.jump>0.12) ? 0.38 : close.length*0.08
      const quality=clamp(1-Math.abs(charge-releaseTime)*1.6,0,1)
      const long=Math.max(0,(d-450)/480)
      let chance=(d>arc ? 0.04 : 0.31)+0.032*p.shot+0.39*quality-contest-long
      if(perfect) chance=1-Math.max(0,contest-0.2)-long*0.7
      if(dunk) chance=1-Math.max(0,contest-0.2)
      const made=superDunk || this.rng()<clamp(chance,0.02,1)
      p.face=dir(p.team)
      p.charge=0
      p.jump=dunk ? 0 : 0.58
      this.owner=-1
      this.flight={kind:dunk?'dunk':'shot',t:0,goal,from:{...this.ball},origin:{x:p.x,y:p.y},
        shooter:p.i,duration:superDunk ? .84 : dunk ? .59 : .54+d/1120,
        points:superDunk?4:d>arc?3:2,made,perfect,superDunk,
        assist:this.lastPass && this.clock-this.lastPass.at<=assistWindow ? this.lastPass.passer : null}
      this.emit(superDunk?'super':dunk?'launch':timing,{i:p.i})
    }
    defend(p) {
      if(p.lock>0 || p.h>0) return
      const q=this.players[this.owner]
      p.lock=0.74
      p.reach=0.24
      if(q && q.team!==p.team && q.charge===0 && q.h<20 && dist(q,p)<99) {
        if(this.safe<=0 && this.rng()<(0.38+p.speed*0.035-(q.sprint?0.16:0))) {
          this.give(p)
          p.stats.steals++
          this.gain(p.team,24)
          this.emit('steal',{i:p.i})
        } else this.emit('swipe')
      } else {
        p.jump=0.63
        this.emit('jump')
      }
    }
    rebound(goal, team, blocked) {
      const to={x:clamp(goal.x-dir(team)*(80+this.rng()*142),100,1180),
        y:clamp(goal.y+this.rng()*260-130,-258,258),h:16}
      this.flight={kind:'loose',from:{...this.ball},goal:to,t:0,duration:0.67}
      this.shotClock=limit
      if(!blocked) {this.emit('miss'); this.gain(team,12)}
    }
    moveBall(dt) {
      const f=this.flight
      f.t+=dt
      const t=Math.min(1,f.t/f.duration)
      const receiver=this.players[f.target], p=this.players[f.shooter]
      const to=receiver || f.goal
      const b=this.ball
      const arcHeight={pass:38,shot:138,dunk:f.superDunk?133:72,loose:48}[f.kind]
      b.x=mix(f.from.x,to.x,t)
      b.y=mix(f.from.y,to.y,t)
      b.h=mix(f.from.h,receiver?78:to.h,t)+jump(t)*arcHeight
      if(f.kind==='dunk') {
        p.x=mix(f.origin.x,to.x-p.face*38,t)
        p.y=mix(f.origin.y,to.y,t)
        p.h=Math.max(0,b.h-99)
        b.h=p.h+74+25*Math.min(1,t*4)
        b.x=p.x+p.face*38
      }
      for(const q of this.players) {
        if(q.team===this.offense) continue
        if(receiver && t>0.12 && t<0.91 && dist(b,q)<47 && q.reach>0 && b.h<146+q.h) {
          this.give(q)
          q.stats.steals++
          this.gain(q.team,24)
          this.emit('steal',{i:q.i})
          return
        }
        if(p && !f.superDunk && q.jump>0.1 && t<0.84 && dist(b,q)<55 && b.h<q.h+124 && b.h>q.h+15) {
          this.rebound(b,p.team,true)
          q.stats.blocks++
          this.gain(q.team,28)
          p.jump=0.31
          this.emit('block',{i:q.i})
          return
        }
      }
      if(t<1) return
      if(receiver) {
        this.give(receiver)
        this.lastPass={passer:f.passer,at:this.clock}
        if(this.passes<=3) this.gain(receiver.team,9)
      }
      else if(p) {
        if(f.kind==='dunk') p.jump=0.31
        if(f.made) this.creditBasket(p,f)
        else this.rebound(to,p.team,false)
      } else {
        b.h=16+35*Math.abs(Math.sin((f.t-f.duration)*9))*Math.exp(-(f.t-f.duration)*2)
        const closest=nearest(this.players,b,true)
        if(closest && dist(closest,b)<62) {
          closest.stats.boards++
          this.give(closest,true)
          this.emit('rebound',{i:closest.i})
        }
      }
    }
    creditBasket(p,f) {
      const dunk=f.kind==='dunk'
      this.score[p.team]+=f.points
      if(!f.superDunk) this.gain(p.team,f.points===3?36:31)
      this.gain(1-p.team,13)
      p.stats.points+=f.points
      if(dunk) p.stats.dunks++
      if(f.points===3) p.stats.threes++
      const helper=this.players[f.assist]
      if(helper && helper.team===p.team && helper!==p) helper.stats.assists++
      this.lastScore={i:p.i,points:f.points,dunk,perfect:f.perfect,assist:f.assist}
      this.breakPlay(1-p.team,'score')
    }
    cpu(p) {
      const q=this.players[this.owner]
      const goal=rims[p.team], s=dir(p.team), f=this.flight
      let tx,ty,boost=false,shoot=false,pass=false
      if(f?.kind==='loose') {
        const chaser=nearest(this.squads[p.team],f.goal)
        if(chaser===p){tx=f.goal.x; ty=f.goal.y; boost=true}
        else {
          tx=clamp(f.goal.x+s*((p.i-chaser.i+3)%3===1?176:-185),130,1150)
          ty=f.goal.y>0?-200:200
        }
      } else if(q===p) {
        const defender=nearest(this.squads[1-p.team],p)
        const range=dist(goal,p), pressure=dist(p,defender)<100
        const long=this.plan<0.3 && range>arc && this.meter[p.team]<100
        tx=goal.x-s*(long?345:54)
        ty=(this.aim>0.5?1:-1)*Math.min(175,range*0.38)
        boost=!long && range<410 && !p.charge
        pass=!p.charge && this.passes<2 && this.held>0.72 && this.shotClock>3 &&
          ((pressure && this.plan>0.58) || (this.plan>0.84 && range>320))
        if(!pass && (this.shotClock<1.3 || this.held>4.5 || this.superReady(p) || range<(long?407:132) || p.charge)) {
          shoot=p.charge<0.36+0.44*this.aim
          tx=p.x; ty=p.y
        }
      } else if(this.offense===p.team) {
        const lead=this.owner>=0?this.owner:this.flight?.target??this.control[p.team]
        const wing=(p.i-lead+3)%3===1
        const center=clamp(s*(this.ball.x-640),-490,485)
        const cut=Math.sin(this.clock*1.5+p.i)
        tx=640+s*clamp(center+(wing?264:-35)+cut*52,-220,wing?451:189)
        ty=(wing?-1:1)*(200+37*cut)
        if(q && Math.abs(q.y-ty)<100 && Math.abs(q.x-tx)<148) ty*=.15
      } else {
        const slot=(p.i-this.control[p.team]+3)%3
        const lead=q||this.players[this.flight?.target??this.control[this.offense]]
        const mark=this.players[(1-p.team)*3+(lead.i+slot)%3]
        tx=mark.x-s*77
        ty=mark.y+36*Math.sin(this.clock*2.1+p.i)
        boost=dist(p,mark)>280
        if(!q && f && f.kind!=='pass') {
          tx=rim(this.offense).x+s*(85+p.i%3*63)
          ty=(p.i%3-1)*124
        }
        shoot=!p.lock && this.safe<=0 && ((q && dist(p,q)<94 &&
          ((q.charge>0.31 && this.contest<0.32) || (!q.charge && this.rng()<0.006))) ||
          (f && f.kind!=='pass' && this.contest<0.5 && f.t<0.15 && dist(this.ball,p)<94 && this.rng()<0.065))
      }
      const dx=tx-p.x,dy=ty-p.y,k=Math.max(45,Math.hypot(dx,dy))
      return {x:dx/k,y:dy/k,boost,pass,shoot}
    }
    step(dt,inputs=[]) {
      if(this.phase==='over') return
      if(this.phase!=='live') {
        this.wait-=dt
        if(this.phase==='break') {
          this.players.forEach(p=>{p.h=Math.max(0,p.h-dt*320)})
          if(this.reason==='score') this.ball.h=Math.max(16,this.ball.h-460*dt)
        }
        if(this.wait<=0) {
          if(this.time<=0) this.end()
          else if(this.phase==='ready') {this.phase='live';this.emit('go')}
          else this.start(this.next)
        }
        return
      }
      this.clock+=dt
      this.time=countdown(this.time,dt)
      // The horn ends an unshot possession. A ball already in the air can still score.
      if(this.time===0 && this.flight?.shooter==null) {
        this.end()
        return
      }
      this.safe-=dt
      if(this.owner>=0 || this.flight?.kind==='pass') this.shotClock=countdown(this.shotClock,dt)
      if(this.shotClock<=0 && (this.owner>=0 || this.flight?.kind==='pass')) {
        this.breakPlay(1-this.offense,'violation')
        return
      }
      this.updatePlayers(dt,inputs)
      this.separatePlayers()
      if(this.flight) this.moveBall(dt)
      else if(this.owner>=0) this.attach(this.players[this.owner])
      if(this.time===0 && this.phase==='live' && this.flight?.shooter==null) this.end()
    }
    updatePlayers(dt,inputs) {
      const control=[...this.control]
      for(const p of this.players) {
        const human=p.team<this.humans && control[p.team]===p.i
        const u=human ? inputs[p.team]||idle : this.cpu(p)
        const last=human ? this.last[p.team]:idle
        const held=p.i===this.owner
        p.lock=Math.max(0,p.lock-dt)
        p.reach=Math.max(0,p.reach-dt)
        p.jump=Math.max(0,p.jump-dt)
        if(this.flight?.shooter===p.i && this.flight.kind==='dunk') continue
        p.h=jump(p.jump/0.63)*(61+p.power*4.5)
        const speed=Math.hypot(u.x,u.y)
        p.sprint=u.boost && speed>0.05 && p.energy>0.015 && !p.charge
        p.energy=clamp(p.energy+(p.sprint?-0.33:u.boost?0:0.21)*dt,0,1)
        const rate=(170+p.speed*11)*(p.sprint?1.49:1)*(p.charge?0.35:1)*(human?1:0.79)/Math.max(1,speed)
        p.vx=u.x*rate
        p.vy=u.y*rate
        p.step+=Math.hypot(p.vx,p.vy)*dt/31
        p.x=clamp(p.x+p.vx*dt,93,1187)
        p.y=clamp(p.y+p.vy*dt,-264,264)
        if(Math.abs(p.vx)>10) p.face=Math.sign(p.vx)
        else if(held) p.face=dir(p.team)
        else if(Math.abs(this.ball.x-p.x)>12) p.face=Math.sign(this.ball.x-p.x)
        if(u.pass && !last.pass && !p.h) {
          if(held) {this.pass(p,u);continue}
          if(human && this.offense!==p.team) this.control[p.team]=cycle(p.i)
        }
        if(held) {
          this.held+=dt
          this.dribble+=dt*(p.sprint?11:7.2)
          if(u.shoot) {p.charge=Math.min(1.1,p.charge+dt);p.face=dir(p.team)}
          this.attach(p)
          if((p.charge>0 && (!u.shoot || p.charge>=1.1)) || (u.shoot && this.isDunk(p))) this.shoot(p,p.charge)
        } else if(u.shoot && !last.shoot && this.offense!==p.team) this.defend(p)
      }
      for(let i=0;i<2;i++) this.last[i]={...(inputs[i]||idle)}
    }
    separatePlayers() {
      // Separate grounded bodies while leaving a little room for steals and screens.
      for(const p of this.players) for(let j=p.i+1;j<this.players.length;j++) {
        const q=this.players[j]
        const d=dist(p,q)
        const separation=p.team===q.team?114:72
        if(d>=separation || p.h>24 || q.h>24) continue
        const n=(separation-d)/2, dx=d?(p.x-q.x)/d:1, dy=d?(p.y-q.y)/d:0
        p.x=clamp(p.x+dx*n,93,1187);q.x=clamp(q.x-dx*n,93,1187)
        p.y=clamp(p.y+dy*n,-264,264);q.y=clamp(q.y-dy*n,-264,264)
      }
    }
  }
  return {Match, roster, teams, venues, dist, rim, arc, dir, clamp, idle, releaseTime}
})()
if(typeof module!=='undefined') module.exports=Slam
