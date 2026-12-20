import * as T from 'three'

export function aircraft(){
  const root=new T.Group()
  const paint=(color:number,metalness=.32)=>new T.MeshStandardMaterial({color,metalness,roughness:.57,side:T.DoubleSide})
  const airframe=paint(0x8998a1),trim=paint(0x47555f),steel=paint(0x31383e,.62),black=paint(0x161b1c)
  const hot=new T.MeshBasicMaterial({color:0xffad60})
  const flames:T.Mesh[]=[]
  const add=(geometry:T.BufferGeometry,material:T.Material,x=0,y=0,z=0)=>{
    const part=new T.Mesh(geometry,material)
    part.position.set(x,y,z);root.add(part);return part
  }
  // Elliptic cross sections along the fuselage, ordered nose to exhaust.
  function loft(sections:number[][],mat:T.Material,x=0){
    const v:number[]=[],idx:number[]=[]
    sections.forEach(([z,w,h,y],i)=>{
      for(let j=0;j<24;j++){
        const t=j*Math.PI/12
        v.push(x+w*Math.cos(t),y+h*Math.sin(t),z)
        if(i){
          const k=i*24+j,l=i*24+(j+1)%24
          idx.push(k-24,l-24,k,l-24,l,k)
        }
      }
    })
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(v,3))
    geo.setIndex(idx);geo.computeVertexNormals()
    return add(geo,mat)
  }
  loft([[-3.4,.008,.01,0],[-2.65,.18,.165,0],[-2,.24,.24,.025],[-1.3,.34,.31,.02],[-.4,.64,.32,0],[.4,.71,.3,0],[1.45,.55,.22,0],[2,.22,.1,0]],airframe)
  loft([[-3.42,.01,.01,0],[-2.7,.18,.165,0]],trim)
  loft([[-2.29,.05,.07,.14],[-1.8,.195,.22,.25],[-1.4,.215,.25,.28],[-.97,.197,.2,.29],[-.61,.15,.11,.26]],paint(0x193244,.22))
  loft([[-.8,.18,.15,.265],[-.25,.18,.13,.25],[1.72,.062,.06,.16]],trim)
  const thin=(poly:number[][],depth:number,mat:T.Material)=>{
    const shape=new T.Shape(poly.map(([x,y])=>new T.Vector2(x,y)))
    return add(new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false}),mat)
  }
  const glowCanvas=document.createElement('canvas')
  glowCanvas.width=glowCanvas.height=96
  const c=glowCanvas.getContext('2d')!
  const grad=c.createRadialGradient(48,48,0,48,48,48)
  grad.addColorStop(0,'#ffffef');grad.addColorStop(.21,'#ffb457');grad.addColorStop(.46,'#f35a192c');grad.addColorStop(1,'#ff480000')
  c.fillStyle=grad;c.fillRect(0,0,96,96)
  const map=new T.CanvasTexture(glowCanvas)
  for(const side of [-1,1]){
    const x=side*.34
    loft([[-1.18,.18,.16,-.08],[-.5,.31,.29,-.055],[.4,.34,.31,0],[1.3,.302,.283,.015],[1.85,.258,.25,0]],airframe,x)
    loft([[1.56,.29,.27,0],[1.76,.28,.26,0],[1.8,.26,.253,0],[2.17,.21,.21,0]],steel,x)
    for(const z of [1.68,1.78,2.16]){
      add(new T.TorusGeometry(z>2?.21:.273,.018,6,28),trim,x,0,z)
    }
    add(new T.CircleGeometry(.205,32),black,x,0,2.17)
    add(new T.CircleGeometry(.162,32),hot,x,0,2.18)
    const glow=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
    glow.position.set(x,0,2.22);glow.scale.setScalar(1.45);root.add(glow)
    const flame=add(new T.ConeGeometry(.16,1,16),new T.MeshBasicMaterial({color:0xff9c49,transparent:true,opacity:.4,depthWrite:false,blending:T.AdditiveBlending}),x,0,2.68)
    flame.rotation.x=Math.PI/2;flames.push(flame)
    function panel(points:number[][],height:number,m=airframe,thickness=.05){
      const wing=thin(points,thickness,m)
      wing.rotation.x=Math.PI/2;wing.scale.x=side;wing.position.y=height
    }
    panel([[.33,-1.17],[2.39,.64],[2.34,1.03],[.38,1.12]],.09)
    panel([[.7,.65],[2.3,.9],[2.26,1.02],[.7,1.08]],.096,trim,.012)
    panel([[.65,1.1],[1.5,2.03],[1.4,2.29],[.47,1.96]],-.025)
    panel([[.6,1.15],[1.38,2.14],[.6,1.88]],-.017,trim,.01)
    const tail=thin([[.53,0],[1.41,1.11],[1.89,1.05],[1.96,.04]],.065,trim)
    tail.rotation.y=-Math.PI/2;tail.rotation.x=0;tail.rotateX(side*.33);tail.position.set(side*.57,.1,0)
    const cap=thin([[1.33,1.01],[1.41,1.115],[1.9,1.055],[1.91,.955]],.078,airframe)
    cap.quaternion.copy(tail.quaternion);cap.position.copy(tail.position)
    const rail=add(new T.CylinderGeometry(.034,.045,.92,8),trim,side*2.34,.07,.78)
    rail.rotation.x=Math.PI/2
    add(new T.SphereGeometry(.045,8,6),new T.MeshBasicMaterial({color:side>0?0x55ffc0:0xff2e14}),side*2.34,.07,1.26)
  }
  root.scale.setScalar(.71)
  return {root,update(t:number,boost:number){
    for(const part of flames){
      part.scale.y=.42+boost*1.6+.07*Math.sin(t*56)
      part.position.z=2.18+part.scale.y*.5
    }
  },dispose:()=>map.dispose()}
}
