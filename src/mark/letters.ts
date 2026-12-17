import * as THREE from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

export type LetterRequest = {
  index: number
  shapes: THREE.ShapeJSON[]
  bevel: number
  side: string
}

// SVG parsing needs the DOM. Everything after it, including extrusion and
// welding the vertices, can run in a worker.
export function makeGeometry({ shapes: outlines, bevel, side }: LetterRequest) {
  const shapes = outlines.map(outline => new THREE.Shape().fromJSON(outline))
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
