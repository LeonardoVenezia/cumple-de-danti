let audioCtx: AudioContext | null = null

function getCtx(): AudioContext {
  if (!audioCtx) audioCtx = new AudioContext()
  return audioCtx
}

export function playScannerSound(): () => void {
  const ctx = getCtx()
  ctx.resume()

  const osc1 = ctx.createOscillator()
  osc1.type = 'sine'
  osc1.frequency.value = 350

  const osc2 = ctx.createOscillator()
  osc2.type = 'triangle'
  osc2.frequency.value = 350

  const lfo = ctx.createOscillator()
  lfo.type = 'sine'
  lfo.frequency.value = 4

  const lfoGain = ctx.createGain()
  lfoGain.gain.value = 200

  lfo.connect(lfoGain)
  lfoGain.connect(osc1.frequency)
  lfoGain.connect(osc2.frequency)

  const master = ctx.createGain()
  master.gain.value = 0.2

  osc1.connect(master)
  osc2.connect(master)
  master.connect(ctx.destination)

  osc1.start()
  osc2.start()
  lfo.start()

  return () => {
    master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.15)
    setTimeout(() => {
      osc1.stop()
      osc2.stop()
      lfo.stop()
    }, 200)
  }
}

export function playSuccessDing(): Promise<void> {
  const ctx = getCtx()
  ctx.resume()

  return new Promise(resolve => {
    const now = ctx.currentTime

    // Two ascending tones — classic "ding ding!" success chime
    const osc1 = ctx.createOscillator()
    osc1.type = 'sine'
    osc1.frequency.value = 880

    const osc2 = ctx.createOscillator()
    osc2.type = 'sine'
    osc2.frequency.value = 1175

    const gain1 = ctx.createGain()
    gain1.gain.setValueAtTime(0.3, now)
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.15)

    const gain2 = ctx.createGain()
    gain2.gain.setValueAtTime(0.001, now)
    gain2.gain.setValueAtTime(0.3, now + 0.1)
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.3)

    osc1.connect(gain1).connect(ctx.destination)
    osc2.connect(gain2).connect(ctx.destination)

    osc1.start(now)
    osc1.stop(now + 0.2)
    osc2.start(now + 0.1)
    osc2.stop(now + 0.35)

    setTimeout(resolve, 400)
  })
}
