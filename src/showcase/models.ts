import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

type XYZ = [number, number, number]
type Finish = T.MeshStandardMaterial
type Paint = Finish | string

export function enamel(color: string, metalness = 0.18, roughness = 0.29) {
    return new T.MeshStandardMaterial({ color, metalness, roughness })
}

function add(parent: T.Group, geometry: T.BufferGeometry, paint: Paint, position: XYZ) {
    const mesh = new T.Mesh(geometry, typeof paint === 'string' ? enamel(paint) : paint)
    mesh.position.set(...position)
    parent.add(mesh)
    return mesh
}

function block(parent: T.Group, size: XYZ, position: XYZ, radius: number, paint: Paint) {
    return add(parent, new RoundedBoxGeometry(...size, 3, radius), paint, position)
}

// Keep a smooth highlight around the bevel and a flat face across the lettering.
export function relief(shape: T.Shape, depth: number, bevel: number, inset = 0) {
    const raw = new T.ExtrudeGeometry(shape, {
        depth, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel - inset,
        bevelSegments: 5, curveSegments: 24,
    })
    raw.deleteAttribute('uv')
    raw.deleteAttribute('normal')
    const geometry = mergeVertices(raw, 0.0001)
    geometry.computeVertexNormals()
    return geometry
}

function outline(points: [number, number][]) {
    return new T.Shape(points.map(([x, y]) => new T.Vector2(x, -y)))
}

// Bake the light spill once in logo space instead of blurring the whole scene every frame.
function halo(shape: T.Shape) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 512
    const ctx = canvas.getContext('2d')!
    ctx.translate(256, 256)
    ctx.scale(3.2, -3.2)
    ctx.translate(-48, 41)
    ctx.beginPath()
    for (const path of [shape, ...shape.holes]) {
        const [first, ...rest] = path.getPoints()
        ctx.moveTo(first.x, first.y)
        for (const point of rest) ctx.lineTo(point.x, point.y)
        ctx.closePath()
    }
    ctx.shadowColor = ctx.fillStyle = '#ffae16'
    for (const blur of [15, 44, 80]) {
        ctx.shadowBlur = blur
        ctx.fill('evenodd')
    }
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    const glow = new T.Mesh(new T.PlaneGeometry(160, 160), new T.MeshBasicMaterial({
        map, side: T.DoubleSide, transparent: true, opacity: 0.48, depthWrite: false,
    }))
    glow.position.set(48, -41, 0)
    return glow
}

function goldFace(shape: T.Shape) {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 1
    const ctx = canvas.getContext('2d')!
    const shine = ctx.createLinearGradient(0, 0, 256, 0)
    const stops = ['#ffb00f', '#ffe484', '#fff6ba', '#ffda56', '#f1a20a', '#ffca36', '#fff1a1', '#ffcd4d', '#ffae05']
    stops.forEach((color, i) => shine.addColorStop(i / (stops.length - 1), color))
    ctx.fillStyle = shine
    ctx.fillRect(0, 0, 256, 1)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    const face = relief(shape, 1, 0.92, 0.83)
    const pos = face.getAttribute('position')
    const uv = []
    for (let i = 0; i < pos.count; i++) uv.push((-pos.getY(i) + 0.45 * pos.getX(i)) / 125, 0.5)
    face.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    const material = new T.MeshStandardMaterial({
        map, metalness: 0.68, roughness: 0.29, emissive: '#ff8400', emissiveIntensity: 0.12,
    })
    const plate = new T.Mesh(face, material)
    const axis = new T.Vector3()
    // Slide the reflection across the face as it turns under the light.
    plate.onBeforeRender = () => {
        axis.setFromMatrixColumn(plate.matrixWorld, 0).normalize()
        map.offset.x = (axis.z - 0.33) * 0.34
    }
    return plate
}

function notreDame() {
    const mark = new T.Group()
    // The interlock is one continuous casting, including the four openings in the D.
    const shape = outline([
        [15, 0], [38, 0], [46.5, 17], [61.5, 17], [61.5, 12], [55, 12], [55, 0],
        [81, 0], [81, 12], [74.5, 12], [74.5, 17], [85, 17], [96, 28], [96, 54],
        [85, 65], [74.5, 65], [74.5, 82], [62, 82], [53.5, 65], [37, 65],
        [37, 70], [46, 70], [46, 82], [15, 82], [15, 70], [24, 70], [24, 65],
        [0, 65], [0, 53], [7, 53], [7, 29], [0, 29], [0, 17], [24, 17],
        [24, 12], [15, 12],
    ])
    shape.holes = [
        outline([[19, 29], [19, 53], [24, 53], [24, 29]]),
        outline([[37, 31], [37, 53], [48, 53]]),
        outline([[52.5, 29], [61.5, 47], [61.5, 29]]),
        outline([[74.5, 29], [74.5, 53], [80, 53], [84, 49], [84, 33], [80, 29]]),
    ]

    const gold = enamel('#dd7902', 0.77, 0.23)
    const trim = enamel('#ffde76', 0.7, 0.18)
    trim.emissive.set('#ffbc16').multiplyScalar(0.32)
    add(mark, relief(shape, 11, 1.5, 0.4), gold, [0, 0, -7.5])
    add(mark, relief(shape, 1, 0.8), trim, [0, 0, -7.7])
    add(mark, relief(shape, 1.4, 0.7), trim, [0, 0, 4])
    const face = goldFace(shape)
    face.position.z = 6
    mark.add(face, halo(shape))
    return mark
}

function cs4good() {
    const ribbon = new T.Group()
    // Two folded ends turn away from the diagonal in the club's orange-to-red mark.
    const band = outline([
        [0, 97], [155, 0], [392, 192], [519, 96], [519, 175], [392, 272],
        [155, 78], [0, 175],
    ])
    const geometry = relief(band, 30, 6)
    const pos = geometry.getAttribute('position')
    const colors = []
    for (let i = 0; i < pos.count; i++) {
        const t = pos.getX(i) / 519
        const color = t < 0.5
            ? new T.Color('#ffbf0a').lerp(new T.Color('#ff6304'), t * 2)
            : new T.Color('#ff6304').lerp(new T.Color('#ed0033'), t * 2 - 1)
        colors.push(color.r, color.g, color.b)
    }
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    add(ribbon, geometry, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.23, metalness: 0.24 }), [0, 0, 0])
    const left = outline([[0, 97], [155, 192], [155, 272], [0, 175]])
    const right = outline([[0, 96], [-127, 0], [-127, 78], [0, 175]])
    add(ribbon, relief(left, 30, 6), '#ff9c00', [0, 0, 9]).rotation.y = -0.27
    add(ribbon, relief(right, 30, 6), '#ff3652', [519, 0, -9]).rotation.y = -0.27
    return ribbon
}

function openAI() {
    const knot = new T.Group()
    // The same bent strip interlocks six times around the central hexagon.
    const strand = new T.Shape()
    strand.moveTo(381.5, -50.5)
    strand.bezierCurveTo(290, 53, 117, -10, 117, -152)
    strand.lineTo(117, -290)
    strand.quadraticCurveTo(117, -301, 127, -307)
    strand.lineTo(272.5, -391)
    strand.lineTo(300, -375)
    strand.lineTo(156, -292)
    strand.lineTo(156, -152)
    strand.bezierCurveTo(156, -57, 265, -5, 340.6, -65)
    strand.quadraticCurveTo(360, -54, 381.5, -50.5)
    const geometry = relief(strand, 40, 7).translate(-300, 300, -20)
    const porcelain = enamel('#40bfa9', 0.52, 0.28)
    for (let i = 0; i < 6; i++) {
        add(knot, geometry, porcelain, [0, 0, 0]).rotation.z = i * Math.PI / 3
    }
    return knot
}

function kahua() {
    const badge = new T.Group()
    const orange = enamel('#ff9109', 0.25)
    const red = enamel('#ef1539', 0.22)
    // Five K shapes around the center of the mark.
    const letter = outline([
        [124, -86], [161, -86], [161, -12], [248, -96], [248, -48],
        [184, 0], [248, 52], [248, 99], [161, 18], [161, 86], [124, 86],
    ])
    const glyph = relief(letter, 47, 6).translate(0, 0, -23.5)
    const dot = new T.CylinderGeometry(27, 27, 47, 32).rotateX(Math.PI / 2)
    for (let i = 0; i < 5; i++) {
        const angle = i * Math.PI * 2 / 5
        add(badge, glyph, i === 0 ? red : orange, [0, 0, 0]).rotation.z = angle
        add(badge, dot, orange, [84 * Math.cos(angle), 84 * Math.sin(angle), 0])
    }
    return badge
}

function house() {
    const house = new T.Group()
    const siding = enamel('#94d9ff')
    const roof = enamel('#3473ed', .23)
    const porcelain = enamel('#fff9e5')
    const brass = enamel('#ffb31c', .42)
    const walls = outline([[-1.36, 1.4], [-1.36, -.45], [0, -1.57], [1.36, -.45], [1.36, 1.4]])
    add(house, relief(walls, 2, .085), siding, [0, 0, -1])
    for (const side of [-1, 1]) {
        block(house, [2.36, .34, 2.48], [side * .83, 1, 0], .11, roof).rotation.z = -side * .668
        block(house, [.13, .91, .88], [side * 1.37, -.4, 0], .06, porcelain)
        block(house, [.14, .69, .65], [side * 1.4, -.4, 0], .05, '#367bb9')
    }
    block(house, [2.98, .22, 2.24], [0, -1.35, 0], .08, roof)
    block(house, [.46, .91, .5], [.99, 1.18, -.55], .06, porcelain)
    block(house, [.57, .17, .61], [.99, 1.65, -.55], .055, '#ff7950')
    block(house, [1.07, 1.6, .14], [0, -.48, 1.11], .07, porcelain)
    block(house, [.85, 1.5, .15], [0, -.54, 1.15], .07, '#ff704a')
    add(house, new T.SphereGeometry(.09, 16, 10), brass, [.25, -.57, 1.27])
    add(house, new T.CylinderGeometry(.29, .29, .12, 32), brass, [0, .83, 1.1]).rotation.x = Math.PI / 2
    add(house, new T.TorusGeometry(.29, .065, 10, 32), porcelain, [0, .83, 1.16])
    return house
}

export class ProjectComputer extends T.Group {
    readonly prompt = new T.Group()

    constructor() {
        super()
        const blue = enamel('#387dff')
        const navy = enamel('#122355')
        const phosphor = enamel('#a0d8ff')
        phosphor.emissive.set('#419cff').multiplyScalar(1.4)

        block(this, [2.98, 2.91, 2.18], [0, 0.18, -0.18], 0.31, blue)
        block(this, [3, 2.99, 0.58], [0, 0.16, 0.92], 0.23, '#77b6ff')
        block(this, [2.56, 2.02, 0.32], [0, 0.42, 1.13], 0.16, blue)
        block(this, [2.38, 1.85, 0.28], [0, 0.42, 1.18], 0.14, navy)
        block(this, [2.22, 1.69, 0.28], [0, 0.42, 1.21], 0.14, enamel('#071534', 0.24, 0.21))
        this.add(this.prompt)
        this.prompt.position.y = 0.42
        for (const sign of [-1, 1]) {
            block(this.prompt, [0.61, 0.15, 0.055], [-0.39, 0.01 + sign * 0.16, 1.36], 0.026, phosphor).rotation.z = -sign * 0.67
        }
        block(this.prompt, [0.62, 0.15, 0.055], [0.44, -0.3, 1.36], 0.026, phosphor)
        block(this, [0.22, 0.14, 0.07], [-1, -0.92, 1.21], 0.03, phosphor)
        block(this, [1.02, 0.1, 0.06], [0.66, -0.91, 1.2], 0.03, navy)
        block(this, [2.5, 0.32, 1.93], [0, -1.38, 0.06], 0.12, '#1e4ec7')
        for (let i = 0; i < 6; i++) {
            block(this, [0.08, 0.56, 0.09], [1.46, 0.94, 0.2 - i * 0.18], 0.04, navy)
        }
    }
}

function raceCar() {
    const car = new T.Group()
    const red = enamel('#fa1732', 0.35, 0.22)
    const cherry = enamel('#a90924')
    const white = enamel('#fff5db')
    const chrome = enamel('#e1eaff', 0.74, 0.24)
    const rubber = enamel('#151530', 0.02, 0.66)
    const glass = enamel('#2872a4', 0.52, 0.17)
    const lamp = enamel('#fff7d3')
    lamp.emissive.set('#ffe198')

    // Roadster with a twin stripe, roll bar, and a small racing roundel on each door.
    block(car, [4.8, 0.37, 2.12], [0, -0.31, 0], 0.17, cherry)
    block(car, [4.9, 0.85, 2.08], [0, 0, 0], 0.32, red)
    block(car, [1.88, 0.2, 1.51], [0.32, 0.39, 0], 0.1, rubber)
    const windshield = block(car, [0.18, 0.72, 1.8], [-0.5, 0.69, 0], 0.09, glass)
    windshield.rotation.z = -0.47
    const reflection = enamel('#8cd8ed', 0.22)
    for (const [z, width] of [[-0.53, 0.14], [-0.36, 0.05]]) {
        const stripe = new T.Mesh(new T.BoxGeometry(0.01, 0.61, width), reflection)
        stripe.position.set(-0.09, 0, z)
        stripe.rotation.x = -0.55
        windshield.add(stripe)
    }
    block(car, [0.16, 0.1, 1.88], [-0.35, 1, 0], 0.05, chrome)
    block(car, [0.1, 0.31, 0.9], [-2.44, -0.06, 0], 0.05, rubber)
    block(car, [0.16, 0.12, 1.98], [-2.4, -0.31, 0], 0.055, chrome)
    block(car, [0.48, 0.13, 2.22], [2.14, 0.76, 0], 0.06, red).rotation.z = 0.12
    for (const s of [-1, 1]) {
        block(car, [0.22, 0.56, 0.62], [0.85, 0.59, s * 0.38], 0.1, cherry).rotation.z = -0.16
        block(car, [0.15, 0.39, 0.1], [2.12, 0.56, s * 0.72], 0.04, rubber)
        block(car, [1.54, 0.03, 0.26], [-1.45, 0.424, s * 0.22], 0.015, white)
        block(car, [0.92, 0.03, 0.26], [1.68, 0.424, s * 0.22], 0.015, white)
        block(car, [0.19, 0.29, 0.47], [-2.36, 0.12, s * 0.72], 0.09, lamp)
        block(car, [0.3, 0.15, 0.24], [-0.47, 0.48, s * 1.01], 0.07, red)

        function disc(x: number, y: number, z: number, radius: number, depth: number, paint: Paint) {
            const tube = new T.CylinderGeometry(radius, radius, depth, 36)
            add(car, tube, paint, [x, y, s * z]).rotation.x = Math.PI / 2
        }
        disc(0, 0.04, 1.044, 0.29, 0.026, white)
        block(car, [0.085, 0.34, 0.025], [0, 0.04, s * 1.06], 0.01, red).rotation.z = -0.2
        block(car, [0.14, 0.07, 0.025], [-0.016, 0.15, s * 1.06], 0.01, red).rotation.z = 0.46
        for (const x of [-1.52, 1.52]) {
            disc(x, -0.31, 0.95, 0.59, 0.4, rubber)
            add(car, new T.TorusGeometry(0.495, 0.102, 12, 36), rubber, [x, -0.31, s * 1.12])
            disc(x, -0.31, 1.16, 0.393, 0.09, chrome)
            disc(x, -0.31, 1.21, 0.294, 0.03, rubber)
            disc(x, -0.31, 1.23, 0.14, 0.06, '#ffb82b')
        }
    }
    return car
}

export const models = {
    about: { create: notreDame, rotation: [-0.17, -0.35, 0.085], width: 1 },
    game: { create: raceCar, rotation: [0.39, 0.66, -0.075], width: 1.14 },
    club: { create: cs4good, rotation: [0.14, -0.35, 0.1], width: 1.07 },
    openai: { create: openAI, rotation: [0.21, -0.32, -0.05], width: 0.94 },
    kahua: { create: kahua, rotation: [0.16, -0.28, 0.11], width: 0.9 },
    rover: { create: house, rotation: [0.23, -0.48, -0.07], width: 0.83 },
    projects: { create: () => new ProjectComputer(), rotation: [0.21, -0.43, -0.08], width: 0.73 },
} as const
