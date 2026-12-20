import {Cockpit} from './Cockpit'
import {engineSound} from './engineSound'
import {useEffect,useRef,useState} from 'react'
import {projects} from '../data/content'
import {flight} from './flight'
import {checkpoint,clearCheckpoint,loadCheckpoint,clamp,cross,initial,modes,size,velocity,worlds,type Style} from './course'
import './rush.css'

type Mode='ready'|'play'|'pause'|'finish'|'error'
function bestScore(style:Style){
  try{return Number(localStorage.getItem('infinity-'+style))||0}catch{return 0}
}
const digits=(v:number)=>String(v).padStart(2,'0')
export default function WorldPage(){
  const canvas=useRef<HTMLCanvasElement>(null)
  const scene=useRef<ReturnType<typeof flight>|null>(null)
  const guide=useRef<HTMLDivElement>(null)
  const [first]=useState(()=>initial())
  const game=useRef(first)
  const [directTour]=useState(()=>new URLSearchParams(location.search).get('tour')==='1'&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [mode,setMode]=useState<Mode>(directTour?'play':'ready')
  const [style,setStyle]=useState<Style>('Arcade')
  const [origin,setOrigin]=useState(0)
  const [saved,setSaved]=useState(loadCheckpoint)
  const [stats,update]=useState(()=>({...first}))
  const [best,setBest]=useState(()=>bestScore('Arcade'))
  const [book,showBook]=useState(false)
  const [cockpit,setCockpit]=useState(false)
  const [tour,setTour]=useState(directTour)
  const [sound,setSound]=useState(false)
  const audio=useRef<AudioContext|null>(null)
  const turbine=useRef<ReturnType<typeof engineSound>|null>(null)
  const [hold,setHold]=useState(false)
  const [note,notify]=useState('')
  const [range,setRange]=useState(44)
  const active=mode==='play'
  const sector=Math.floor(stats.index/size)
  const region=(origin+sector)%worlds.length
  const next=projects[stats.index%projects.length]
  function resumeSaved(){
    if(!saved)return
    game.current=saved.state
    setStyle(saved.style);setOrigin(saved.origin);update({...saved.state})
    setBest(bestScore(saved.style));setMode('play');setSaved(null)
  }
  function start(guided=false){
    setTour(guided);setHold(false)
    if(!guided){clearCheckpoint();setSaved(null)}
    const fresh=initial(Math.floor(Math.random()*100000))
    game.current=fresh;update({...fresh});notify('');setRange(44);setMode('play')
  }
  function tone(hz:number){
    const a=audio.current
    if(!a||a.state!=='running')return
    const osc=a.createOscillator(),gain=a.createGain()
    osc.frequency.value=hz;osc.frequency.exponentialRampToValueAtTime(hz*1.5,a.currentTime+.14)
    gain.gain.value=.055;gain.gain.exponentialRampToValueAtTime(.0001,a.currentTime+.36)
    osc.connect(gain).connect(a.destination);osc.start();osc.stop(a.currentTime+.38)
  }
  useEffect(()=>{
    const el=canvas.current!
    let engine:ReturnType<typeof flight>
    try{engine=flight(el)}catch{const failure=requestAnimationFrame(()=>setMode('error'));return ()=>cancelAnimationFrame(failure)}
    const lost=()=>setMode('error')
    el.addEventListener('webglcontextlost',lost)
    scene.current=engine
    return ()=>{
      el.removeEventListener('webglcontextlost',lost)
      engine.dispose();scene.current=null
    }
  },[])
  const pressed=useRef(new Set<string>())
  const flightTime=useRef(0)
  useEffect(()=>{
    const engine=scene.current
    if(!engine||mode==='error')return
    const keys=pressed.current
    if(!active)keys.clear()
    const key=(e:KeyboardEvent)=>{
      if(e.repeat&&e.key==='Escape')return
      if(e.key==='Escape'){
        if(book)showBook(false)
        else if(active)setMode('pause')
        else if(mode==='pause')setMode('play')
      }
      if(!tour&&active&&e.code==='KeyC'&&!e.repeat)setCockpit(v=>!v)
      if(active&&!tour)keys.add(e.key.toLowerCase())
    }
    const up=(e:KeyboardEvent)=>keys.delete(e.key.toLowerCase())
    const onHidden=()=>{if(document.hidden)blur()}
    const blur=()=>{keys.clear();if(active)setMode('pause')}
    document.addEventListener('visibilitychange',onHidden)
    window.addEventListener('keydown',key);window.addEventListener('keyup',up);window.addEventListener('blur',blur)
    let last=performance.now(),id=0
    const still=matchMedia('(prefers-reduced-motion: reduce)').matches
    let previousRange=-1
    const frame=(now:number)=>{
      const dt=Math.min(.1,(now-last)/1000);last=now
      const g=game.current
      const idle=mode==='ready'
      if(active||(idle&&!still))flightTime.current+=dt
      const t=flightTime.current
      if(active){
        const held=(a:string,b:string)=>Number(keys.has(a)||keys.has(b))
        g.tx=clamp(g.tx+dt*7*(held('d','arrowright')-held('a','arrowleft')),3.45)
        g.ty=clamp(g.ty+dt*5.5*(held('w','arrowup')-held('s','arrowdown')),2.05)
        if(tour){
          const [x,y,z]=g.targets[0]
          const k=1-Math.exp(-dt*(z-g.d<15?3:1))
          g.tx+=(x-g.tx)*k
          g.ty+=(y-g.ty)*k
        }
        g.x+=(g.tx-g.x)*(1-Math.exp(-10*dt));g.y+=(g.ty-g.y)*(1-Math.exp(-10*dt))
        if(!tour||!hold)g.d+=dt*(tour?5.5:velocity(style,g.index))
        if(g.d>=g.targets[0][2]){
          const {hit,perfect,points,project}=cross(g,style,projects.length)
          if(!tour)checkpoint(g,style,origin)
          notify(hit?(perfect?'Perfect  ':'')+'+'+points+'  ·  '+projects[project].name:'Gate missed')
          if(sound)tone(hit?Math.min(980,340+g.combo*60):100)
          update({...g})
          if(!tour&&g.score>bestScore(style)){
            setBest(g.score)
            try{localStorage.setItem('infinity-'+style,String(g.score))}catch{/* session only */}
          }
        }
        const [gx,gy,gz]=g.targets[0]
        const metres=Math.ceil(gz-g.d)
        if(metres!==previousRange){setRange(metres);previousRange=metres}
        if(guide.current){
          const dx=gx-g.x,dy=gy-g.y
          const aligned=Math.hypot(dx,dy)<1.7
          const tip=aligned?'✓  Aligned':['→','↗','↑','↖','←','↙','↓','↘'][(8+Math.round(Math.atan2(dy,dx)*4/Math.PI))%8]+'  Steer'
          if(guide.current.textContent!==tip){
            guide.current.textContent=tip
            guide.current.style.color=aligned?'#93ffce':'#ffe1a9'
          }
        }
      }
      const stage=Math.floor(g.index/size)
      const blend=g.index%size===size-1?Math.max(0,1-(g.targets[0][2]-g.d)/40):0
      engine.render(idle?t*3:g.d,g.x,idle?-.45+.07*Math.sin(t*1.5):g.y,idle?.09*Math.cos(t*.6):clamp((g.x-g.tx)*.42,.8),idle?[]:g.targets,t,origin+stage,Math.min(1,g.combo/5),blend,idle,cockpit&&active&&!tour)
      if(!book&&(active||(idle&&!still)))id=requestAnimationFrame(frame)
    }
    id=requestAnimationFrame(frame)
    const redraw=()=>{cancelAnimationFrame(id);id=requestAnimationFrame(frame)}
    window.addEventListener('resize',redraw)
    return ()=>{
      cancelAnimationFrame(id)
      window.removeEventListener('resize',redraw)
      document.removeEventListener('visibilitychange',onHidden)
      window.removeEventListener('keydown',key);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur)
    }
  },[mode,book,sound,active,style,origin,cockpit,tour,hold])
  useEffect(()=>{
    turbine.current?.set(sound&&active?(tour?10:velocity(style,stats.index)):0)
  },[sound,active,style,stats.index,tour])
  useEffect(()=>()=>{turbine.current?.dispose();void audio.current?.close()},[])
  function steer(e:React.PointerEvent<HTMLCanvasElement>){
    if(!active||tour)return
    const g=game.current
    g.tx=clamp((e.clientX/innerWidth-.5)*8,3.45)
    g.ty=clamp((.5-e.clientY/innerHeight)*6,2.05)
  }
  return <main className={'rush '+mode}>
    <canvas ref={canvas} aria-label="Infinity flight course" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);steer(e)}} onPointerMove={e=>{if(e.buttons)steer(e)}}/>
    {cockpit&&active&&!tour&&<Cockpit/>}
    {active&&!tour&&<button className="camera-mode" aria-label="Switch flight camera" title="Switch camera (C)" onClick={()=>setCockpit(!cockpit)}>{cockpit?'Chase':'Cockpit'}　↺</button>}
    <header inert={book}><a href="/">← Aman Kumar</a><div>
      <button onClick={()=>{if(active)setMode('pause');showBook(true)}}>Projects</button>
      <button onClick={()=>{
        if(!audio.current){
          audio.current=new AudioContext()
          turbine.current=engineSound(audio.current)
        }
        if(!sound)void audio.current.resume().then(()=>tone(530))
        setSound(!sound)
      }}>Sound {sound?'on':'off'}</button>
      {active&&<button onClick={()=>setMode('pause')}>Ⅱ Pause</button>}
    </div></header>
    {active?<section className="telemetry">
      <div className="metrics"><span>{worlds[region].name}　/　{digits(sector+1)}</span><b>{tour?'Autopilot':stats.score.toLocaleString()+' pts'}</b></div>
      <progress value={stats.index%size+1-range/44} max={size}/>
      {!tour&&<p key={stats.index}>{note}</p>}
      {tour?<article className="guided" key={next.name}>
        {next.preview!==undefined&&<img alt="" src={'/previews/'+next.preview+'.jpg'}/>}
        <button className="hold" onClick={()=>setHold(v=>!v)}>{hold?'Continue':'Hold'}</button>
        <small>{digits(stats.index%projects.length+1)} / {projects.length}　 ·　 {next.tags[0]}</small>
        <h2>{next.name}</h2>
        <p>{next.desc}</p>
        {next.repo&&<a href={next.repo} target="_blank" rel="noreferrer">Code ↗</a>}
        {next.live&&<a href={next.live} target="_blank" rel="noreferrer">Demo ↗</a>}
      </article>:<small>Next　{next.name}　·　{range} m</small>}
      {stats.index>0&&stats.index%size===0&&<aside key={sector} className="arrival">Sector {digits(sector+1)}　/　{worlds[region].name}</aside>}
      {cockpit&&!tour&&<div className="sight" aria-hidden="true">—　＋　—</div>}
      {!tour&&<div className="instruments"><span>{Math.round(velocity(style,stats.index)*3.6)} km/h</span><div ref={guide} className="guide"/><span>Combo ×{Math.min(5,stats.combo)}</span></div>}
    </section>:!book&&<>
      <section className="title">
        <small>AK　 /　 {mode==='ready'?'ENDLESS FLIGHT':tour?'PROJECT TOUR':worlds[region].name}</small>
        <h1>{mode==='ready'?'INFINITY':mode==='pause'?'PAUSED':mode==='finish'?'FLIGHT LOG':'OFFLINE'}</h1>
        <p>{mode==='ready'?'Fly the coast. Pass through gates to discover my projects.':mode==='error'?'3D graphics unavailable. Open the portfolio below.':tour?stats.visited.length+' of '+projects.length+' projects visited':stats.hits+' gates cleared　 ·　 '+stats.score+' pts　 ·　 '+stats.perfect+' perfect　 ·　 '+stats.peak+' best streak'}</p>
      </section>
      {mode==='ready'&&saved&&<button className="restore" onClick={resumeSaved}>Continue · {saved.state.index} gates ↗</button>}
      <section className="launch">
        {mode==='ready'&&<>
          <div className="regions">
            <button aria-label="Previous landscape" onClick={()=>setOrigin((origin+3)%4)}>←</button>
            <span>{worlds[origin].name}</span>
            <button aria-label="Next landscape" onClick={()=>setOrigin((origin+1)%4)}>→</button>
          </div>
          <div className="modes">{modes.map(m=><button key={m} aria-pressed={m===style} onClick={()=>{setStyle(m);setBest(bestScore(m))}}>{m}</button>)}</div>
        </>}
        {mode==='finish'&&<button onClick={()=>showBook(true)}>View projects · {stats.visited.length} found</button>}
        {mode!=='error'&&<button className="go" onClick={()=>mode==='pause'?setMode('play'):start(mode==='finish'&&tour)}>{mode==='pause'?'Resume flight':mode==='finish'?'Fly again':'Start flight'}　↗</button>}
        {mode==='pause'&&<button onClick={()=>{if(!tour)clearCheckpoint();setMode('finish')}}>End flight</button>}
        {mode==='ready'&&<button className="tour-start" onClick={()=>start(true)}>Autopilot · Tour projects →</button>}
        {mode==='finish'&&<button onClick={()=>{game.current=initial();update({...game.current});setTour(false);setMode('ready')}}>Change route</button>}
        {!tour&&<small>Best {best.toLocaleString()} pts　 ·　 {style}</small>}
        {!tour&&<p>Drag to steer　 ·　 WASD or arrow keys</p>}
        <a href="/classic">Classic portfolio →</a>
      </section>
    </>}
    {book&&<section className="archive" role="dialog" aria-modal="true" aria-label="Project archive">
      <button autoFocus onClick={()=>showBook(false)}>Close ×</button><h2>Project archive</h2>
      <p>{stats.visited.length} of {projects.length} discovered in flight</p>
      {projects.map((p,i)=><article key={p.name}>
        {(p.preview!==undefined||p.live==='/explore')&&<img alt="" loading="lazy" src={'/previews/'+(p.preview??'flight')+'.jpg'}/>}<h3>{stats.visited.includes(i)?'✓ ':''}{p.name}</h3><p>{p.desc}</p>
        <div className="stack">{p.tags.join('　·　')}</div>
        {p.repo&&<a href={p.repo} target="_blank" rel="noreferrer">GitHub ↗</a>}
        {p.live&&<a href={p.live} target="_blank" rel="noreferrer">Live demo ↗</a>}
      </article>)}
    </section>}
  </main>
}
