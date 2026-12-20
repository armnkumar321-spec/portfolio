import {useEffect,useRef} from 'react'
import {ArrowUpRight,Plane} from 'lucide-react'
import {hasWebGL} from '../nav'
import {links,projects,mergedPRs} from '../data/content'
import './classic.css'

function FlightWindow(){
  const canvas=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const el=canvas.current!
    if(!hasWebGL()||matchMedia('(prefers-reduced-motion: reduce)').matches)return
    let engine:ReturnType<typeof import('../world/flight').flight>|undefined
    let dead=false,frame=0,visible=false,last=0,time=0
    const draw=(now:number)=>{
      if(!visible||!engine)return
      if(now-last>42){
        time+=Math.min(.08,(now-last)/1000)
        engine.render(time*4,0,0,Math.sin(time*.35)*.16,[],time,0,.25,0,true)
        last=now
      }
      frame=requestAnimationFrame(draw)
    }
    const observer=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting
      cancelAnimationFrame(frame)
      if(visible&&engine)frame=requestAnimationFrame(draw)
    })
    observer.observe(el)
    import('../world/flight').then(({flight})=>{
      if(dead)return
      engine=flight(el)
      frame=requestAnimationFrame(draw)
    }).catch(()=>{el.hidden=true})
    return ()=>{dead=true;observer.disconnect();cancelAnimationFrame(frame);engine?.dispose()}
  },[])
  return <canvas ref={canvas} aria-hidden="true"/>
}

export function CinematicHero(){
  return <section id="top" className="intro-grid">
    <div className="identity">
      <div className="status"><i/> Open to software &amp; AI internships</div>
      <h1>Aman<br/>Kumar<span>.</span></h1>
      <p>I build full-stack apps and AI tools that help people check payments, search documents and verify answers.</p>
      <div className="connections">
        <a href="#projects">View projects ↓</a>
        <a href={links.github}>GitHub <ArrowUpRight size={16}/></a>
        <a href={links.linkedin}>LinkedIn <ArrowUpRight size={16}/></a>
      </div>
    </div>
    <a href="/explore?tour=1" className="flight-frame" aria-label="Fly through the project tour">
      <FlightWindow/>
      <div className="instrument-top"><span>01　/　DAWN STRAIT</span><Plane size={20}/></div>
      <div className="instrument-bottom"><span>Autopilot　 /　 Tour projects</span><h2>Infinity Flight <ArrowUpRight/></h2></div>
    </a>
    <div className="profile-strip">
      <a href="#projects"><b>{projects.length}</b> Projects</a>
      <a href="#open-source"><b>{mergedPRs.length}</b> Merged PRs</a>
      <a href="#experience"><b>2029</b> Graduation</a>
    </div>
  </section>
}
