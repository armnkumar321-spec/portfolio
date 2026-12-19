import * as T from 'three'

export function flight(canvas:HTMLCanvasElement){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
  const scene=new T.Scene()
  scene.fog=new T.FogExp2(0xc75870,.012)
  const camera=new T.PerspectiveCamera(56,1,.1,260)
  camera.position.set(0,1,10)
  const flat=(color:number)=>new T.MeshBasicMaterial({color})
  const metal=(color:number)=>new T.MeshStandardMaterial({color,roughness:.38,metalness:.45,flatShading:true})
  const add=<M extends T.Material>(parent:T.Object3D,g:T.BufferGeometry,m:M,x=0,y=0,z=0)=>{
    const mesh=new T.Mesh(g,m);mesh.position.set(x,y,z);parent.add(mesh);return mesh
  }
  scene.add(new T.HemisphereLight(0xffeaff,0x5544fa,2))
  const light=new T.DirectionalLight(0xffab72,4)
  light.position.set(-4,7,-5);scene.add(light)
  const ocean=add(scene,new T.PlaneGeometry(300,240),new T.ShaderMaterial({
    uniforms:{travel:{value:0}},
    vertexShader:'varying vec3 p; void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader:`varying vec3 p;uniform float travel;
    void main(){
      vec2 uv=vec2(p.x,p.z-travel);
      float noise=sin(uv.y*12.+sin(uv.x*3.))+sin(uv.y*5.+uv.x);
      float glow=exp(-abs(p.x+noise*.75)/3.);
      vec2 grid=abs(fract(uv/4.-.5)-.5)/fwidth(uv/4.);
      float line=1.-smoothstep(0.,1.2,min(grid.x,grid.y));
      vec3 col=vec3(.025,.042,.135)+vec3(.22,.09,.38)*line+vec3(.85,.22,.08)*glow*(.32+noise*.13);
      gl_FragColor=vec4(mix(col,vec3(1.,.39,.31),smoothstep(10.,140.,-p.z)),1.);
    }`
  }),0,-4,-100)
  ocean.rotation.x=-Math.PI/2
  const mountain=new T.ConeGeometry(1,1,6)
  const rock=metal(0x26183f)
  const cliffs=new T.InstancedMesh(mountain,rock,144)
  scene.add(cliffs)
  const tmp=new T.Object3D()
  const hills=Array.from({length:144},(_,i)=>{
    const r=4+Math.random()*8
    return {x:(i%2?1:-1)*(9+r+Math.random()*26),z:i*1.32,r,h:4+Math.random()*14}
  })
  const ship=new T.Group();scene.add(ship)
  const hull=metal(0xc1d4fa),dark=metal(0x182447),ice=flat(0x83ffff),orange=flat(0xff581a)
  const body=add(ship,new T.OctahedronGeometry(1),hull)
  body.scale.set(.56,.38,1.85)
  const glass=add(ship,new T.SphereGeometry(1,12,8),dark,0,.24,-.22)
  glass.scale.set(.32,.25,.78)
  for(const side of [-1,1]){
    const wing=new T.Shape()
    wing.moveTo(.16,-1.3);wing.lineTo(1.87,1.04);wing.lineTo(.33,.64);wing.closePath()
    const blade=add(ship,new T.ExtrudeGeometry(wing,{depth:.06,bevelThickness:.035,bevelSize:.035,bevelSegments:1}),hull)
    blade.rotation.x=Math.PI/2;blade.scale.x=side
    const fin=add(ship,new T.BoxGeometry(.08,.75,.77),orange,side*.83,.27,.52)
    fin.rotation.z=-side*.44;fin.rotation.x=.5
    const pod=add(ship,new T.CylinderGeometry(.21,.13,1.76,8),dark,side*.53,0,.25)
    pod.rotation.x=Math.PI/2
    add(ship,new T.CircleGeometry(.175,16),ice,side*.53,0,1.14)
    const jet=add(ship,new T.ConeGeometry(.145,1.32,12),new T.MeshBasicMaterial({color:0x22eeff,transparent:true,opacity:.65,blending:T.AdditiveBlending}),side*.53,0,1.8)
    jet.rotation.x=Math.PI/2
    add(ship,new T.BoxGeometry(.11,.09,.48),ice,side*1.67,0,.86)
  }
  ship.scale.setScalar(.74)
  const gates=Array.from({length:4},()=>{
    const ring=new T.Group();scene.add(ring)
    add(ring,new T.TorusGeometry(1.83,.13,8,64),dark)
    add(ring,new T.TorusGeometry(1.7,.06,8,64),ice)
    add(ring,new T.TorusGeometry(1.88,.045,8,64),flat(0xffffff),0,0,.13)
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4
      add(ring,new T.BoxGeometry(.25,.48,.28),orange,1.96*Math.cos(a),1.96*Math.sin(a)).rotation.z=a
    }
    return ring
  })
  const points=new T.BufferGeometry()
  const sparks=new Float32Array(360*3)
  for(let i=0;i<sparks.length;i+=3){
    sparks[i]=(Math.random()-.5)*54;sparks[i+1]=Math.random()*22-4;sparks[i+2]=-Math.random()*80
  }
  points.setAttribute('position',new T.BufferAttribute(sparks,3))
  const dust=new T.Points(points,new T.PointsMaterial({color:0xffe6d3,size:.08}))
  scene.add(dust)
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
    renderer.setSize(w,h,false)
    camera.aspect=w/h
    camera.fov=Math.max(54,2*Math.atan(.51/camera.aspect)*180/Math.PI)
    camera.updateProjectionMatrix()
  }
  resize()
  const observer=new ResizeObserver(resize);observer.observe(canvas)
  function render(distance:number,x:number,y:number,bank:number,targets:number[][],time:number){
    ship.position.set(x,y,0);ship.rotation.z=bank;ship.rotation.x=.06*Math.sin(time*2)
    ocean.material.uniforms.travel.value=distance
    hills.forEach(({x,z,r,h},i)=>{
      tmp.position.set(x,-5+h/2,15-((z+190-distance%190)%190))
      tmp.scale.set(r,h,r);tmp.rotation.y=i;tmp.updateMatrix();cliffs.setMatrixAt(i,tmp.matrix)
    })
    cliffs.instanceMatrix.needsUpdate=true
    gates.forEach((g,i)=>{
      const target=targets[i];g.visible=!!target
      if(target){g.position.set(target[0],target[1],distance-target[2]);g.rotation.z=time*.42+i}
    })
    for(let i=2;i<sparks.length;i+=3)sparks[i]=10-((i*17.347+80-distance%80)%80)
    points.attributes.position.needsUpdate=true
    renderer.render(scene,camera)
  }
  return {render,dispose(){
    observer.disconnect()
    scene.traverse(obj=>{if(obj instanceof T.Mesh||obj instanceof T.Points){obj.geometry.dispose();obj.material.dispose()}})
    renderer.dispose()
  }}
}
