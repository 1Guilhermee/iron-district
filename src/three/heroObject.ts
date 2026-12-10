import {
  ACESFilmicToneMapping, CanvasTexture, CatmullRomCurve3, CircleGeometry, Color,
  DataTexture, DirectionalLight, Group, LatheGeometry, LinearFilter,
  LinearMipmapLinearFilter, MathUtils, Mesh, MeshStandardMaterial,
  PerspectiveCamera, PMREMGenerator, RepeatWrapping, RGBAFormat, Scene,
  SRGBColorSpace, TorusGeometry, TubeGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

export type HeroQuality = 'high' | 'low'

const ACID = 0xc6ff00
const STATIC_PROGRESS = 0.16

function surfaceGrain(brushed: boolean) {
  const size = 128
  const pixels = new Uint8Array(size * size * 4)
  let seed = 947
  const noise = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let y = 0; y < size; y++) {
    const groove = noise()
    for (let x = 0; x < size; x++) {
      const value = Math.round(45 + 160 * (brushed ? 0.82 * groove + 0.18 * noise() : noise()))
      pixels.set([value, value, value, 255], 4 * (y * size + x))
    }
  }
  const texture = new DataTexture(pixels, size, size, RGBAFormat)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.repeat.set(brushed ? 2 : 4, brushed ? 1 : 2)
  texture.generateMipmaps = true
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

function badgeTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const context = canvas.getContext('2d')!
  context.fillStyle = '#222525'
  context.fillRect(0, 0, 256, 256)
  context.textAlign = 'center'
  context.fillStyle = '#d4dad9'
  context.font = 'bold 90px Arial'
  context.fillText('ID', 128, 124)
  context.fillStyle = '#c6ff00'
  context.fillRect(102, 148, 52, 5)
  context.fillStyle = '#a1a6a4'
  context.font = 'bold 26px Arial'
  context.fillText('24 KG', 128, 197)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

function buildBell(high: boolean) {
  const object = new Group()
  const cast = surfaceGrain(false)
  const brushed = surfaceGrain(true)
  const badge = badgeTexture()

  const iron = new MeshStandardMaterial({
    color: 0x34393b, metalness: 0.83, roughness: 0.47,
    bumpMap: cast, bumpScale: 0.038,
  })
  const steel = new MeshStandardMaterial({
    color: 0x797f82, metalness: 0.91, roughness: 0.32,
    bumpMap: brushed, bumpScale: 0.009,
  })
  const accent = new MeshStandardMaterial({
    color: ACID, metalness: 0.44, roughness: 0.42, emissive: ACID, emissiveIntensity: 0.08,
  })
  const label = new MeshStandardMaterial({ map: badge, metalness: 0.38, roughness: 0.58 })

  // Cast shell with a small machined foot and broad, rounded shoulders.
  const profile = [
    [0, -1.13], [0.47, -1.13], [0.54, -1.12], [0.58, -1.09],
    [0.61, -1.04], [0.71, -0.96], [0.82, -0.85], [0.91, -0.71],
    [0.97, -0.56], [1, -0.38], [1, -0.22], [0.97, -0.05],
    [0.91, 0.11], [0.82, 0.26], [0.71, 0.38], [0.56, 0.48],
    [0.39, 0.55], [0.20, 0.58], [0, 0.59],
  ].map(([radius, height]) => new Vector2(radius, height))
  const body = new Mesh(new LatheGeometry(profile, high ? 72 : 40), iron)
  object.add(body)

  const handlePath = new CatmullRomCurve3([
    [-0.55, 0.24], [-0.69, 0.58], [-0.74, 0.97], [-0.60, 1.27],
    [-0.31, 1.39], [0, 1.41], [0.31, 1.39], [0.60, 1.27],
    [0.74, 0.97], [0.69, 0.58], [0.55, 0.24],
  ].map(([x, y]) => new Vector3(x, y, 0)))
  const handle = new Mesh(new TubeGeometry(handlePath, high ? 64 : 36, 0.143, high ? 18 : 10), steel)
  object.add(handle)

  for (const t of [0.11, 0.89]) {
    const collar = new Mesh(new TorusGeometry(0.144, 0.013, 8, high ? 36 : 20), accent)
    collar.position.copy(handlePath.getPointAt(t))
    collar.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), handlePath.getTangentAt(t))
    object.add(collar)
  }

  // The insert has a metal seat that meets the curved shell around the rim.
  const seat = new Mesh(new LatheGeometry([
    new Vector2(0.32, -0.11),
    new Vector2(0.355, -0.07),
    new Vector2(0.355, -0.01),
    new Vector2(0.335, 0.012),
  ], high ? 56 : 32), iron)
  seat.rotation.x = Math.PI / 2
  seat.position.set(0, -0.28, 1.006)
  object.add(seat)

  const insert = new Mesh(new CircleGeometry(0.334, high ? 56 : 32), label)
  insert.position.set(0, -0.28, 1.006)
  object.add(insert)

  const rim = new Mesh(new TorusGeometry(0.335, 0.024, 8, high ? 56 : 32), steel)
  rim.position.copy(insert.position)
  object.add(rim)

  return {
    object,
    dispose() {
      object.traverse((child) => {
        if (child instanceof Mesh) child.geometry.dispose()
      })
      for (const material of [iron, steel, accent, label]) material.dispose()
      for (const texture of [cast, brushed, badge]) texture.dispose()
    },
  }
}

/** Mount on a dedicated canvas. The caller supplies progress and CSS pixel dimensions. */
export function createHeroObject(canvas: HTMLCanvasElement, { quality }: { quality: HeroQuality }) {
  const high = quality === 'high'
  const renderer = new WebGLRenderer({
    canvas, alpha: true, antialias: high, powerPreference: high ? 'high-performance' : 'low-power',
  })
  renderer.setClearColor(0x000000, 0)
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.22

  const scene = new Scene()
  const camera = new PerspectiveCamera(34, 1, 0.1, 40)
  function bakeReflections() {
    const studio = new RoomEnvironment()
    const pmrem = new PMREMGenerator(renderer)
    try {
      return pmrem.fromScene(studio, 0.04, 0.1, 100, { size: high ? 128 : 64 })
    } finally {
      studio.dispose()
      pmrem.dispose()
    }
  }
  let reflections = bakeReflections()
  scene.environment = reflections.texture
  scene.environmentIntensity = 0.83

  const key = new DirectionalLight(0xf1f6ff, 3.45)
  key.position.set(-4, 3, 2)
  const edge = new DirectionalLight(0x87aaff, 2.25)
  edge.position.set(4, 1.4, -2.5)
  scene.add(key, edge)

  const cold = new Color(0x87aaff)
  const green = new Color(ACID)
  const bell = buildBell(high)
  scene.add(bell.object)

  const preference = matchMedia('(prefers-reduced-motion: reduce)')
  const context = renderer.getContext()
  let requested = 0
  let drawn = -1
  let width = 0
  let height = 0
  let pixelRatio = 0
  let disposed = false

  function draw(force = false) {
    if (disposed || !width || !height || context.isContextLost()) return
    const progress = preference.matches ? STATIC_PROGRESS : requested
    if (!force && progress === drawn) return

    const turn = MathUtils.smoothstep(progress, 0, 1)
    const approach = MathUtils.smoothstep(progress, 0.08, 0.75)
    const slide = MathUtils.smoothstep(progress, 0.36, 1)
    const accent = MathUtils.smoothstep(progress, 0.55, 1)
    const wide = MathUtils.smoothstep(camera.aspect, 0.76, 1.32)
    const framing = Math.min(1, camera.aspect / 0.68)

    bell.object.rotation.set(-0.15 + 0.55 * approach - 0.28 * slide, -0.42 + 1.88 * turn, -0.16 + 0.36 * approach - 0.48 * slide)
    const travel = MathUtils.clamp((camera.aspect - 1) * 2.45, 0.17, 1.39)
    bell.object.position.set(0.15 * wide + travel * slide * framing, -0.12 - (1 - wide) * 0.43, 0)
    bell.object.scale.setScalar(framing * (0.80 + 0.16 * approach - 0.08 * slide))
    camera.position.set(0, 0.06, 7.15 - 0.88 * approach)
    camera.lookAt(0, 0, 0)

    edge.color.copy(cold).lerp(green, accent)
    edge.intensity = 2.25 + 2.2 * accent
    key.intensity = 3.45 - 0.72 * accent
    renderer.render(scene, camera)
    drawn = progress
  }

  const refresh = () => draw(true)
  preference.addEventListener('change', refresh)
  function restore() {
    reflections.dispose()
    reflections = bakeReflections()
    scene.environment = reflections.texture
    refresh()
  }
  canvas.addEventListener('webglcontextrestored', restore)

  function resize(w: number, h: number) {
    if (disposed || !Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return
    const dpr = Math.min(window.devicePixelRatio || 1, high ? 2 : 1.5)
    if (w === width && h === height && dpr === pixelRatio) return
    width = w
    height = h
    pixelRatio = dpr
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    renderer.setDrawingBufferSize(width, height, pixelRatio)
    refresh()
  }

  const bounds = canvas.getBoundingClientRect()
  resize(bounds.width, bounds.height)

  return {
    update(progress: number) {
      if (!Number.isFinite(progress)) return
      requested = MathUtils.clamp(progress, 0, 1)
      draw()
    },
    resize,
    dispose() {
      if (disposed) return
      disposed = true
      preference.removeEventListener('change', refresh)
      canvas.removeEventListener('webglcontextrestored', restore)
      scene.environment = null
      reflections.dispose()
      bell.dispose()
      renderer.dispose()
    },
  }
}

