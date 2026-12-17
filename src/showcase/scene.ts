import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { createAccents } from './accents'
import { startFlight } from './flight'
import { models, ProjectComputer } from './models'

type Model = keyof typeof models

function softShadow() {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 128
    const ctx = canvas.getContext('2d')!
    const fade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    fade.addColorStop(0, '#573a29')
    fade.addColorStop(0.5, '#69432d65')
    fade.addColorStop(1, '#69432d00')
    ctx.fillStyle = fade
    ctx.fillRect(0, 0, 128, 128)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    return new T.Mesh(new T.PlaneGeometry(), new T.MeshBasicMaterial({
        map, transparent: true, depthWrite: false, fog: false,
    }))
}

export function createShowcase(canvas: HTMLCanvasElement, nodes: { id: Model, link: HTMLElement }[]) {
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
    const scene = new T.Scene()
    const camera = new T.OrthographicCamera(-2, 2, 1, -1, 0.1, 30)
    camera.position.z = 8
    scene.fog = new T.Fog(0xfffdf7, 8.7, 16)

    const studio = new RoomEnvironment()
    const pmrem = new T.PMREMGenerator(renderer)
    const environment = pmrem.fromScene(studio)
    studio.dispose()
    pmrem.dispose()
    scene.environment = environment.texture
    scene.environmentIntensity = 0.8

    const key = new T.DirectionalLight(0xfff2d8, 1.95)
    key.position.set(-4, 6, 5)
    const rim = new T.DirectionalLight(0xbcdfff, 3)
    rim.position.set(4, 3, -3)
    const sparkle = new T.PointLight(0xffefd4, 0.55, 3)
    scene.add(key, rim, sparkle, new T.HemisphereLight(0xfffafa, 0x848fd1, 1.05))

    const shadow = softShadow()
    function createObject(id: Model) {
        const { create, width, rotation } = models[id]
        const model = create()
        const bounds = new T.Box3()
        for (const part of model.children) {
            if (part instanceof T.Mesh && !part.material.transparent) bounds.expandByObject(part)
        }
        bounds.getCenter(model.position).negate()
        const subject = new T.Group().add(model)
        const modelScale = width / (bounds.max.x - bounds.min.x)
        const accents = createAccents(id)
        const group = new T.Group().add(subject, accents)
        const shade = shadow.clone()
        shade.material = shadow.material.clone()
        scene.add(group, shade)
        return { group, subject, model, modelScale, accents, shade, width, rotation }
    }

    const objects = nodes.map(({ id, link }) => ({
        id, link, current: new T.Vector3(), target: new T.Vector3(), hover: 0,
        parts: null as ReturnType<typeof createObject> | null,
    }))

    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const pointer = new T.Vector2()
    const tilt = new T.Vector2()
    let highlighted: Model | null = null
    let unit = 1
    let viewWidth = 0
    let viewHeight = 0
    let moving = false
    let frame = 0
    let last = 0
    let visible = false
    let racing = false
    let replaying = false
    let flight: ReturnType<typeof startFlight>
    let cell = 0
    let terminal: HTMLElement | null = null
    let zoom = 0
    let firstFocus = true
    // Keep the last measurements for the return trip after React removes the screen.
    let faceScale = 1, centerY = 0

    function resolution(pixels: number) {
        cell = pixels
        canvas.style.imageRendering = cell ? 'pixelated' : ''
        renderer.setDrawingBufferSize(canvas.clientWidth, canvas.clientHeight,
            cell ? 1 / cell : T.MathUtils.clamp(devicePixelRatio, 1.5, 2))
    }

    function endFlight() {
        flight?.dispose()
        flight = undefined
        if (cell) resolution(0)
    }

    function draw(time: number) {
        const pose = flight?.sample(time, unit)
        if (racing && !pose) {
            endFlight()
            renderer.clear()
            return
        }
        if (pose && cell !== pose.cell) resolution(pose.cell)
        const t = reduced.matches ? 0 : time / 1000
        const reveal = 1 - T.MathUtils.smoothstep(zoom, .19, .67)
        sparkle.intensity = .55 * reveal
        sparkle.position.set(-0.36 + 0.5 * tilt.x + Math.sin(t * 0.7) * 0.28, 0.55 - 0.35 * tilt.y, 0.83)

        objects.forEach(({ id, parts, current, hover }, i) => {
            if (!parts) return
            const { group, subject, model, modelScale, accents, shade, width, rotation } = parts
            const size = current.z * (1 + 0.085 * hover) * (id === 'projects' ? 1 : reveal)
            group.visible = shade.visible = size > 0.002 && (!pose || id === 'game' || (!replaying && pose.blend < 1))
            if (!group.visible) return
            // Small, out-of-phase orbits keep each model within its own link.
            const wave = (speed: number, phase = 0) => reduced.matches ? 0 : Math.sin(t * speed + i * 2.2 + phase)
            const float = wave(1.28 + 0.08 * i)
            const depth = wave(0.72, 1.1)
            const x = current.x + size * (0.043 * wave(0.91) + 0.032 * tilt.x)
            const y = current.y + size * (0.055 * float - 0.035 * tilt.y + 0.038 * hover)
            const pitch = tilt.y * 0.14 + wave(1.08, 0.8) * 0.075
            const yaw = tilt.x * 0.23 + depth * 0.18 + hover * 0.24
            group.position.set(x, y, 0.19 * depth + 0.4 * hover)
            subject.scale.setScalar(modelScale * size)
            subject.rotation.set(rotation[0] + pitch, rotation[1] + yaw, rotation[2] + float * 0.038, 'ZXY')

            // The little enamel pieces sit farther back in the warm fog.
            accents.position.set(0, -float * 0.02, -5.25 + hover * 0.54)
            accents.scale.setScalar(size / 100)
            accents.rotation.set(pitch * 0.46, yaw * 0.52, float * 0.028, 'ZXY')
            accents.children.forEach((piece, j) => {
                const wobble = wave(0.85, j * 2.1)
                piece.rotation.x = 0.2 + wobble * 0.08
                piece.rotation.y = (j % 2 ? 0.38 : -0.38) + wobble * 0.18
            })

            const floor = id === 'game' || id === 'club' ? 0.43 : 0.61
            shade.position.set(x, current.y - floor * current.z, -7)
            shade.scale.set((0.94 + 0.08 * float) * width * size, 0.115 * size, 1)
            shade.material.opacity = (0.16 - 0.044 * float) * Math.sqrt(size)

            if (model instanceof ProjectComputer) {
                const { lerp, smoothstep } = T.MathUtils
                const turn = smoothstep(zoom, 0, .76)
                const push = smoothstep(zoom, .08, 1)
                // The case and glass keep their original proportions for the entire move.
                const scale = lerp(modelScale * size, faceScale, push)
                group.position.set(lerp(x, -model.position.x * scale, turn),
                    lerp(y, centerY - (.16 + model.position.y) * scale, turn), group.position.z * (1 - turn))
                subject.rotation.set(subject.rotation.x * (1 - turn), subject.rotation.y * (1 - turn),
                    subject.rotation.z * (1 - turn), 'ZXY')
                subject.scale.setScalar(scale)
                model.prompt.visible = zoom < .91
                accents.scale.multiplyScalar(1 - turn)
                shade.position.set(group.position.x, lerp(shade.position.y, centerY - faceScale * 1.79, push), -7)
                shade.scale.x = lerp(shade.scale.x, faceScale * 3.4, push)
                shade.scale.y = lerp(shade.scale.y, faceScale * .18, push)
                shade.material.opacity = lerp(shade.material.opacity, .23, push)
            }

            if (!pose) return
            // Blend from the current orbit and pointer angles into the jump.
            const { blend } = pose
            accents.scale.multiplyScalar(1 - blend)
            if (id !== 'game') {
                subject.scale.multiplyScalar(1 - blend)
                shade.material.opacity *= 1 - blend
                return
            }
            const { lerp } = T.MathUtils
            group.position.set(lerp(x, pose.x, blend), lerp(y, pose.y, blend), group.position.z * (1 - blend))
            subject.scale.setScalar(modelScale * lerp(size, pose.width / width, blend))
            subject.scale.y *= 1 - pose.bounce * .22
            subject.rotation.set(lerp(subject.rotation.x, pose.pitch, blend),
                lerp(subject.rotation.y, pose.yaw, blend), lerp(subject.rotation.z, pose.roll, blend), 'ZXY')
            shade.visible = pose.cell === 0
            shade.position.set(group.position.x, lerp(shade.position.y, pose.floor, blend), -7)
            shade.scale.set(pose.width, .09, 1)
            shade.material.opacity = .12
        })
        renderer.render(scene, camera)
    }

    function requestDraw() {
        if (visible && !frame && (!racing || flight)) frame = requestAnimationFrame(animate)
    }

    function animate(now: number) {
        frame = 0
        // Reserve full frame rate for interaction and throttle the idle float.
        if (!flight && !moving && !reduced.matches && now - last < 32) return requestDraw()
        const dt = Math.min(now - last, 64)
        last = now
        const ease = reduced.matches ? 1 : 1 - Math.exp(-dt / 100)
        tilt.lerp(pointer, ease)
        moving = tilt.distanceToSquared(pointer) > 0.00001
        for (const object of objects) {
            object.current.lerp(object.target, ease)
            const hover = Number(highlighted === object.id && !reduced.matches)
            object.hover = T.MathUtils.lerp(object.hover, hover, ease)
            if (object.current.distanceToSquared(object.target) > 0.00001 || Math.abs(object.hover - hover) > 0.001) moving = true
        }
        // Reverse the same move on close, including a close mid-zoom.
        const previousZoom = zoom
        zoom = reduced.matches ? Number(!!terminal) : T.MathUtils.clamp(zoom + dt / (terminal ? 720 : -480), 0, 1)
        if (previousZoom > .4 && zoom <= .4) delete canvas.dataset.returning
        if (zoom > 0 && zoom < 1) moving = true
        draw(now)
        if (terminal && zoom === 1) {
            delete terminal.dataset.zooming
            return
        }
        if (!reduced.matches) requestDraw()
    }

    // The CSS positions of the links also place the WebGL models and their
    // fallback images. Read layout on resize or navigation, never per frame.
    function layout() {
        const { clientWidth: width, clientHeight: height } = canvas
        if (!width || !height) return
        const resized = width !== viewWidth || height !== viewHeight
        if (resized) {
            viewWidth = width
            viewHeight = height
            unit = Math.min(width * 0.52, height * 0.51, 368)
            camera.right = width / (2 * unit)
            camera.left = -camera.right
            camera.top = height / (2 * unit)
            camera.bottom = -camera.top
            camera.updateProjectionMatrix()
            resolution(cell)
            flight?.measure()
        }
        if (terminal) {
            faceScale = terminal.offsetWidth / (3 * unit)
            centerY = (height / 2 - terminal.offsetTop) / unit
        }
        for (const object of objects) {
            const { link, target, current } = object
            const size = link.dataset.state === 'away' ? 0 : link.offsetWidth / unit
            // Build each mesh once, on the first view that actually uses it.
            if (size && !object.parts) object.parts = createObject(object.id)
            target.set((link.offsetLeft - width / 2) / unit, (height / 2 - link.offsetTop) / unit, size)
            if (resized || !visible || reduced.matches) current.copy(target)
        }
        moving = true
        requestDraw()
    }

    function highlight(id: Model | null) {
        highlighted = id
        moving = true
    }

    function point(x: number, y: number) {
        if (!reduced.matches) pointer.set(x, y)
    }

    function focus({ race = null, computer = null }: { race?: HTMLElement | null, computer?: HTMLElement | null }) {
        endFlight()
        highlight(null)
        if (terminal) size.unobserve(terminal)
        terminal = computer
        if (firstFocus || reduced.matches || !visible || race) zoom = computer ? 1 : 0
        firstFocus = false
        if (!computer && zoom > .4) canvas.dataset.returning = ''
        else delete canvas.dataset.returning
        if (terminal) {
            size.observe(terminal)
            if (zoom < 1) terminal.dataset.zooming = ''
        }
        replaying = racing && !!race
        if (racing && !race) {
            for (const object of objects) object.current.z = 0
        }
        racing = !!race
        layout()
        if (race && !reduced.matches && visible) {
            const car = objects.find(object => object.id === 'game')!
            car.current.copy(car.target)
            flight = startFlight(race, canvas, car.link)
        }
        if (racing && !flight) renderer.clear()
        requestDraw()
    }

    function onMotionChange() {
        endFlight()
        if (racing) renderer.clear()
        pointer.set(0, 0)
        tilt.set(0, 0)
        layout()
    }

    function setVisible(inView: boolean) {
        visible = inView
        if (!visible) {
            cancelAnimationFrame(frame)
            frame = 0
        } else requestDraw()
    }
    const size = new ResizeObserver(layout)
    size.observe(canvas)
    objects.forEach(({ link }) => size.observe(link))
    reduced.addEventListener('change', onMotionChange)
    layout()
    draw(performance.now())

    function dispose() {
        cancelAnimationFrame(frame)
        delete canvas.dataset.returning
        if (terminal) delete terminal.dataset.zooming
        endFlight()
        size.disconnect()
        reduced.removeEventListener('change', onMotionChange)
        scene.traverse(child => {
            if (child instanceof T.Mesh) {
                child.geometry.dispose()
                child.material.map?.dispose()
                child.material.dispose()
            }
        })
        environment.dispose()
        renderer.dispose()
    }

    return { highlight, point, focus, setVisible, dispose }
}
