import {useEffect,useRef,useState} from 'react'
import {projects} from '../data/content'
import {flight} from './flight'
import './rush.css'

type Mode='ready'|'play'|'pause'|'finish'|'error'
const route=[[0,0],[2.6,.9],[-1.3,1.4],[-2.8,-1],[1.5,-1.4],[3,1.2],[0,-1.5],[-3,1.2],[1,.3]]
const targets=route.map(([x,y],i)=>[x,y,44+i*42])
const initial=()=>({x:0,y:0,tx:0,ty:0,d:0,score:0,combo:0,index:0,hits:0})
const clamp=(n:number,m:number)=>Math.max(-m,Math.min(n,m))
function bestScore(){try{return Number(localStorage.getItem('solar-best'))||0}catch{return 0}}

export default function WorldPage(){
  const canvas=useRef<HTMLCanvasElement>(null)
  const scene=useRef<ReturnType<typeof flight>|null>(null)
  const guide=useRef<HTMLDivElement>(null)
  const game=useRef(initial())
  const [mode,setMode]=useState<Mode>('ready')
  const [stats,update]=useState(initial)
  const [best,setBest]=useState(bestScore)
  const [book,showBook]=useState(false)
  const [sound,setSound]=useState(false)
  const audio=useRef<AudioContext|null>(null)
  const [note,notify]=useState('')
  const [range,setRange]=useState(44)
  const active=mode==='play'
  function start(){
    game.current=initial();update(initial());notify('');setRange(44);setMode('play')
  }
  function tone(hz:number){
    const a=audio.current
    if(!a||a.state!=='running')return
    const osc=a.createOscillator(),gain=a.createGain()
    osc.frequency.value=hz;osc.frequency.exponentialRampToValueAtTime(hz*1.6,a.currentTime+.16)
    gain.gain.value=.075;gain.gain.exponentialRampToValueAtTime(.0001,a.currentTime+.36)
    osc.connect(gain).connect(a.destination);osc.start();osc.stop(a.currentTime+.38)
  }
  useEffect(()=>{
    const el=canvas.current!
    let engine:ReturnType<typeof flight>
    try{engine=flight(el)}catch{setMode('error');return}
    const lost=()=>setMode('error')
    el.addEventListener('webglcontextlost',lost)
    scene.current=engine
    return ()=>{
      el.removeEventListener('webglcontextlost',lost)
      engine.dispose()
      scene.current=null
    }
  },[])
  useEffect(()=>{
    const engine=scene.current
    if(!engine||mode==='error')return
    const keys=new Set<string>()
    const key=(e:KeyboardEvent)=>{
      if(e.repeat&&e.key==='Escape')return
      if(e.key==='Escape'){
        if(book)showBook(false)
        else if(active)setMode('pause')
        else if(mode==='pause')setMode('play')
      }
      if(active)keys.add(e.key.toLowerCase())
    }
    const up=(e:KeyboardEvent)=>keys.delete(e.key.toLowerCase())
    const blur=()=>{keys.clear();if(active)setMode('pause')}
    window.addEventListener('keydown',key);window.addEventListener('keyup',up);window.addEventListener('blur',blur)
    let last=performance.now(),id=0
    const frame=(now:number)=>{
      const dt=Math.min(.08,(now-last)/1000);last=now
      const g=game.current
      if(active){
        const held=(a:string,b:string)=>Number(keys.has(a)||keys.has(b))
        g.tx=clamp(g.tx+dt*6*(held('d','arrowright')-held('a','arrowleft')),3.45)
        g.ty=clamp(g.ty+dt*5*(held('w','arrowup')-held('s','arrowdown')),2.05)
        g.x+=(g.tx-g.x)*(1-Math.exp(-10*dt));g.y+=(g.ty-g.y)*(1-Math.exp(-10*dt))
        g.d+=dt*(15+g.index*.95)
        const gate=targets[g.index]
        if(gate){
          if(guide.current){
            const dx=gate[0]-g.x,dy=gate[1]-g.y
            const aligned=Math.hypot(dx,dy)<1.55
            guide.current.textContent=aligned?'✓  Aligned':['→','↗','↑','↖','←','↙','↓','↘'][(8+Math.round(Math.atan2(dy,dx)*4/Math.PI))%8]+'  Steer'
            guide.current.style.color=aligned?'#81fff3':'#ffdf95'
          }
          setRange(Math.max(0,Math.ceil(gate[2]-g.d)))
          if(g.d>=gate[2]){
            const hit=Math.hypot(g.x-gate[0],g.y-gate[1])<1.7
            g.combo=hit?g.combo+1:0
            const bonus=100*Math.min(5,g.combo)
            g.score+=bonus
            if(hit)g.hits++
            notify(hit?'+'+bonus+'  ·  '+projects[g.index].name:'Missed gate')
            if(sound)tone(hit?340+g.combo*60:95)
            g.index++;update({...g})
            if(g.index===targets.length){
              const record=Math.max(bestScore(),g.score)
              setBest(record)
              try{localStorage.setItem('solar-best',String(record))}catch{/* session only */}
              setMode('finish')
              return
            }
          }
        }
      }
      const idle=mode==='ready'
      engine.render(idle?now*.003:g.d,g.x,idle?-.7+.13*Math.sin(now*.002):g.y,idle?.13*Math.cos(now*.001):clamp((g.x-g.tx)*.35,.6),idle?[]:targets.slice(g.index,g.index+4),now*.001)
      if(active||idle)id=requestAnimationFrame(frame)
    }
    id=requestAnimationFrame(frame)
    return ()=>{
      cancelAnimationFrame(id)
      window.removeEventListener('keydown',key);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur)
    }
  },[mode,book,sound,active])
  useEffect(()=>()=>{void audio.current?.close()},[])
  return <main className={'rush '+mode}>
    <div className="solar"/>
    <canvas ref={canvas} aria-label="Solar Rush flight course" onPointerDown={e=>e.currentTarget.setPointerCapture(e.pointerId)} onPointerMove={e=>{
      if(!active||!e.buttons)return
      const g=game.current
      g.tx=clamp((e.clientX/innerWidth-.5)*8,3.45)
      g.ty=clamp((.5-e.clientY/innerHeight)*6,2.05)
    }}/>
    <header inert={book}><a href="/">← Aman Kumar</a><div>
      <button onClick={()=>{if(active)setMode('pause');showBook(true)}}>Projects</button>
      <button onClick={()=>{
        if(!audio.current)audio.current=new AudioContext()
        if(!sound)void audio.current.resume().then(()=>tone(530))
        setSound(!sound)
      }}>Sound {sound?'on':'off'}</button>
      {active&&<button onClick={()=>setMode('pause')}>Ⅱ Pause</button>}
    </div></header>
    {active?<section className="telemetry">
      <div>Gate {stats.index+1} / 9　 ·　 {range} m　 ·　 {stats.score} pts</div>
      <progress value={stats.index} max="9"/>
      <p key={stats.index}>{note}</p>
      <small>{stats.combo>1?'Combo ×'+Math.min(5,stats.combo):'Fly through the rings'}</small>
      <div ref={guide} className="guide"/>
    </section>:!book&&<>
      <section className="title">
        <small>AMAN KUMAR　 /　 ORBITAL SLALOM</small>
        <h1>{mode==='ready'?<>SOLAR <em>RUSH</em></>:mode==='pause'?'PAUSED':mode==='finish'?'FINISH':'Flight offline'}</h1>
        <p>{mode==='finish'?stats.hits+' / 9 gates　 ·　 '+stats.score+' points　 ·　 '+note:mode==='error'?'3D graphics unavailable. Open the portfolio below.':'Fly through nine rings to discover my projects.'}</p>
      </section>
      <section className="launch">
        {mode==='finish'&&<button onClick={()=>showBook(true)}>Browse all projects</button>}
        <small>Personal best　{best} pts</small>
        {mode!=='error'&&<button className="go" onClick={()=>mode==='pause'?setMode('play'):start()}>{mode==='pause'?'Resume flight':mode==='finish'?'Fly again':'Start flight'}　↗</button>}
        <p>Drag to steer　 ·　 WASD or arrow keys</p>
        <a href="/classic">Classic portfolio →</a>
      </section>
    </>}
    {book&&<section className="archive">
      <button autoFocus onClick={()=>showBook(false)}>Close ×</button><h2>Project archive</h2>
      {projects.map(p=><article key={p.name}><h3>{p.name}</h3><p>{p.desc}</p>
        {p.repo&&<a href={p.repo} target="_blank" rel="noreferrer">GitHub ↗</a>}
        {p.live&&<a href={p.live} target="_blank" rel="noreferrer">Live demo ↗</a>}
      </article>)}
    </section>}
  </main>
}
