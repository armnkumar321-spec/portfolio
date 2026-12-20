import * as T from 'three'

// Bridges clear the entire flight envelope, including the uppermost gate.
export function landmarks(scene:T.Scene){
  scene.fog=new T.FogExp2(0xe6c39a,.009)
  const span=new T.Group()
  scene.add(span)
  const concrete=new T.MeshStandardMaterial({color:0x86827b,roughness:.9})
  const steel=new T.MeshStandardMaterial({color:0x494845,roughness:.67})
  const white=new T.MeshStandardMaterial({color:0xe5e0d1})
  const red=new T.MeshStandardMaterial({color:0x9f3b26})
  const lamp=new T.MeshBasicMaterial({color:0xff9b74})
  const cube=new T.BoxGeometry()
  function beam(parent:T.Group,x:number,y:number,z:number,w:number,h:number,d:number,material:T.Material){
    const mesh=new T.Mesh(cube,material)
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh)
    return mesh
  }
  for(const side of [-1,1]){
    for(const x of [15,30,46])beam(span,side*x,.3,0,1.25,14.4,2.6,concrete)
    beam(span,side*15,-3,0,3.4,2.8,5,concrete)
  }
  beam(span,0,7.4,0,115,.58,3.6,steel)
  const cable=new T.CylinderGeometry(.043,.043,1,5)
  const hangers=new T.InstancedMesh(cable,steel,106)
  const pole=new T.Object3D()
  let count=0
  for(const side of [-1,1]){
    beam(span,0,7.84,1.76*side,116,.32,.12,concrete)
    for(const edge of [-1,1]){
      beam(span,side*15,6.5,edge*1.53,.88,26,.87,concrete)
      beam(span,side*15,19.64,edge*1.53,.16,.26,.16,lamp)
    }
    for(const h of [6.5,11.7,17.6])beam(span,side*15,h,0,.7,.64,3.6,concrete)
    const curve=[]
    for(let i=-26;i<=26;i++){
      const x=i*1.5
      const y=Math.abs(x)<=15?9+10*(x/15)**2:19-10*(Math.abs(x)-15)/24
      curve.push(new T.Vector3(x,y,1.55*side))
      pole.position.set(x,(7.7+y)/2,1.55*side);pole.scale.y=y-7.7;pole.updateMatrix()
      hangers.setMatrixAt(count++,pole.matrix)
    }
    const path=new T.CatmullRomCurve3(curve)
    span.add(new T.Mesh(new T.TubeGeometry(path,96,.094,5,false),steel))
  }
  span.add(hangers)
  const beacon=new T.Group()
  scene.add(beacon)
  for(let i=0;i<5;i++){
    const section=new T.Mesh(new T.CylinderGeometry(1-i*.1,1.1-i*.1,1.45,16),i%2?red:white)
    section.position.y=-3.8+i*1.45
    beacon.add(section)
  }
  beam(beacon,0,2.85,0,1.65,.24,1.65,steel)
  const lantern=new T.Mesh(new T.CylinderGeometry(.48,.48,.9,12),new T.MeshBasicMaterial({color:0xffeca3}))
  lantern.position.y=3.4;beacon.add(lantern)
  const roof=new T.Mesh(new T.ConeGeometry(.8,.58,12),steel)
  roof.position.y=4.09;beacon.add(roof)
  const shoal=new T.Mesh(new T.IcosahedronGeometry(1,1),concrete)
  shoal.scale.set(3.7,1.5,2.8);shoal.position.y=-4;beacon.add(shoal)
  return (distance:number,idle:boolean)=>{
    const deck=Math.ceil((distance-102-20)/336)*336+102
    const light=Math.ceil((distance-48-20)/168)*168+48
    span.position.z=distance-deck
    span.visible=!idle&&span.position.z> -169
    beacon.position.set(Math.round((light-48)/168)%2?10:-10,0,distance-light)
    beacon.visible=!idle&&beacon.position.z> -138
  }
}
