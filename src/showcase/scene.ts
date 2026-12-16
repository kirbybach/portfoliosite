import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { createAccents } from './accents'
import { startFlight } from './flight'
import { models } from './models'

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

export function createShowcase(canvas: HTMLCanvasElement, center: HTMLElement, ids: Model[], initial: number) {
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
    const objects = ids.map(id => {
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
        return { group, subject, modelScale, accents, shade, width, rotation }
    })

    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const pointer = new T.Vector2()
    const tilt = new T.Vector2()
    let position = initial
    let target = initial
    let previous = initial
    let unit = 1
    let step = 1
    let stepPixels = 1
    let dragOffset = 0
    let sideScale = 0.5
    let shift = 0
    let expanded = false
    let noteProgress = 0
    let frame = 0
    let last = 0
    let visible = false
    let racing = false
    let flight: ReturnType<typeof startFlight>
    let cell = 0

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
        const reveal = racing ? 0 : noteProgress
        const t = reduced.matches ? 0 : time / 1000
        sparkle.position.set(-0.36 + 0.5 * tilt.x + Math.sin(t * 0.7) * 0.28, 0.55 - 0.35 * tilt.y, 0.83)

        objects.forEach(({ group, subject, modelScale, accents, shade, width, rotation }, i) => {
            // Keep the closest copy of each item on a continuous, wrapping track.
            const delta = i - position
            let offset = delta - Math.round(delta / ids.length) * ids.length
            // An open note only shows its outgoing and incoming models, even
            // when their slides are several positions apart in the carousel.
            const jump = Math.abs(target - previous)
            if (expanded && reveal > 0.99 && !dragOffset && jump > 1) {
                if ((i - target) % ids.length === 0) offset = (target - position) / jump
                else if ((i - previous) % ids.length === 0) offset = (previous - position) / jump
                else offset = 2
            }
            const distance = Math.abs(offset)
            // Let the outgoing pieces recede before they pass behind the navigation arrows.
            const exit = T.MathUtils.smoothstep(distance, 1, 1.36)
            group.visible = shade.visible = exit < 1
            if (!group.visible) return

            const side = T.MathUtils.smoothstep(distance, 0, 1)
            const focus = 1 - side
            const float = reduced.matches ? 0 : Math.sin(t * 1.48 + i * 2.2)
            // Make room beside the selected model for the note. On phones it takes
            // the place of the model, so the controls stay in reach.
            const size = (focus + side * sideScale) * (1 - exit) * (1 - reveal * (shift ? side + 0.12 * focus : 1))
            const x = shift ? step * offset * (1 - 0.52 * reveal) - shift * reveal
                : step * offset + side * offset * reveal
            const y = float * 0.043 * Math.sqrt(size) + side * 0.045
            group.position.set(x, y, -2.63 * side - 3.5 * exit)
            subject.scale.setScalar(modelScale * size)
            const turn = -Math.sin(Math.PI * reveal) * 0.25 * focus
            const pitch = focus * (tilt.y * 0.24 + Math.sin(t * 0.91) * 0.075)
            const yaw = focus * (tilt.x * 0.52 + Math.sin(t * 0.83) * 0.18) - offset * 0.17
            subject.rotation.set(rotation[0] + pitch, rotation[1] + yaw + turn, rotation[2] + float * 0.032, 'ZXY')

            // Keep the marks behind the model, even as it shrinks. The scene's
            // warm fog softens them and fades them out on the side slides.
            accents.visible = focus > 0.05
            accents.position.set(0, -float * 0.017, -4.4 - 1.3 * side - 0.8 * reveal)
            accents.scale.setScalar(size / 100)
            accents.rotation.set(pitch * 0.46, yaw * 0.52, float * 0.028, 'ZXY')
            accents.children.forEach((piece, j) => {
                const wave = Math.sin(t * 0.85 + j * 2.1 + i)
                piece.rotation.x = 0.2 + wave * 0.08
                piece.rotation.y = (j % 2 ? 0.38 : -0.38) + wave * 0.18
            })

            // A higher object casts a broader, fainter shadow at the same ground level.
            shade.position.set(x, side * 0.045 - 0.61 * size, -7)
            shade.scale.set((1.05 + 0.08 * float) * width * size, 0.13 * size, 1)
            shade.material.opacity = (0.18 - 0.044 * float) * Math.sqrt(size)

            if (!pose) return
            // Blend from the current drag and pointer angles into the jump.
            const { blend } = pose
            accents.scale.multiplyScalar(1 - blend)
            if (ids[i] !== 'game') {
                group.visible = shade.visible = blend < 1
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
        const idle = !flight && !dragOffset && Math.abs(position - target) < 0.001 && Math.abs(Number(expanded) - noteProgress) < 0.001 &&
            tilt.distanceToSquared(pointer) < 0.00001
        if (!reduced.matches && idle && now - last < 32) return requestDraw()
        const dt = Math.min(now - last, 64)
        last = now
        const ease = reduced.matches ? 1 : 1 - Math.exp(-dt / 95)
        position = dragOffset ? target + dragOffset : T.MathUtils.lerp(position, target, ease)
        noteProgress = T.MathUtils.lerp(noteProgress, Number(expanded), ease)
        tilt.lerp(pointer, ease)
        draw(now)
        if (!reduced.matches) requestDraw()
    }

    function resize() {
        const { clientWidth: width, clientHeight: height } = canvas
        if (!width || !height) return
        const style = getComputedStyle(canvas)
        // Use the same CSS layout for the hit areas, stills and 3D objects.
        unit = center.clientWidth
        stepPixels = width * Number(style.getPropertyValue('--step'))
        step = stepPixels / unit
        sideScale = Number(style.getPropertyValue('--side-scale'))
        shift = width * Number(style.getPropertyValue('--shift')) / unit
        camera.right = width / (2 * unit)
        camera.left = -camera.right
        camera.top = height / (2 * unit)
        camera.bottom = -camera.top
        camera.updateProjectionMatrix()
        resolution(cell)
        flight?.measure()
        draw(reduced.matches ? 0 : performance.now())
    }

    function select(index: number) {
        previous = target
        target = index
        dragOffset = 0
        pointer.set(0, 0)
        if (reduced.matches || !visible) position = index
        requestDraw()
    }

    function drag(offset: number) {
        if (reduced.matches) return
        dragOffset = T.MathUtils.clamp(offset / stepPixels, -1, 1)
        requestDraw()
    }

    function point(x: number, y: number) {
        if (!reduced.matches) pointer.set(x, y)
    }

    function expand(open: boolean, race: HTMLElement | null) {
        endFlight()
        expanded = open
        racing = !!race
        if (race && !reduced.matches && visible) flight = startFlight(race, canvas)
        if (racing && !flight) renderer.clear()
        if (reduced.matches || !visible) noteProgress = Number(open)
        requestDraw()
    }

    function onMotionChange() {
        endFlight()
        if (racing) renderer.clear()
        tilt.set(0, 0)
        noteProgress = Number(expanded)
        select(target)
    }

    function setVisible(inView: boolean) {
        visible = inView
        if (!visible) {
            cancelAnimationFrame(frame)
            frame = 0
        } else requestDraw()
    }
    const size = new ResizeObserver(resize)
    size.observe(canvas)
    size.observe(center)
    reduced.addEventListener('change', onMotionChange)
    resize()

    function dispose() {
        cancelAnimationFrame(frame)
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

    return { select, point, expand, drag, setVisible, dispose }
}
