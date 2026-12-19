import { useEffect, useRef, useState } from 'react'
import './dive.css'

export default function Dive(){
  const manual = useRef(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [photo,setPhoto] = useState(matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(()=>{
    const ctx = canvas.current!.getContext('2d')
    if(!ctx) return
    const img = new Image()
    let frame=0, timer=0
    img.onload=()=>{
      ctx.drawImage(img,0,0,460,460)
      const data=ctx.getImageData(0,0,460,460).data
      ctx.clearRect(0,0,460,460)
      const dots: {x:number,y:number,a:number}[]=[]
      for(let y=0;y<460;y+=2) for(let x=0;x<460;x+=2){
        const i=4*(460*y+x)
        const light=(data[i]+data[i+1]+data[i+2])/765
        const edge=Math.abs(data[i]-data[i+8])/255 || 0
        if(Math.random()<.27+light+edge) dots.push({x:x+Math.random(),y:y+Math.random(),a:Math.min(1,.24+light+edge*3)})
      }
      const start=performance.now()-(matchMedia("(prefers-reduced-motion: reduce)").matches?1600:0)
      function draw(now:number){
        const t=Math.min(1,(now-start)/1500)
        ctx!.clearRect(0,0,460,460)
        ctx!.fillStyle='#ff5626'
        for(const p of dots){
          const scale=1-(1-t)**3*(.8+p.a*.2)
          ctx!.globalAlpha=p.a
          ctx!.fillRect(230+(p.x-230)*scale,210+(p.y-210)*scale,1.45,1.45)
        }
        if(t<1) frame=requestAnimationFrame(draw)
      }
      frame=requestAnimationFrame(draw)
      if(!matchMedia("(prefers-reduced-motion: reduce)").matches) timer=window.setTimeout(()=>{if(!manual.current) setPhoto(true)},3100)
    }
    img.src='/aman.jpg'
    return ()=>{img.onload=null;cancelAnimationFrame(frame);clearTimeout(timer)}
  },[])
  return <main className={'dive '+(photo?'revealed':'')}>
    <div aria-hidden="true" className="fall">
      {Array.from({length:96},(_,i)=><i key={i} style={{transform:'rotate('+i*137.508+'deg)'}}><b style={{animationDelay:(i%17)*.078+'s'}}/></i>)}
    </div>
    <header><strong>Aman Kumar</strong><a href="https://github.com/armnkumar321-spec">GitHub ↗</a></header>
    <h1>Developer</h1>
    <button className="portrait" aria-label="Toggle Aman Kumar’s particle portrait" aria-pressed={photo} onClick={()=>{manual.current=true;setPhoto(v=>!v)}}>
      <canvas ref={canvas} width="460" height="460"/>
      <img src="/aman.jpg" alt="Aman Kumar"/>
    </button>
    <nav><a href="/classic">View portfolio ↗</a><a href="/explore">Explore 3D world →</a></nav>
  </main>
}
