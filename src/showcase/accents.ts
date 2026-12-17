import * as T from 'three'
import { enamel, relief, type models } from './models'

// Round the edges out from the drawing, leaving a small face to catch the light.
function charm(shape: T.Shape, bevel: number) {
    return relief(shape, 1.4, bevel, -bevel).center()
}

function glint() {
    const star = new T.Shape()
    star.moveTo(0, 7)
    star.quadraticCurveTo(0.9, 0.9, 5.6, 0)
    star.quadraticCurveTo(0.9, -0.9, 0, -7)
    star.quadraticCurveTo(-0.9, -0.9, -5.6, 0)
    star.quadraticCurveTo(-0.9, 0.9, 0, 7)
    return charm(star, 1.15)
}

const glintGeometry = glint()

function polygon(points: [number, number][], bevel = 0.7) {
    return charm(new T.Shape(points.map(([x, y]) => new T.Vector2(x, y))), bevel)
}

// Each object has its own loose pieces. In these local coordinates the central
// Notre Dame monogram is 100 units wide, with the camera looking down the Z axis.
export function createAccents(id: keyof typeof models) {
    const accents = new T.Group()
    function cluster(x: number, y: number, z: number, roll = 0) {
        const pivot = new T.Group()
        pivot.position.set(x, y, z)
        pivot.scale.setScalar(0.72)
        pivot.rotation.z = roll
        accents.add(pivot)
        return pivot
    }

    const gold = enamel('#ffab09', 0.52, 0.23)
    function star(x: number, y: number, z: number, size: number, paint = gold) {
        const mesh = new T.Mesh(glintGeometry, paint)
        mesh.scale.setScalar(size)
        cluster(x, y, z, Math.sign(x) * 0.1).add(mesh)
    }

    function stroke(parent: T.Group, paint: T.Material, length: number, x: number, y: number, angle: number) {
        const line = new T.Mesh(new T.CapsuleGeometry(1.14, length, 5, 12), paint)
        line.position.set(x, y, 0)
        line.rotation.z = angle
        parent.add(line)
    }

    function rays(parent: T.Group) {
        stroke(parent, gold, 5, -5, -4, 1.35)
        stroke(parent, gold, 8, 0, 1, 0.84)
        stroke(parent, gold, 4.5, 6, 4, 0.28)
    }

    if (id === 'about') {
        rays(cluster(-51, 37, -14))
        star(-59, -25, -13, 0.78)
        star(47, -35, 20, 1.07)
        star(58, -21, -7, 0.55)
    } else if (id === 'game') {
        const red = enamel('#ef2440', 0.32)
        const bolt = polygon([[0, 8], [6, 8], [1, 1], [6, 1], [-4, -9], [-2, -2], [-6, -2]])
        cluster(-41, 31, 15, 0.12).add(new T.Mesh(bolt, gold))
        const speed = cluster(47, -36, -12, 0.23)
        stroke(speed, red, 13, 2, 5, Math.PI / 2)
        stroke(speed, gold, 19, 0, 0, Math.PI / 2)
        stroke(speed, red, 9, -4, -5, Math.PI / 2)
        star(-48, -34, 23, 0.63)
    } else if (id === 'club') {
        const heart = new T.Shape()
        heart.moveTo(0, 4)
        heart.bezierCurveTo(6, 12, 14, 3, 0, -7)
        heart.bezierCurveTo(-14, 3, -6, 12, 0, 4)
        cluster(-41, 34, 14, 0.25).add(new T.Mesh(charm(heart, 1.65), enamel('#ff2145', 0.24, 0.21)))
        star(-56, 22, -10, 0.5)
        star(-43, -29, -16, 0.73, enamel('#ff7803'))
        rays(cluster(47, -26, 12, Math.PI))
    } else if (id === 'openai') {
        const teal = enamel('#0cb098', 0.43, 0.22)
        const mint = enamel('#58e9ca', 0.31, 0.21)
        const arc = cluster(-41, 33, -12, 0.83)
        const halfAngle = 0.58
        const sweep = new T.TorusGeometry(17, 1.1, 12, 32, 2 * halfAngle)
            .rotateZ(Math.PI / 2 - halfAngle).translate(0, -16, 0)
        arc.add(new T.Mesh(sweep, teal))
        for (const end of [-1, 1]) {
            const cap = new T.Mesh(new T.SphereGeometry(1.1, 12, 8), teal)
            cap.position.set(end * 17 * Math.sin(halfAngle), 17 * Math.cos(halfAngle) - 16, 0)
            arc.add(cap)
        }
        cluster(-51, 18, 2).add(new T.Mesh(new T.SphereGeometry(3.4, 24, 16), mint))
        star(-42, -29, 14, 0.55, teal)
        star(45, -29, 19, 1.04, teal)
        star(56, -14, -7, 0.57, mint)
    } else if (id === 'kahua') {
        rays(cluster(-42, 37, 12))
        star(50, 14, -11, .68)
        star(37, -31, 14, .93, enamel('#ff6042'))
    } else if (id === 'rover') {
        star(-46, 34, 10, .94)
        star(-56, 18, -14, .58)
        star(50, -21, 8, .82, enamel('#378bff'))
    } else if (id === 'projects') {
        const blue = enamel('#2876ff', 0.34, 0.24)
        const code = cluster(-50, 48, 12, 0.08)
        const bracket = polygon([[2, 4.5], [-2.7, 0], [2, -4.5], [3.4, -3], [0, 0], [3.4, 3]])
        for (const side of [-1, 1]) {
            const mesh = new T.Mesh(bracket, blue)
            mesh.position.x = side * 8.6
            if (side === 1) mesh.rotation.z = Math.PI
            code.add(mesh)
        }
        stroke(code, blue, 12, 0, 0, -0.36)
        const pixel = polygon([[-1.5, 5], [1.5, 5], [1.5, 1.5], [5, 1.5], [5, -1.5], [1.5, -1.5],
            [1.5, -5], [-1.5, -5], [-1.5, -1.5], [-5, -1.5], [-5, 1.5], [-1.5, 1.5]])
        cluster(54, -36, -12, -0.21).add(new T.Mesh(pixel, blue))
        star(-56, -26, 14, 0.72, blue)
    }
    return accents
}
