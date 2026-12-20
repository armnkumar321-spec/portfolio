import { weather } from './weather'
import { landmarks } from './landmarks'
import * as T from 'three'
import {terrain} from './terrain'
import {aircraft} from './aircraft'

export function flight(canvas:HTMLCanvasElement){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(56,1,.08,260)
  const daylight=new T.HemisphereLight(0xe7f5ff,0x677886,2.1)
  const sun=new T.DirectionalLight(0xffdda9,3.8)
  sun.position.set(6,5,-5);scene.add(sun,daylight)
  const ground=terrain(scene),jet=aircraft()
  scene.add(jet.root)
  const air=weather(scene)
  const scenery=landmarks(scene)
  const ringGeo=new T.TorusGeometry(1.7,.026,6,72)
  const segment=new T.TorusGeometry(1.84,.057,8,12,.47)
  const white=new T.MeshBasicMaterial({color:0xfff8d9})
  const rings=Array.from({length:4},()=>{
    const group=new T.Group()
    const accent=new T.MeshBasicMaterial({color:0xffaa38})
    group.add(new T.Mesh(ringGeo,white))
    for(let j=0;j<8;j++){
      const arc=new T.Mesh(segment,accent)
      arc.rotation.z=j*Math.PI/4
      group.add(arc)
    }
    group.children.forEach(child=>child.layers.set(1))
    scene.add(group)
    return {group,accent}
  })
  let quality=1,last=0,slow=0
  const resize=()=>{
    const w=canvas.clientWidth||1,h=canvas.clientHeight||1
    renderer.setPixelRatio(quality*Math.min(devicePixelRatio,1.55,Math.sqrt(2400000/(w*h))))
    renderer.setSize(w,h,false)
    camera.aspect=w/h
    camera.fov=Math.max(52,2*Math.atan(.49/camera.aspect)*180/Math.PI)
    camera.updateProjectionMatrix()
  }
  resize()
  const observer=new ResizeObserver(resize);observer.observe(canvas)
  function render(distance:number,x:number,y:number,bank:number,targets:number[][],time:number,stage:number,boost:number,blend:number,idle:boolean,cockpit=false){
    const elapsed=time-last
    last=time
    if(!idle&&elapsed>0&&quality>.65){
      slow=Math.max(0,slow+(elapsed>.037?1:-1))
      if(slow>44){quality*=.8;slow=0;resize()}
    }
    const exposure=[1,.92,1.06,.48]
    const light=T.MathUtils.lerp(exposure[stage%4],exposure[(stage+1)%4],blend)
    daylight.intensity=2.1*light
    sun.intensity=3.8*light
    air(distance,stage,time,blend)
    scenery(distance,idle)
    ground.update(distance,stage,time,blend)
    jet.root.position.set(x,y,0)
    jet.root.rotation.set(.035+.015*Math.sin(time*2),idle?.08*Math.sin(time*.43):bank*.08,bank)
    jet.update(time,boost)
    jet.root.visible=!cockpit
    if(cockpit){
      camera.position.set(x,y,.06)
      camera.lookAt(x,y,-20)
      camera.rotateZ(-bank*.42)
    }else if(idle){
      camera.position.set(3.2*Math.cos(time*.22),2.25,8.4)
      camera.lookAt(0,-.48,0)
    }else{
      camera.position.set(x*.16,1.3+y*.12,10+boost*.4)
      camera.lookAt(x*.12,.32+y*.07,0)
      camera.rotateZ(bank*.09)
    }
    rings.forEach(({group,accent},i)=>{
      const target=targets[i]
      group.visible=!!target&&(!cockpit||target[2]-distance>1.3)
      if(target){
        group.position.set(target[0],target[1],distance-target[2])
        group.rotation.z=time*.35
        accent.color.setHex(i?0xd2dfeb:Math.hypot(x-target[0],y-target[1])<1.7?0x45ffc1:0xff8c21)
      }
    })
    jet.root.visible=false

    camera.layers.enable(1)
    ground.reflect(renderer,camera)
    jet.root.visible=!cockpit
    renderer.render(scene,camera)
  }
  return {render,dispose(){
    observer.disconnect();ground.dispose();jet.dispose()
    scene.traverse(obj=>{if(obj instanceof T.InstancedMesh)obj.dispose();if(obj instanceof T.Mesh||obj instanceof T.Sprite||obj instanceof T.Points){obj.geometry.dispose();obj.material.dispose()}})
    renderer.dispose()
  }}
}
