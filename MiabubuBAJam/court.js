// World units are floor coordinates (x, y) and height above the floor (h).
const Jam = (() => {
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
  const arc = 338, limit = 12
  const mate = i => i ^ 1
  const mix = (a, b, t) => a + (b-a)*t
  const jump = t => 4*t*(1-t)
  const idle = Object.freeze({x:0, y:0, shoot:false, pass:false, boost:false})

  class Match {
    constructor(ids, humans=1, random=Math.random) {
      this.rng = random
      this.humans = humans
      this.players = ids.map((id,i) => ({
        ...roster[id], i, team:i>>1, energy:1, face:dir(i>>1),
        step:0, jump:0, reach:0, lock:0, charge:0, vx:0, vy:0,
        stats:{points:0, steals:0, blocks:0, dunks:0, threes:0}
      }))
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
      this.control=[0,2]
      this.flight=null
      this.ball={}
      this.players.forEach(p=>{
        p.x=640-dir(p.team)*(p.i%2 ? 260 : 155)
        p.y=p.i%2 ? -165 : 101
        p.face=dir(p.team)
        p.h=p.jump=p.reach=p.lock=p.charge=p.vx=p.vy=0
        p.sprint=false
        p.energy=1
      })
      this.give(this.players[2*team], true)
    }
    give(p, reset=false) {
      if(reset || p.team!==this.offense) {
        this.passes=0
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
      this.ball={x:p.x+40*p.face,y:p.y,h:p.h+lift}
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
    isDunk(p) { return dist(p,rim(p.team))<=95+p.power*7 && p.energy>0.06 }
    zone(p) { return 0.075+0.008*p.shot }
    pass(p) {
      const q=this.players[mate(p.i)]
      this.flight={kind:'pass',from:{...this.ball},target:q.i,t:0,duration:0.12+dist(p,q)/1500}
      this.owner=-1
      p.charge=0
      p.face=Math.sign(q.x-p.x)||p.face
      this.passes++
      this.emit('pass')
    }
    shoot(p, charge) {
      const goal=rim(p.team), d=dist(p,goal)
      const dunk=this.isDunk(p)
      const perfect=Math.abs(charge-0.65)<=this.zone(p)
      const close=this.players.filter(q=>q.team!==p.team && dist(q,p)<112)
      const contest=close.some(q=>q.jump>0.12) ? 0.38 : close.length*0.08
      const quality=clamp(1-Math.abs(charge-0.65)*1.6,0,1)
      const long=Math.max(0,(d-450)/480)
      let chance=(d>arc ? 0.04 : 0.31)+0.032*p.shot+0.39*quality-contest-long
      if(perfect) chance=1-Math.max(0,contest-0.2)-long*0.7
      if(dunk) chance=1-Math.max(0,contest-0.2)
      const made=this.rng()<clamp(chance,0.02,1)
      p.face=dir(p.team)
      p.charge=0
      p.jump=dunk ? 0 : 0.58
      this.owner=-1
      this.flight={kind:dunk?'dunk':'shot',t:0,goal,from:{...this.ball},origin:{x:p.x,y:p.y},
        shooter:p.i,duration:dunk?0.59:0.54+d/1120,points:d>arc?3:2,made,perfect}
      this.emit(dunk?'launch':perfect?'perfect':'shoot',{i:p.i})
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
      if(!blocked) this.emit('miss')
    }
    moveBall(dt) {
      const f=this.flight
      f.t+=dt
      const t=Math.min(1,f.t/f.duration)
      const receiver=this.players[f.target], p=this.players[f.shooter]
      const to=receiver ? {...receiver,h:78} : f.goal
      const b=this.ball
      const arcHeight={pass:38,shot:138,dunk:92,loose:48}[f.kind]
      for(const k of ['x','y','h']) b[k]=mix(f.from[k],to[k],t)
      b.h+=jump(t)*arcHeight
      if(f.kind==='dunk') {
        p.x=mix(f.origin.x,to.x-p.face*38,t)
        p.y=mix(f.origin.y,to.y,t)
        p.h=b.h-74
        b.x=p.x+p.face*38
      }
      for(const q of this.players) {
        if(q.team===this.offense) continue
        if(receiver && t>0.12 && t<0.91 && dist(b,q)<47 && q.reach>0 && b.h<146+q.h) {
          this.give(q)
          q.stats.steals++
          this.emit('steal',{i:q.i})
          return
        }
        if(p && q.jump>0.1 && t<0.84 && dist(b,q)<55 && b.h<q.h+124 && b.h>q.h+15) {
          this.rebound(b,p.team,true)
          q.stats.blocks++
          p.jump=0.31
          this.emit('block',{i:q.i})
          return
        }
      }
      if(t<1) return
      if(receiver) this.give(receiver)
      else if(p) {
        if(f.kind==='dunk') p.jump=0.31
        if(f.made) {
          this.score[p.team]+=f.points
          p.stats.points+=f.points
          if(f.kind==='dunk') p.stats.dunks++
          if(f.points===3) p.stats.threes++
          this.lastScore={i:p.i,points:f.points,dunk:f.kind==='dunk',perfect:f.perfect}
          this.breakPlay(1-p.team,'score')
        } else this.rebound(to,p.team,false)
      } else {
        b.h=16+35*Math.abs(Math.sin((f.t-f.duration)*9))*Math.exp(-(f.t-f.duration)*2)
        const closest=this.players.filter(q=>q.h<30).sort((a,c)=>dist(b,a)-dist(b,c))[0]
        if(closest && dist(closest,b)<62) {
          this.give(closest,true)
          this.emit('rebound',{i:closest.i})
        }
      }
    }
    cpu(p) {
      const q=this.players[this.owner], teammate=this.players[mate(p.i)]
      const goal=rim(p.team), s=dir(p.team), f=this.flight
      let tx,ty,boost=false,shoot=false,pass=false
      if(f?.kind==='loose') {
        tx=f.goal.x; ty=f.goal.y; boost=true
      } else if(q===p) {
        const defender=this.players.filter(r=>r.team!==p.team).sort((a,b)=>dist(p,a)-dist(p,b))[0]
        const range=dist(goal,p), pressure=dist(p,defender)<100
        const long=this.plan<0.3 && range>arc
        tx=goal.x-s*(long?345:54)
        ty=(this.aim>0.5?1:-1)*Math.min(175,range*0.38)
        boost=!long && range<410 && !p.charge
        pass=!p.charge && this.passes<2 && this.held>0.72 && this.shotClock>3 &&
          ((pressure && this.plan>0.58) || (this.plan>0.84 && range>320))
        if(!pass && (this.shotClock<1.3 || this.held>4.5 || range<(long?407:132) || p.charge)) {
          shoot=p.charge<0.36+0.44*this.aim
          tx=p.x; ty=p.y
        }
      } else if(this.offense===p.team) {
        tx=goal.x-s*(145+85*Math.cos(this.clock*1.85))
        ty=(teammate.y>0 ? -1:1)*(176+35*Math.sin(this.clock*2))
      } else {
        const guard=this.players[(1-p.team)*2+p.i%2]
        const mark=(q && p.i===this.control[p.team])?q:(q?this.players[mate(q.i)]:guard)
        tx=mark.x-s*77
        ty=mark.y+24*Math.sin(this.clock*2.1+p.i)
        boost=dist(p,mark)>280
        if(!q && f && f.kind!=='pass') {
          tx=rim(this.offense).x+s*(95+p.i%2*80)
          ty=p.i%2 ? 85:-85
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
      this.time=Math.max(0,this.time-dt)
      this.safe-=dt
      if(this.owner>=0 || this.flight?.kind==='pass') this.shotClock=Math.max(0,this.shotClock-dt)
      if(this.shotClock<=0 && (this.owner>=0 || this.flight?.kind==='pass')) {
        this.breakPlay(1-this.offense,'violation')
        return
      }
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
          if(held) {this.pass(p);continue}
          if(human && this.offense!==p.team) this.control[p.team]=mate(p.i)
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
      // Separate grounded bodies while leaving a little room for steals and screens.
      for(const p of this.players) for(const q of this.players.slice(p.i+1)) {
        const d=dist(p,q)
        if(d>=64 || p.h>24 || q.h>24) continue
        const n=(64-d)/2, dx=d?(p.x-q.x)/d:1, dy=d?(p.y-q.y)/d:0
        p.x=clamp(p.x+dx*n,93,1187);q.x=clamp(q.x-dx*n,93,1187)
        p.y=clamp(p.y+dy*n,-264,264);q.y=clamp(q.y-dy*n,-264,264)
      }
      if(this.flight) this.moveBall(dt)
      if(this.time===0 && this.phase==='live' && !['shot','dunk'].includes(this.flight?.kind)) this.end()
    }
  }
  return {Match, roster, dist, rim, arc, dir, clamp, idle}
})()
if(typeof module!=='undefined') module.exports=Jam
