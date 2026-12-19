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
      const start=performance.now()-(matchMedia("(prefers-reduced-motion: reduce)").matches?3300:0)
      function draw(now:number){
        const t=Math.min(1,(now-start)/3200)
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
      if(!matchMedia("(prefers-reduced-motion: reduce)").matches) timer=window.setTimeout(()=>{if(!manual.current) setPhoto(true)},4600)
    }
    img.src='/aman.jpg'
    return ()=>{img.onload=null;cancelAnimationFrame(frame);clearTimeout(timer)}
  },[])
  return <main className={'dive '+(photo?'revealed':'')}>
    <svg width="0" height="0" aria-hidden="true">
      <defs>
        <clipPath id="aman-outline" clipPathUnits="objectBoundingBox">
          <path transform="scale(.002173913)" d="M150 76 Q152 67 157 55 Q157 45 167 35 L189 15 Q204 3 221 7 L240 10 Q249 14 274 34 L283 49 L285 56 L286 60 Q295 76 292 84 L285 126 Q298 117 297 137 L294 164 Q293 171 285 169 Q284 186 275 202 L273 224 L278 224 Q287 243 300 248 L420 294 Q434 301 432 333 Q440 352 443 375 L460 449 V460 H14 L41 320 Q43 296 52 292 L155 250 Q165 248 173 231 L178 227 L181 228 L180 201 Q170 190 167 174 Q160 176 159 168 L154 143 Q151 125 163 131 L161 115 Z"/>
        </clipPath>
      </defs>
    </svg>
    <div aria-hidden="true" className="fall">
      {Array.from({length:96},(_,i)=><i key={i} style={{transform:'rotate('+i*137.508+'deg)'}}><b style={{animationDelay:(i%17)*.14+'s'}}/></i>)}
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
