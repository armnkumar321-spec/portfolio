import * as T from 'three'
import {noise} from './course'

export function weather(scene:T.Scene){
  const flakes=new Float32Array(1400*3)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(flakes,3))
  const snow=new T.Points(geometry,new T.PointsMaterial({size:.045,color:0xf8fbff,opacity:.65,transparent:true,depthWrite:false}))
  snow.frustumCulled=false
  snow.layers.set(1)
  scene.add(snow)
  const towers=new T.Group()
  scene.add(towers)
  const paint=new T.MeshStandardMaterial({color:0xd6d9de,side:T.DoubleSide})
  const mast=new T.CylinderGeometry(.14,.31,12,10)
  const blade=new T.Shape()
  blade.moveTo(0,.13);blade.lineTo(.23,1.2);blade.lineTo(.06,5.3);blade.lineTo(-.025,5.34);blade.lineTo(-.11,1.4);blade.closePath()
  const fin=new T.ShapeGeometry(blade)
  const turbines=Array.from({length:7},(_,i)=>{
    const turbine=new T.Group()
    turbine.add(new T.Mesh(mast,paint))
    const rotor=new T.Group()
    rotor.position.set(0,6,.43)
    rotor.add(new T.Mesh(new T.SphereGeometry(.32,10,8),paint))
    for(let b=0;b<3;b++){
      const mesh=new T.Mesh(fin,paint)
      mesh.rotation.z=b*2*Math.PI/3
      rotor.add(mesh)
    }
    turbine.add(rotor)
    turbine.rotation.y=-.55
    towers.add(turbine)
    return {turbine,rotor,phase:i*3.91}
  })
  return (d:number,stage:number,t:number,blend:number)=>{
    const climate=stage%4
    const chill=climate===1?1-blend:climate===0?blend:0
    snow.visible=chill>0
    if(snow.visible){
      snow.material.opacity=.72*chill
      for(let i=0;i<flakes.length;i+=3){
        flakes[i]=(noise(i)-.5)*40+Math.sin(t*.4+i)
        flakes[i+1]=15-((noise(i+1)*21+t*2.8)%21)
        flakes[i+2]=10-((noise(i+2)*52+52-d%52)%52)
      }
      geometry.attributes.position.needsUpdate=true
    }
    towers.visible=climate===3
    if(towers.visible)turbines.forEach(({turbine,rotor,phase},i)=>{
      turbine.position.set(i%2?-11:11,1.6,15-((i*24+168-d%168)%168))
      rotor.rotation.z=t*.72+phase
    })
  }
}
