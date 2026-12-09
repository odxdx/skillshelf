/**
 * Dewey, Skillshelf's guide: a small walking bookcase built in code from three.js primitives
 * (boxes, cylinders, spheres, a torus for the glasses). No model files, nothing to license.
 *
 * Loaded lazily by Guide.tsx. It looks toward the pointer, bobs and blinks, and on poke() pulls a
 * book off its shelf, hops and puts it back. With reduced motion it holds still and only redraws
 * when something changes.
 */
import {
  AmbientLight,
  BoxGeometry,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  TorusGeometry,
  WebGLRenderer,
} from 'three'

type Options = {
  canvas: HTMLCanvasElement
  /** element the gaze is measured from */
  anchor: HTMLElement
  reducedMotion: boolean
  /** 0..1, how open the mouth is right now (read each frame) */
  mouth: () => number
}

export type Dewey = { poke: () => void; dispose: () => void }

const WOOD = '#8a5a2b'
const WOOD_DARK = '#5e3b1a'
const SPINES = ['#f2b84b', '#d9654b', '#4f8fbf', '#6fae6a', '#c9a6e8', '#eceef2', '#e08a3c', '#3f6f8f']

const mat = (color: string, roughness = 0.7, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness })
const box = (w: number, h: number, d: number, m: MeshStandardMaterial) => new Mesh(new BoxGeometry(w, h, d), m)
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

export function startDewey({ canvas, anchor, reducedMotion, mouth }: Options): Dewey {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
  const scene = new Scene()
  const camera = new PerspectiveCamera(30, 1, 0.1, 50)
  camera.position.set(0, 0.35, 6.2)
  camera.lookAt(0, 0.15, 0)

  scene.add(new HemisphereLight('#fff3dc', '#2a2420', 1.4))
  scene.add(new AmbientLight('#ffffff', 0.25))
  const key = new DirectionalLight('#ffe2b0', 2.2)
  key.position.set(2.5, 3.5, 4)
  scene.add(key)

  const wood = mat(WOOD, 0.75)
  const woodDark = mat(WOOD_DARK, 0.85)
  const brass = mat('#d8a845', 0.3, 1)
  const white = mat('#fbf7ef', 0.4)
  const ink = mat('#15171c', 0.5)

  /* ---- the body: a two-shelf bookcase ---- */
  const dewey = new Group()
  scene.add(dewey)
  const body = new Group()
  dewey.add(body)

  const W = 1.5
  const H = 1.7
  const D = 0.7
  const T = 0.09
  body.add(box(W, T, D, wood), box(W, T, D, wood), box(T, H, D, wood), box(T, H, D, wood), box(W, H, 0.05, woodDark))
  const [top, bottom, left, right, back] = body.children as Mesh[]
  top.position.y = H / 2
  bottom.position.y = -H / 2
  left.position.x = -W / 2 + T / 2
  right.position.x = W / 2 - T / 2
  back.position.z = -D / 2 + 0.03
  const mid = box(W - 2 * T, T * 0.8, D, wood)
  body.add(mid)
  // a crown moulding on top
  const crown = box(W + 0.12, 0.1, D + 0.1, woodDark)
  crown.position.y = H / 2 + 0.08
  body.add(crown)

  // books on both shelves, with one gap on the top shelf: the book Dewey hands out
  const books: Mesh[] = []
  let pulled: Mesh | null = null
  const shelf = (y: number, gapAt: number) => {
    let x = -W / 2 + T + 0.03
    let i = 0
    while (x < W / 2 - T - 0.1) {
      const w = 0.1 + ((i * 37) % 5) * 0.015
      const h = 0.5 + ((i * 53) % 4) * 0.05
      const b = box(w, h, D * 0.75, mat(SPINES[(i + Math.round(y * 10)) % SPINES.length], 0.6))
      b.position.set(x + w / 2, y + h / 2, 0.02)
      if (i === 4 && y < 0) b.rotation.z = 0.22 // one leaning book, because there always is one
      if (i === gapAt) pulled = b
      body.add(b)
      books.push(b)
      x += w + 0.012
      i++
    }
  }
  shelf(T * 0.4, 5)
  shelf(-H / 2 + T / 2, -1)

  /* ---- the face, on the crown: eyes behind round brass glasses ---- */
  const face = new Group()
  face.position.set(0, H / 2 + 0.42, 0.1)
  dewey.add(face)
  const head = box(1.05, 0.62, 0.55, wood)
  face.add(head)
  const eyes: Group[] = []
  const lids: Mesh[] = []
  for (const s of [-1, 1]) {
    const eye = new Group()
    eye.position.set(s * 0.24, 0.05, 0.28)
    const ball = new Mesh(new SphereGeometry(0.15, 24, 16), white)
    ball.scale.z = 0.5
    const pupil = new Mesh(new SphereGeometry(0.065, 16, 12), ink)
    pupil.position.z = 0.07
    eye.add(ball, pupil)
    face.add(eye)
    eyes.push(eye)
    const lid = new Mesh(new SphereGeometry(0.155, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), wood)
    lid.position.copy(eye.position)
    lid.scale.set(1, 0.02, 0.55)
    lid.position.y += 0.02
    face.add(lid)
    lids.push(lid)
    const rim = new Mesh(new TorusGeometry(0.19, 0.022, 10, 32), brass)
    rim.position.set(s * 0.24, 0.05, 0.33)
    face.add(rim)
  }
  const bridge = new Mesh(new CylinderGeometry(0.018, 0.018, 0.1, 8), brass)
  bridge.rotation.z = Math.PI / 2
  bridge.position.set(0, 0.08, 0.33)
  face.add(bridge)
  const mouthMesh = box(0.22, 0.04, 0.04, ink)
  mouthMesh.position.set(0, -0.18, 0.28)
  face.add(mouthMesh)

  /* ---- little legs and arms ---- */
  const legs: Mesh[] = []
  for (const s of [-1, 1]) {
    const leg = new Mesh(new CylinderGeometry(0.07, 0.06, 0.35, 12), woodDark)
    leg.position.set(s * 0.42, -H / 2 - 0.2, 0)
    const foot = box(0.22, 0.08, 0.3, woodDark)
    foot.position.y = -0.2
    foot.position.z = 0.05
    leg.add(foot)
    dewey.add(leg)
    legs.push(leg)
  }
  const arms: Group[] = []
  for (const s of [-1, 1]) {
    const arm = new Group()
    arm.position.set(s * (W / 2 + 0.03), 0.25, 0)
    const limb = new Mesh(new CylinderGeometry(0.05, 0.05, 0.6, 10), woodDark)
    limb.position.y = -0.3
    const hand = new Mesh(new SphereGeometry(0.08, 12, 10), woodDark)
    hand.position.y = -0.62
    arm.add(limb, hand)
    arm.rotation.z = s * 0.25
    dewey.add(arm)
    arms.push(arm)
  }
  dewey.position.y = -0.05

  /* ---- pointer gaze ---- */
  let gx = 0
  let gy = 0
  let tx = 0
  let ty = 0
  const onPointer = (e: PointerEvent) => {
    const r = anchor.getBoundingClientRect()
    tx = clamp((e.clientX - (r.left + r.width / 2)) / 500, -1, 1)
    ty = clamp((e.clientY - (r.top + r.height / 2)) / 400, -1, 1)
    if (reducedMotion) draw(performance.now())
  }
  window.addEventListener('pointermove', onPointer, { passive: true })

  /* ---- size ---- */
  const resize = () => {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  const ro = new ResizeObserver(() => {
    resize()
    draw(performance.now())
  })
  ro.observe(canvas)
  resize()

  /* ---- animation ---- */
  let pokeAt = -1e9
  let nextBlink = 1500
  const POKE_MS = 1400
  const book = pulled as Mesh | null
  const bookHome = book ? book.position.clone() : null

  function draw(now: number) {
    const k = reducedMotion ? 1 : 0.12
    gx += (tx - gx) * k
    gy += (ty - gy) * k
    dewey.rotation.y = gx * 0.45
    face.rotation.x = gy * 0.2
    for (const eye of eyes) {
      eye.children[1].position.x = gx * 0.05
      eye.children[1].position.y = -gy * 0.045
    }

    const t = now / 1000
    const breathe = reducedMotion ? 0 : Math.sin(t * 2) * 0.03
    body.scale.y = 1 + breathe * 0.4
    face.position.y = 1.27 + breathe

    // blink: shut for 130 ms every few seconds
    let lid = 0.02
    if (!reducedMotion) {
      if (now > nextBlink + 130) nextBlink = now + 2600 + Math.random() * 3000
      if (now > nextBlink) lid = 1
    }
    for (const l of lids) l.scale.y = lid

    // talking
    mouthMesh.scale.y = 1 + mouth() * 3.5

    // poke: hop, wave and hand out the book from the gap
    const p = reducedMotion ? 0 : clamp((now - pokeAt) / POKE_MS, 0, 1)
    const active = p > 0 && p < 1
    const hop = active ? Math.sin(p * Math.PI) : 0
    dewey.position.y = -0.05 + hop * 0.25
    arms[1].rotation.z = 0.25 + (active ? -Math.sin(p * Math.PI) * 1.9 : 0) + (reducedMotion ? 0 : Math.sin(t * 1.3) * 0.04)
    arms[0].rotation.z = -0.25 - (reducedMotion ? 0 : Math.sin(t * 1.3 + 1) * 0.04)
    legs[0].rotation.x = active ? Math.sin(p * Math.PI * 4) * 0.3 : 0
    legs[1].rotation.x = -legs[0].rotation.x
    if (book && bookHome) {
      const out = active ? Math.sin(p * Math.PI) : 0
      book.position.set(bookHome.x, bookHome.y + out * 0.15, bookHome.z + out * 0.55)
      book.rotation.y = out * 0.6
    }

    renderer.render(scene, camera)
  }

  let raf = 0
  let visible = true
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop)
    if (visible) draw(now)
  }
  const onVis = () => (visible = document.visibilityState === 'visible')
  document.addEventListener('visibilitychange', onVis)
  if (reducedMotion) draw(performance.now())
  else raf = requestAnimationFrame(loop)

  // while the mouth moves under reduced motion, redraw a few times a second
  let talkTimer = 0
  if (reducedMotion) talkTimer = window.setInterval(() => mouth() > 0 && draw(performance.now()), 120)

  return {
    poke() {
      pokeAt = performance.now()
      if (reducedMotion) draw(pokeAt)
    },
    dispose() {
      cancelAnimationFrame(raf)
      clearInterval(talkTimer)
      ro.disconnect()
      window.removeEventListener('pointermove', onPointer)
      document.removeEventListener('visibilitychange', onVis)
      scene.traverse((o) => {
        if (o instanceof Mesh) o.geometry.dispose()
      })
      for (const m of [wood, woodDark, brass, white, ink]) m.dispose()
      for (const b of books) (b.material as MeshStandardMaterial).dispose()
      renderer.dispose()
    },
  }
}
