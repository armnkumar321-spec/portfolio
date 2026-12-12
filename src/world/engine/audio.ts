// Tiny procedural sound kit (no audio files): engine hum, horn, bumps and chimes.
export class Sound {
  private ctx: AudioContext | null = null
  private master!: GainNode
  private eng?: { a: OscillatorNode; b: OscillatorNode; f: BiquadFilterNode; g: GainNode }
  private noise?: AudioBuffer
  private last = 0
  private budget = 0
  muted: boolean

  constructor(muted: boolean) { this.muted = muted }

  /** Must run inside a user gesture (the Start button). */
  init() {
    if (this.ctx) { void this.ctx.resume(); return }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    const ctx = new AC()
    this.ctx = ctx
    this.master = ctx.createGain(); this.master.gain.value = this.muted ? 0 : 0.7; this.master.connect(ctx.destination)
    const g = ctx.createGain(); g.gain.value = 0
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; f.Q.value = 2
    const a = ctx.createOscillator(); a.type = 'sawtooth'; a.frequency.value = 55
    const b = ctx.createOscillator(); b.type = 'square'; b.frequency.value = 27
    const bg = ctx.createGain(); bg.gain.value = 0.5
    a.connect(f); b.connect(bg).connect(f); f.connect(g).connect(this.master)
    a.start(); b.start()
    this.eng = { a, b, f, g }
    const len = ctx.sampleRate * 0.3, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2
    this.noise = buf
  }

  dispose() { void this.ctx?.close(); this.ctx = null }

  setMuted(m: boolean) {
    this.muted = m
    if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.7, this.ctx.currentTime, 0.05)
  }

  engine(speed: number, throttle: number, boost: boolean) {
    if (!this.ctx || !this.eng) return
    const t = this.ctx.currentTime, s = Math.min(1, Math.abs(speed) / 21), th = Math.abs(throttle)
    const freq = 48 + s * 120 + th * 14 + (boost && th ? 18 : 0)
    this.eng.a.frequency.setTargetAtTime(freq, t, 0.08)
    this.eng.b.frequency.setTargetAtTime(freq / 2, t, 0.08)
    this.eng.f.frequency.setTargetAtTime(380 + s * 900 + th * 300, t, 0.1)
    this.eng.g.gain.setTargetAtTime(0.025 + th * 0.035 + s * 0.03, t, 0.1)
  }

  /** Called on fresh contacts; rate-limited so a collapsing wall doesn't roar. */
  impact(strength: number, kind: 'letter' | 'cube' | 'pin' | 'ball' | 'cone' | 'car') {
    if (!this.ctx || !this.noise || this.muted) return
    const now = this.ctx.currentTime
    this.budget = Math.max(0, this.budget - (now - this.last) * 14); this.last = now
    if (this.budget > 10) return
    this.budget++
    const src = this.ctx.createBufferSource(); src.buffer = this.noise
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4
    f.frequency.value = { letter: 220, cube: 480, pin: 1500, ball: 160, cone: 900, car: 140 }[kind] * (0.85 + Math.random() * 0.3)
    const g = this.ctx.createGain(); g.gain.value = Math.min(1, strength / 9) * 0.55
    src.playbackRate.value = kind === 'pin' ? 1.6 : 1
    src.connect(f).connect(g).connect(this.master); src.start()
  }

  private tone(freq: number, at: number, dur: number, type: OscillatorType, vol: number) {
    if (!this.ctx) return
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(), t = this.ctx.currentTime + at
    o.type = type; o.frequency.value = freq
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.05)
  }
  horn() { this.tone(392, 0, 0.32, 'square', 0.07); this.tone(494, 0, 0.32, 'square', 0.06) }
  blip() { this.tone(880, 0, 0.12, 'sine', 0.08) }
  chime() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, i * 0.08, 0.35, 'triangle', 0.08)) }
}
