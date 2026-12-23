/** Short confirmation tick for a completed set. No-op where vibration is unsupported (iOS Safari). */
export function tapHaptic() {
  try {
    navigator.vibrate?.(12)
  } catch {
    // unsupported
  }
}

export function vibrateRestOver() {
  try {
    navigator.vibrate?.([80, 60, 80])
  } catch {
    // unsupported
  }
}

let audio: AudioContext | undefined
/** Call from a tap, so the browser allows the sound later. */
export function readySound() {
  try {
    audio ??= new AudioContext()
    void audio.resume()
  } catch {
    // unsupported
  }
}
/** Two short tones: iPhones cannot vibrate from a web app. */
export function beep() {
  if (!audio) return
  for (const [at, hz] of [[0, 660], [0.18, 880]] as const) {
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    const t = audio.currentTime + at
    osc.frequency.value = hz
    gain.gain.setValueAtTime(0.15, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15)
    osc.connect(gain).connect(audio.destination)
    osc.start(t)
    osc.stop(t + 0.16)
  }
}
