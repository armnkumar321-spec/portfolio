export const worlds=[
  {name:'Dawn Strait',sky:0x293f55,horizon:0xffc389,water:0x254452,rock:0x70594a,sun:0.115,snow:18},
  {name:'Polar Sound',sky:0x133b64,horizon:0xbfe0ef,water:0x276477,rock:0x536776,sun:0.32,snow:3},
  {name:'Copper Canyon',sky:0x416484,horizon:0xffd4a2,water:0x536259,rock:0xb16a45,sun:0.21,snow:40},
  {name:'Blue Hour',sky:0x09152e,horizon:0xa58392,water:0x1c2d49,rock:0x37394f,sun:0.055,snow:13}
]
export const modes=['Cruise','Arcade','Hyper'] as const
export type Style=typeof modes[number]
export const size=9
export const gap=42
export const clamp=(n:number,m:number)=>Math.max(-m,Math.min(n,m))
export function noise(seed:number){
  const v=Math.sin(seed*78.233+12.9898)*43758.5453
  return v-Math.floor(v)
}
export function target(index:number,seed:number){
  const sector=Math.floor(index/size),step=index%size
  const key=seed+index*7
  const angle=step*.83+sector*1.3+noise(seed+sector)*6
  const x=step===0?0:Math.sin(angle)*2.75+(noise(key)-.5)*1.1
  const y=step===0?0:Math.cos(angle*1.55)*1.5+(noise(key+1)-.5)*.7
  return [x,y,44+index*gap]
}
export function velocity(style:Style,index:number){
  const stage=Math.floor(index/size)
  return style==='Cruise'?14:Math.min(34,17+stage*1.6+(index%size)*.55)*(style==='Hyper'?1.32:1)
}
export function initial(seed=0){
  return {seed,x:0,y:0,tx:0,ty:0,d:0,score:0,combo:0,index:0,hits:0,perfect:0,peak:0,
    visited:[] as number[],targets:Array.from({length:4},(_,i)=>target(i,seed))}
}
export type FlightState=ReturnType<typeof initial>
export function cross(g:FlightState,style:Style,count:number){
  const [x,y]=g.targets.shift()!
  const offset=Math.hypot(g.x-x,g.y-y)
  const perfect=offset<.6,hit=offset<1.7
  const project=g.index%count
  if(hit){
    g.hits++
    if(!g.visited.includes(project))g.visited.push(project)
    if(perfect)g.perfect++
  }
  g.combo=hit?g.combo+1:0
  g.peak=Math.max(g.peak,g.combo)
  const points=(perfect?150:100)*Math.min(5,g.combo)*(style==='Hyper'?2:1)
  g.score+=points
  g.index++
  g.targets.push(target(g.index+3,g.seed))
  return {hit,perfect,points,project}
}

const key='infinity:checkpoint:1'
export function checkpoint(state:FlightState,style:Style,origin:number){
  if(!state.index)return
  const {index,score,seed,visited,combo,hits,perfect,peak,x,y}=state
  try{localStorage.setItem(key,JSON.stringify({index,score,seed,visited,combo,hits,perfect,peak,x,y,style,origin}))}catch{/* private browsing */}
}
export function clearCheckpoint(){try{localStorage.removeItem(key)}catch{/* storage unavailable */}}
export function loadCheckpoint(){
  try{
    const data=JSON.parse(localStorage.getItem(key)||'null')
    if(!data)return null
    const {index,score,seed,visited,combo,hits,perfect,peak,x,y,style,origin}=data
    if(!modes.includes(style)||!worlds[origin]||!Number.isInteger(origin)||!Array.isArray(visited))return null
    if(![index,score,seed,combo,hits,perfect,peak,...visited].every(v=>Number.isSafeInteger(v)&&v>=0))return null
    if(!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)>3.5||Math.abs(y)>2.1)return null
    const state:FlightState={index,score,seed,visited,combo,hits,perfect,peak,x,y,tx:x,ty:y,d:44+(index-1)*gap,targets:Array.from({length:4},(_,j)=>target(index+j,seed))}
    return {style:style as Style,origin:origin as number,state}
  }catch{return null}
}
