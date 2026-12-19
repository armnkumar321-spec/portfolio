import {useEffect,useRef} from 'react'

export function Sky({cycle}:{cycle:number}){
  const ref=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const el=ref.current!
    const c=el.getContext('2d')
    if(!c)return
    const still=matchMedia('(prefers-reduced-motion: reduce)').matches
    let w=0,h=0,x=0,y=0,tx=0,ty=0,frame=0
    const start=performance.now()
    const stars=Array.from({length:650},()=>({
      x:Math.random()*1.12-.56,y:Math.random()*1.12-.56,z:Math.random(),phase:Math.random()*6.28
    }))
    function move(e:PointerEvent){
      tx=(e.clientX/w-.5)*60
      ty=(e.clientY/h-.5)*50
    }
    const draw=(now:number)=>{
      const t=still?9:(now-start)/1000
      x+=(tx-x)*.055
      y+=(ty-y)*.055
      c.clearRect(0,0,w,h)
      for(const s of stars){
        const speed=Math.max(0,1-t/(2+s.z*2))
        const zoom=1-speed**2*.92
        const dx=s.x*w*zoom+x*s.z,dy=s.y*h*zoom+y*s.z
        const px=w/2+dx,py=h/2+dy
        c.globalAlpha=(.55+.28*Math.sin(t*1.3+s.phase))*s.z
        c.fillStyle=s.z>.84?'#ffae72':'#fff5ec'
        c.fillRect(px,py,.6+s.z**4*1.7,.6+s.z**4*1.7)
        if(speed>0){
          c.strokeStyle=c.fillStyle
          c.beginPath()
          c.moveTo(px,py)
          c.lineTo(px-dx*speed*.26,py-dy*speed*.26)
          c.stroke()
        }
      }
      if(!still)frame=requestAnimationFrame(draw)
    }
    const resize=()=>{
      w=el.clientWidth;h=el.clientHeight
      const ratio=Math.min(devicePixelRatio,2)
      el.width=w*ratio;el.height=h*ratio
      c.setTransform(ratio,0,0,ratio,0,0)
      cancelAnimationFrame(frame)
      draw(performance.now())
    }
    resize()
    window.addEventListener('resize',resize)
    window.addEventListener('pointermove',move)
    return ()=>{
      cancelAnimationFrame(frame)
      window.removeEventListener('resize',resize)
      window.removeEventListener('pointermove',move)
    }
  },[cycle])
  return <canvas ref={ref} className="sky" aria-hidden="true"/>
}
