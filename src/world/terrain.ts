import * as T from 'three'
import {noise,worlds} from './course'

// Shared tileable noise field for cloud layers, wind ripples and rock strata.
const field=`
uniform sampler2D grain,reflection;
uniform mat4 projectReflection;
uniform vec3 sky,horizon,water,rock;
uniform float heightSun,travel,clockT,snow,dusk;
varying vec3 p;
float n(vec2 q){return texture2D(grain,q/256.).r;}
float fb(vec2 q){
  mat2 m=mat2(1.57,1.27,-1.27,1.57);
  float v=.52*n(q); q=m*q;
  v+=.26*n(q); q=m*q;
  v+=.13*n(q); q=m*q;
  return v+.07*n(q);
}
vec3 sunDir(){return normalize(vec3(.14,heightSun,-1.));}
vec3 atmosphere(vec3 rd){
  float light=max(dot(rd,sunDir()),0.);
  vec3 base=mix(horizon,sky,1.-exp(-max(0.,rd.y)*4.8));
  vec3 warmth=vec3(1.,.75,.44);
  return base+mix(warmth,vec3(.54,.7,.9),dusk)*(.42*pow(light,24.)+.65*pow(light,420.));
}
`
export function terrain(scene:T.Scene){
  const tex=new T.DataTexture(Uint8Array.from({length:256*256},(_,i)=>noise(i)*255),256,256,T.RedFormat)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipMapLinearFilter
  tex.generateMipmaps=true;tex.needsUpdate=true
  const mirror=new T.WebGLRenderTarget(512,320)
  const mirrorCamera=new T.PerspectiveCamera()
  const matrix=new T.Matrix4()
  const forward=new T.Vector3()
  const uniforms={reflection:{value:mirror.texture},projectReflection:{value:matrix},grain:{value:tex},sky:{value:new T.Color()},horizon:{value:new T.Color()},rock:{value:new T.Color()},water:{value:new T.Color()},dusk:{value:0},heightSun:{value:0},clockT:{value:0},snow:{value:0},travel:{value:0}}
  function surface(geometry:T.BufferGeometry,code:string,vertex='',normal=false){
    const material=new T.ShaderMaterial({side:T.DoubleSide,uniforms,
      vertexShader:`varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;
        ${vertex}
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader:field+`void main(){
        vec3 rd=normalize(p-cameraPosition);
        ${normal?'vec3 norm=normalize(cross(dFdx(p),dFdy(p)));':''}
        ${code}
        gl_FragColor=vec4(col,1.);
      }`
    })
    const mesh=new T.Mesh(geometry,material)
    scene.add(mesh)
    return mesh
  }
  const sky=surface(new T.SphereGeometry(225,36,22),`
    vec3 col=atmosphere(rd);
    vec2 plane=rd.xz/max(.035,rd.y+.045);
    vec2 wind=vec2(clockT*.024,-clockT*.012);
    float cloud=fb(plane*vec2(1.6,3.8)+wind);
    float detail=fb(plane*12.+wind);
    float density=smoothstep(.42,.7,cloud+.16*(detail-.5))*smoothstep(.0,.13,rd.y);
    vec3 vapor=mix(sky*.73,horizon*1.16,smoothstep(.18,.8,detail+.28-cloud*.54));
    col=mix(col,vapor,density*.9);
    float dist=length(rd-sunDir());
    col+=vec3(1.,.95,.76)*(1.-smoothstep(.021,.023,dist))*(1.-density);
    vec2 starUV=rd.xy*380.;
    float star=step(.995,n(floor(starUV)+.5))*(1.-smoothstep(.08,.43,length(fract(starUV)-.5)));
    col+=dusk*star*(1.-density)*smoothstep(.08,.4,rd.y);
    col+=.018*(n(gl_FragCoord.xy)-.5);
  `)
  sky.material.side=T.BackSide
  const sea=surface(new T.PlaneGeometry(280,220),`
    vec2 q=vec2(p.x,p.z-travel);
    float t=clockT*.32;
    float swell=fb(q*vec2(.45,2.)+vec2(t,-t));
    float ripple=fb(q*vec2(2.,11.)+swell*3.+vec2(-t,t));
    vec3 N=normalize(vec3((swell-.5)*.37,1.,(ripple-.5)*.5));
    vec3 r=reflect(rd,N);
    float fresnel=pow(1.-max(dot(-rd,N),0.),3.);
    vec4 projected=projectReflection*vec4(p,1.);
    vec2 coords=projected.xy/projected.w*.5+.5;
    coords+=vec2(swell-.5,ripple-.5)*vec2(.03,.085);
    vec3 reflected=texture2D(reflection,clamp(coords,.002,.998)).rgb;
    float shine=max(dot(r,sunDir()),0.);
    vec3 col=mix(water*(.68+.44*swell),mix(atmosphere(r),reflected,.83),.25+.63*fresnel);
    col+=vec3(1.,.78,.45)*(pow(shine,240.)*.62+pow(shine,1600.)*1.6);
    col=mix(col,horizon,smoothstep(45.,170.,-p.z));
  `)
  sea.rotation.x=-Math.PI/2
  sea.position.set(0,-4,-90)
  // Recycle adjoining strips behind the camera. Shared samples keep seams closed.
  const length=40,parts=6
  const mountainCode=`
    if(p.y< -4.)discard;
    vec2 q=vec2(p.x+.43*(p.z-travel),p.y+.2*(p.z-travel));
    float stone=fb(q*1.45);
    float strata=fb(q*vec2(.45,5.2)+stone*1.4);
    float slope=abs(norm.y);
    float dust=smoothstep(snow-2.,snow+2.,p.y+stone*5.-3.)*smoothstep(.13,.75,slope+.28*strata);
    vec3 base=mix(rock*(.3+.92*stone+.45*strata),vec3(.89,.93,.99),dust);
    float sun=max(dot(norm,normalize(vec3(.8,.58,-.44))),0.);
    vec3 col=base*(.23+sun*.93)+sky*.14;
    col*=smoothstep(-7.,1.,p.y)*.58+.42;
    float fog=1.-exp(-pow(length(p-cameraPosition)*.014,1.62));
    col=mix(col,atmosphere(rd)*.94,fog);
  `
  const strips=Array.from({length:parts},()=>({
    mesh:surface(new T.PlaneGeometry(1,1,112,44),mountainCode,'',true),id:-999
  }))
  const hash=(x:number,y:number)=>noise(x*173+y*1091)
  function value(x:number,y:number){
    const i=Math.floor(x),j=Math.floor(y)
    let a=x-i,b=y-j
    a=a*a*(3-2*a);b=b*b*(3-2*b)
    return (hash(i,j)*(1-a)+hash(i+1,j)*a)*(1-b)+(hash(i,j+1)*(1-a)+hash(i+1,j+1)*a)*b
  }
  function generate(mesh:T.Mesh,id:number){
    const pos=mesh.geometry.attributes.position
    for(let j=0;j<=44;j++)for(let i=0;i<=112;i++){
      const u=(i-56)/56,x=u*(38+64*Math.abs(u)),z=(id+j/44)*length
      const ridge=1-Math.abs(2*value(x*.046,z*.037)-1)
      const slope=Math.max(0,Math.abs(x)-7-7*value(x*.04,z*.06))
      const elevation=6+ridge*11+value(x*.025,z*.027)*23+value(x*.16,z*.15)*6+value(x*.49,z*.44)*2
      const mesa=Math.min(1,Math.max(0,(value(0,z*.009)-.38)*3))
      const incline=Math.min(1,slope/49)
      const h=-6+(incline*(1-mesa)+mesa*Math.pow(incline,.71))*elevation
      pos.setXYZ(j*113+i,x,h,-j/44*length)
    }
    pos.needsUpdate=true
    mesh.geometry.computeBoundingSphere()
  }
  const from=new T.Color(),to=new T.Color()
  function update(distance:number,stage:number,time:number,blend:number){
    const a=worlds[stage%4],b=worlds[(stage+1)%4]
    for(const key of ['sky','water','rock','horizon'] as const)
      uniforms[key].value.copy(from.set(a[key]).convertLinearToSRGB()).lerp(to.set(b[key]).convertLinearToSRGB(),blend)
    if(scene.fog)scene.fog.color.copy(uniforms.horizon.value).convertSRGBToLinear()
    uniforms.heightSun.value=T.MathUtils.lerp(a.sun,b.sun,blend)
    uniforms.snow.value=T.MathUtils.lerp(a.snow,b.snow,blend)
    uniforms.travel.value=distance%4096
    uniforms.clockT.value=time
    uniforms.dusk.value=stage%4===3?1-blend:stage%4===2?blend:0
    const first=Math.floor((distance-15)/length)
    for(let j=first;j<first+parts;j++){
      const strip=strips[(j+parts)%parts]
      if(strip.id!==j){generate(strip.mesh,j);strip.id=j}
      strip.mesh.position.z=distance-j*length
    }
  }
  function reflect(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera){
    mirrorCamera.copy(camera)
    mirrorCamera.layers.set(0)
    mirrorCamera.position.y=-8-camera.position.y
    camera.getWorldDirection(forward)
    forward.y*=-1
    mirrorCamera.up.set(0,1,0).applyQuaternion(camera.quaternion)
    mirrorCamera.up.y*=-1
    mirrorCamera.lookAt(forward.add(mirrorCamera.position))
    mirrorCamera.updateMatrixWorld()
    matrix.multiplyMatrices(mirrorCamera.projectionMatrix,mirrorCamera.matrixWorldInverse)
    sea.visible=false
    renderer.setRenderTarget(mirror)
    renderer.render(scene,mirrorCamera)
    renderer.setRenderTarget(null)
    sea.visible=true
  }
  return {update,reflect,dispose:()=>{tex.dispose();mirror.dispose()}}
}
