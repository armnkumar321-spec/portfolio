// Synthesized air rush and turbine harmonics. Keep quiet until explicitly enabled.
export function engineSound(context:AudioContext){
  const mix=context.createGain()
  mix.gain.value=0
  mix.connect(context.destination)
  const wind=context.createBufferSource()
  const buffer=context.createBuffer(1,context.sampleRate*3,context.sampleRate)
  const raw=buffer.getChannelData(0)
  let v=0
  for(let i=0;i<raw.length;i++){
    v=v*.96+(Math.random()-.5)*.08
    raw[i]=v
  }
  wind.buffer=buffer;wind.loop=true
  const filter=context.createBiquadFilter()
  filter.type='lowpass'
  wind.connect(filter).connect(mix);wind.start()
  const engines=[68,69.4,208,430].map((hz,i)=>{
    const source=context.createOscillator(),amp=context.createGain()
    amp.gain.value=i<2?.022:.007
    source.frequency.value=hz
    source.connect(amp).connect(mix);source.start()
    return {source,hz}
  })
  return {
    set(speed:number){
      const now=context.currentTime
      mix.gain.setTargetAtTime(speed?.43:0,now,.15)
      filter.frequency.setTargetAtTime(390+speed*32,now,.35)
      for(const {source,hz} of engines)source.frequency.setTargetAtTime(hz*(.75+speed*.018),now,.4)
    },
    dispose(){
      engines.forEach(({source})=>source.stop())
      wind.stop();mix.disconnect()
    }
  }
}
