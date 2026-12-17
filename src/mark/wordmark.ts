import * as THREE from 'three'
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { makeGeometry, type LetterRequest } from './letters'
import { styles } from './styles'

export const start = { x: -0.34, y: -0.26 }

function letterCache() {
  const jobs = new Map<number, Promise<THREE.BufferGeometry>>()
  const pending = new Map<number, { request: LetterRequest, resolve: (geometry: THREE.BufferGeometry) => void }>()
  let worker: Worker | undefined

  function finish(index: number, geometry: THREE.BufferGeometry) {
    pending.get(index)?.resolve(geometry)
    pending.delete(index)
  }

  function fallback() {
    worker?.terminate()
    worker = undefined
    for (const [index, { request }] of pending) finish(index, makeGeometry(request))
  }

  try {
    worker = new Worker(new URL('./letters.worker.ts', import.meta.url), { type: 'module' })
    worker.onerror = event => {
      event.preventDefault()
      fallback()
    }
    worker.onmessage = ({ data: { index, position, normal, color, faces } }) => {
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.BufferAttribute(position, 3))
      geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3))
      geometry.setAttribute('color', new THREE.BufferAttribute(color, 3))
      geometry.setIndex(new THREE.BufferAttribute(faces, 1))
      finish(index, geometry)
    }
  } catch { /* Workers can be disabled independently of WebGL. */ }

  function prepare(index: number) {
    const previous = jobs.get(index)
    if (previous) return previous
    const { svg, bevel, side } = styles[index]
    const shapes = new SVGLoader().parse(svg).paths.flatMap(SVGLoader.createShapes)
    const request = { index, bevel, side, shapes: shapes.map(shape => shape.toJSON()) }
    const job = new Promise<THREE.BufferGeometry>(resolve => {
      pending.set(index, { request, resolve })
      if (worker) worker.postMessage(request)
      else finish(index, makeGeometry(request))
    })
    jobs.set(index, job)
    return job
  }

  function dispose() {
    worker?.terminate()
    pending.clear()
    jobs.forEach(job => void job.then(geometry => geometry.dispose()))
  }

  function warm(index: number) {
    if (worker) void prepare(index)
  }

  return { prepare, dispose, warm }
}

export async function createWordmark(canvas: HTMLCanvasElement, initial = 0) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  const letters = letterCache()
  const first = letters.prepare(initial)
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-3, 3, 1.2, -1.2, 0.1, 20)
  camera.position.z = 8

  const studio = new RoomEnvironment()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const environment = pmrem.fromScene(studio)
  scene.environment = environment.texture
  scene.environmentIntensity = 0.55
  studio.dispose()
  pmrem.dispose()

  const key = new THREE.DirectionalLight(0xfff8ef, 2.8)
  key.position.set(-4, 8, 1)
  const glint = new THREE.PointLight(0xffffff, 0, 3)
  scene.add(glint, key, new THREE.HemisphereLight(0xfffaff, 0x9096d8, 0.92))

  const material = new THREE.MeshStandardMaterial({ metalness: 0.12, vertexColors: true })
  const mark = new THREE.Mesh(await first, material)
  scene.add(mark)

  function setStyle(index: number, geometry: THREE.BufferGeometry) {
    const style = styles[index]
    mark.geometry = geometry
    material.color.set(style.ink)
    material.roughness = style.roughness
    mark.scale.z = style.depth / 30
  }
  setStyle(initial, mark.geometry)

  function draw({ x, y }: typeof start) {
    mark.rotation.set(x, y, 0.065, 'ZYX')
    renderer.render(scene, camera)
  }

  function resize() {
    const width = Math.round(canvas.clientWidth * Math.max(1.5, Math.min(2, devicePixelRatio)))
    renderer.setSize(width, Math.round(width / 2.5), false)
  }

  function dispose() {
    letters.dispose()
    material.dispose()
    environment.dispose()
    renderer.dispose()
  }

  return { mark, renderer, glint, setStyle, prepare: letters.prepare, warm: letters.warm, draw, resize, dispose }
}
