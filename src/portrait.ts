export function animatePortrait(canvas:HTMLCanvasElement,audio:HTMLAudioElement,reveal:(v:boolean)=>void){
  const ctx=canvas.getContext('2d',{willReadFrequently:true})!
  const img=new Image()
  let frame=0
  const start=performance.now()
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches
  img.onload=()=>{
    ctx.drawImage(img,0,0,460,460)
    const outline=new Path2D(document.querySelector('#aman-outline path')!.getAttribute('d')!)
    const pixels=ctx.getImageData(0,0,460,460).data
    const dots:{dx:number,dy:number,head:number,z:number,a:number,phase:number}[]=[]
    for(let y=0;y<460;y+=2)for(let x=0;x<460;x+=2){
      if(!ctx.isPointInPath(outline,x,y))continue
      const i=4*(460*y+x)
      const light=(pixels[i]+pixels[i+1]+pixels[i+2])/765
      const edge=Math.abs(pixels[i]-pixels[i+8])/255||0
      const head=Math.min(1,Math.max(0,(250-y)/55))
      const dx=x-224,dy=y-122
      const dome=Math.sqrt(Math.max(0,1-(dx/74)**2-(dy/119)**2))
      const nose=24*Math.exp(-((dx/13)**2+((y-139)/23)**2))
      const eyes=9*Math.exp(-(((Math.abs(dx)-32)/16)**2+((y-110)/10)**2))
      const z=head*(dome*69+nose-eyes)
      const a=Math.min(1,.21+.56*light+edge*2+.44*head*(1-dome)**3)
      if(Math.random()<.38+a)dots.push({dx:dx+Math.random()*1.5,dy:dy+Math.random()*1.5,head,z,a,phase:Math.random()*6.28})
    }
    let last=-100,shown=false
    const draw=(now:number)=>{
      const t=still?25:audio.currentTime>0&&!audio.paused?audio.currentTime:(now-start)/1000
      const photo=still||(t>=14.65&&t<18.6)||t>=22.5
      if(photo!==shown){reveal(photo);shown=photo}
      if(now-last>=32||still){
        last=now
        const enter=1-Math.pow(1-Math.min(1,t/2.45),3)
        const yaw=still?0:.46*Math.sin((t-4.55)*1.7)*Math.exp(-(((t-6)/3.65)**2))+.075*Math.sin(t*2)
        const roll=still?0:.095*Math.sin((t-4.5)*1.7)*Math.exp(-(((t-6)/4)**2))
        const c=Math.cos(yaw),s=Math.sin(yaw)
        ctx.clearRect(0,0,460,460)
        ctx.fillStyle='#ff6128'
        for(const p of dots){
          const spread=(1-enter)*155
          const x=p.dx*(1+p.head*(c-1))+p.z*s-p.head*p.dy*roll
          const y=p.dy+p.head*(p.dx*roll+3*Math.sin(t*2))
          ctx.globalAlpha=p.a*(.87+.13*Math.sin(p.phase+3*t))
          ctx.fillRect(224+enter*x+spread*Math.cos(p.phase+t),122+enter*y+spread*Math.sin(p.phase+t),1.55,1.55)
        }
      }
      if(t<23.5)frame=requestAnimationFrame(draw)
    }
    frame=requestAnimationFrame(draw)
  }
  img.src='/aman.jpg'
  return ()=>{img.onload=null;cancelAnimationFrame(frame)}
}
