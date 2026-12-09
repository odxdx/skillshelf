/**
 * Dewey has no voice: each line plays a few soft wood-block knocks made on the spot with Web Audio
 * (no audio files). Silent until the visitor has clicked, tapped or pressed a key, and when muted.
 */
const MUTE_KEY = 'skillshelf-guide-muted'

let unlocked = false
const UNLOCK = ['pointerdown', 'keydown', 'touchstart'] as const
const unlock = () => {
  unlocked = true
  for (const e of UNLOCK) window.removeEventListener(e, unlock, true)
}
for (const e of UNLOCK) window.addEventListener(e, unlock, { capture: true, passive: true })

export const isMuted = () => localStorage.getItem(MUTE_KEY) === '1'
export function setMuted(m: boolean) {
  if (m) localStorage.setItem(MUTE_KEY, '1')
  else localStorage.removeItem(MUTE_KEY)
}

let ctx: AudioContext | null = null
export function knock(text: string) {
  if (!unlocked || isMuted()) return
  try {
    ctx ??= new AudioContext()
  } catch {
    return
  }
  void ctx.resume()
  const n = Math.min(5, Math.max(2, Math.ceil(text.split(/\s+/).length / 3)))
  let t = ctx.currentTime + 0.02
  for (let i = 0; i < n; i++) {
    // a hollow knock: a sine that drops fast, like tapping a shelf
    const osc = ctx.createOscillator()
    const env = ctx.createGain()
    const f = 210 + Math.random() * 140 + (i === n - 1 ? -40 : 0)
    osc.type = 'sine'
    osc.frequency.setValueAtTime(f * 1.6, t)
    osc.frequency.exponentialRampToValueAtTime(f, t + 0.03)
    env.gain.setValueAtTime(0.0001, t)
    env.gain.exponentialRampToValueAtTime(0.12, t + 0.005)
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.12)
    osc.connect(env).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.13)
    t += 0.11 + Math.random() * 0.05
  }
}
