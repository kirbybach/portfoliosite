import * as THREE from 'three'
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { styles } from './styles'

export const start = { x: -0.34, y: -0.26 }

function makeGeometry({ svg, bevel, side }: typeof styles[number]) {
  const shapes = new SVGLoader().parse(svg).paths.flatMap(SVGLoader.createShapes)
  const raw = new THREE.ExtrudeGeometry(shapes, {
    depth: 300 - 2 * bevel, curveSegments: 8,
    bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel * 0.84, bevelSegments: 8,
  })
  // All styles share the same width, regardless of font metrics.
  raw.computeBoundingBox()
  const bounds = raw.boundingBox!
  const scale = 5.06 / (bounds.max.x - bounds.min.x)
  raw.center().rotateX(Math.PI).scale(scale, Math.min(scale, 1 / (bounds.max.y - bounds.min.y)), 0.001)
  raw.deleteAttribute('uv')
  raw.deleteAttribute('normal')
  const geometry = mergeVertices(raw, 0.00001)
  geometry.computeVertexNormals()
  raw.dispose()

  // Tint recessed edges and leave the front face bright.
  const tint = new THREE.Color(side)
  const positions = geometry.getAttribute('position')
  const colors = new THREE.BufferAttribute(new Float32Array(positions.count * 3), 3)
  for (let i = 0; i < positions.count; i++) {
    const height = positions.getY(i)
    const front = THREE.MathUtils.smoothstep(positions.getZ(i), -0.15, 0.15)
    const shade = (0.85 + 0.5 * height) * (0.36 + 0.64 * front)
    colors.setXYZ(i,
      shade * THREE.MathUtils.lerp(tint.r, 1, front),
      shade * THREE.MathUtils.lerp(tint.g, 1, front),
      shade * THREE.MathUtils.lerp(tint.b, 1, front))
  }
  geometry.setAttribute('color', colors)
  return geometry
}

export function createWordmark(canvas: HTMLCanvasElement, initial = 0) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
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

  const geometries = new Map<number, THREE.BufferGeometry>()
  function prepare(index: number) {
    if (!geometries.has(index)) geometries.set(index, makeGeometry(styles[index]))
    return geometries.get(index)!
  }

  const material = new THREE.MeshStandardMaterial({ metalness: 0.12, vertexColors: true })
  const mark = new THREE.Mesh(prepare(initial), material)
  scene.add(mark)

  function setStyle(index: number) {
    const style = styles[index]
    mark.geometry = prepare(index)
    material.color.set(style.ink)
    material.roughness = style.roughness
    mark.scale.z = style.depth / 30
  }
  setStyle(initial)

  function draw({ x, y }: typeof start) {
    mark.rotation.set(x, y, 0.065, 'ZYX')
    renderer.render(scene, camera)
  }

  function resize() {
    const width = Math.round(canvas.clientWidth * Math.max(1.5, Math.min(2, devicePixelRatio)))
    renderer.setSize(width, Math.round(width / 2.5), false)
  }

  function dispose() {
    geometries.forEach((geometry) => geometry.dispose())
    material.dispose()
    environment.dispose()
    renderer.dispose()
  }

  return { mark, renderer, glint, setStyle, prepare, draw, resize, dispose }
}
