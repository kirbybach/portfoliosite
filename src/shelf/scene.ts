import * as T from 'three'
import { makeBook, paint } from './books'
import { alarmClock, bayWidth, bookcase, bookmark, cat, coffee, pitch, plant } from './objects'
import { levels, type Edition, type Filter } from './editions'

// Draw on demand. Even when the shelf is in view an idle page has no render loop.
function studio(canvas: HTMLCanvasElement, width: number, height: number, fallback: () => void) {
    const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
    const scene = new T.Scene()
    const camera = new T.OrthographicCamera(0,width,height,0,.1,7500)
    camera.position.z = 3400
    const key = new T.DirectionalLight('#fff4e6',2.05)
    key.position.set(-460,700,600)
    const fill = new T.DirectionalLight('#fff7df',.72)
    fill.position.set(400,300,-200)
    scene.add(key,fill,new T.HemisphereLight('#fffcfa','#edd2bc',1.72))
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let disposed = false
    let update: (dt: number) => boolean = () => false
    let last = 0
    function render(time: number) {
        const dt = Math.min((time-last)/1000,.045)
        last = time
        frame = 0
        if (update(motion.matches ? Infinity : dt)) draw()
        renderer.render(scene,camera)
    }
    function draw() {
        if (!disposed && !frame) frame = requestAnimationFrame(render)
    }
    const resize = new ResizeObserver(() => {
        const ratio = Math.min(Math.max(1.5,window.devicePixelRatio),2,2048/Math.max(canvas.clientWidth,canvas.clientHeight))
        renderer.setSize(canvas.clientWidth*ratio,canvas.clientHeight*ratio,false)
        draw()
    })
    resize.observe(canvas)
    canvas.addEventListener('webglcontextlost',fallback)
    return {
        scene, camera, draw,
        animate(fn: typeof update) { update = fn; draw() },
        dispose() {
            disposed = true
            cancelAnimationFrame(frame)
            resize.disconnect()
            canvas.removeEventListener('webglcontextlost',fallback)
            const materials = new Set<T.Material>()
            scene.traverse(obj => {
                if (obj instanceof T.Mesh) {
                    obj.geometry.dispose()
                    for (const mat of [obj.material].flat()) materials.add(mat)
                }
            })
            for (const mat of materials) {
                if ('map' in mat && mat.map instanceof T.Texture) mat.map.dispose()
                mat.dispose()
            }
            // Reset unpack flags if React reuses this canvas.
            const gl = renderer.getContext()
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)
            gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
            renderer.resetState()
            renderer.dispose()
            if (!canvas.isConnected) renderer.forceContextLoss()
        },
    }
}

const width = 1800, height = 2140
const ease = (x: number) => x * x * (3 - 2 * x)

function footprint() {
    const map = paint(128, 128, c => {
        const grad = c.createRadialGradient(64,64,0,64,64,64)
        grad.addColorStop(0,'rgba(56,20,0,.78)')
        grad.addColorStop(.6,'rgba(56,20,0,.44)')
        grad.addColorStop(1,'rgba(56,20,0,0)')
        c.fillStyle = grad
        c.fillRect(0,0,128,128)
    })
    return new T.MeshBasicMaterial({map, transparent:true, depthWrite:false})
}

export function createShelf(canvas: HTMLCanvasElement, fallback: () => void) {
    const app = studio(canvas, width, height, fallback)
    const rig = new T.Group()
    const shelf = bookcase(levels.length)
    const caseHeight = pitch*levels.length
    shelf.position.y = -caseHeight/2-61
    rig.add(shelf)
    app.scene.add(rig)
    const shade = footprint()
    function contact(x: number, y: number, z: number, w: number, d: number) {
        const patch = new T.Mesh(new T.PlaneGeometry(w,d),shade)
        patch.rotation.x = -Math.PI/2
        patch.position.set(x,y+1,z)
        shelf.add(patch)
        return patch
    }
    const ground = contact(0,-144,0,bayWidth*1.33,485)
    ground.material = shade.clone()
    ground.material.opacity = .36
    const kitten = cat()
    kitten.group.position.set(-363,caseHeight,18)
    kitten.group.scale.setScalar(1.74)
    kitten.group.rotation.y = -.4
    shelf.add(kitten.group)
    contact(-363,caseHeight,18,395,310)
    const pot = plant()
    pot.position.set(370,caseHeight,0)
    pot.rotation.y = -.48
    pot.scale.setScalar(1.35)
    shelf.add(pot)
    contact(370,caseHeight,0,228,226)

    const ribbons = { reading: '#ff5345', finished: '#3bb280', shelved: '#ffb72b', 'want-to-read': '#569aff' }
    levels.forEach((items,row) => {
        const floor = pitch * (levels.length-row-1)
        const tab = bookmark(ribbons[items[0].book.status],floor === 0)
        tab.position.y += floor
        shelf.add(tab)
        // Only use the empty outer spaces of a short bottom row.
        if (floor === 0 && items.length <= 2) {
            const clock = alarmClock(), mug = coffee()
            clock.position.set(-469,0,28)
            clock.rotation.y = -.27
            mug.position.set(424,0,26)
            mug.rotation.y = -.36
            shelf.add(clock,mug)
            contact(-469,0,28,256,162)
            contact(435,0,26,230,185)
        }
    })

    // A soft shadow on the recessed timber fades as the book leaves its shelf.
    const cast = new T.MeshBasicMaterial({
        transparent: true, depthWrite: false,
        map: paint(128,128,c => {
            c.filter = 'blur(11px)'
            c.fillStyle = '#351401a8'
            c.fillRect(24,21,80,110)
        }),
    })
    const loader = new T.TextureLoader()
    let disposed = false
    const models = levels.flatMap((items,row) => items.map((item, index) => {
        const map = loader.load(item.book.cover, texture => {
            if (disposed) return
            // The largest book displays at about 250 CSS pixels tall.
            const original = texture.image as HTMLImageElement
            if (original.height > 640) {
                const copy = document.createElement('canvas')
                copy.width = Math.round(original.width * 640 / original.height)
                copy.height = 640
                copy.getContext('2d')!.drawImage(original,0,0,copy.width,copy.height)
                texture.image = copy
                texture.needsUpdate = true
            }
            app.draw()
        }, undefined, () => { if (!disposed) fallback() })
        map.colorSpace = T.SRGBColorSpace
        map.anisotropy = 4
        const book = makeBook(item,map)
        // Center the pivot in the page block so dragging turns the entire book.
        book.position.z = item.h * .334
        book.scale.set(.82, 1, 1.055)
        const group = new T.Group()
        group.add(book)
        app.scene.add(group)
        const spacing = Math.min(326, (bayWidth-76)/items.length)
        const x = (index-(items.length-1)/2)*spacing
        const y = (levels.length-1-row)*pitch
        const shadow = contact(x,y,62,item.h*.96,126)
        const back = new T.Mesh(new T.PlaneGeometry(item.h*1.14,item.h*1.05),cast.clone())
        back.position.set(x+40,y+item.h*.525,-110)
        shelf.add(back)
        const lean = .095
        const rest = new T.Vector3(x,y+(item.h*Math.cos(lean)+item.w*book.scale.x*Math.sin(lean))/2,62)
        const orientation = new T.Quaternion().setFromEuler(new T.Euler(0,-Math.PI/2,lean,'YZX'))
        // Keep the case intact when filtering. Slide the other covers into the shade.
        const surfaces = new Map<T.MeshStandardMaterial, {color: T.Color, glow: number}>()
        book.traverse(node => {
            if (!(node instanceof T.Mesh)) return
            for (const mat of [node.material].flat()) {
                surfaces.set(mat,{color:mat.color.clone(),glow:mat.emissiveIntensity})
            }
        })
        return { group, item, rest, orientation, shadow, back, surfaces, hover: 0, slide: 0, dim: 0 }
    }))
    const landing = new T.Vector3(width*.777,height*.49,1240)
    const forward = new T.Vector3()
    const turn = new T.Quaternion()
    const eye = new T.Euler()
    const restTurn = new T.Quaternion()
    let active: Edition | null = null
    let hovered: Edition | null = null
    let filter: Filter = 'all'
    let angle = 0, drag = 0, yaw = 0, orbit = 0, zoom = 0
    let pitchDrag = 0, tilt = 0
    let alert = false, head = 0, sleep: number | undefined
    app.animate(dt => {
        let moving = false
        function damp(value: number, goal: number, rate: number) {
            if (Math.abs(value-goal)<.001) return goal
            moving = true
            return value+(goal-value)*(1-Math.exp(-rate*dt))
        }
        head = damp(head, alert ? 1 : 0, 12)
        kitten.lookUp(head)
        yaw = damp(yaw,orbit,20)
        angle = damp(angle,drag,19)
        tilt = damp(tilt,pitchDrag,19)
        turn.setFromEuler(eye.set(.07+tilt,-1.35+angle,-.035,'XYZ'))
        // Let the previous cover clear the display area before the next swings in.
        const returning = Number.isFinite(dt) && models.some(m => m.item !== active && m.slide > .5)
        const zoomDelta = (active ? 1 : 0) - zoom
        zoom += Math.sign(zoomDelta)*Math.min(Math.abs(zoomDelta),dt*2.15)
        const open = ease(zoom)
        for (const model of models) {
            const selected = model.item === active
            model.hover = damp(model.hover, !selected && model.item === hovered ? 1 : 0, 18)
            const dim = filter !== 'all' && filter !== model.item.book.status && model.item !== hovered
            const amount = damp(model.dim, dim ? 1 : 0, 12)
            if (model.dim !== amount) {
                model.dim = amount
                for (const [mat, base] of model.surfaces) {
                    mat.color.copy(base.color).multiplyScalar(1-.8*amount)
                    mat.emissiveIntensity = base.glow*(1-.85*amount)
                }
            }
            const goal = selected && !returning ? 1 : 0
            const delta = goal-model.slide
            model.slide += Math.sign(delta)*Math.min(Math.abs(delta),dt*(selected ? 2.1 : 3.15))
            moving ||= model.slide !== goal || (selected && returning)
        }
        moving ||= zoom !== (active ? 1 : 0)
        const scale = Math.min(1, 2140/(caseHeight+670)) * (1-.355*open)
        rig.scale.setScalar(scale)
        rig.position.set(width*(.49-.204*open),height*.496,0)
        rig.quaternion.setFromEuler(eye.set(.29,.48+yaw,0,'XYZ'))
        rig.updateMatrixWorld()
        forward.set(0,0,1).applyQuaternion(rig.quaternion)
        for (const model of models) {
            const { group, item, rest, orientation, shadow, back, hover, slide, dim } = model
            const t = ease(Math.max(0,(slide-.16)/.84))
            const pull = Math.sin(Math.PI*slide)
            const depth = hover*65 - dim*93
            group.position.copy(rest).applyMatrix4(shelf.matrixWorld)
            group.position.addScaledVector(forward, depth*scale)
            group.position.y += hover*10
            // Move out past the front rail before crossing the other books.
            group.position.addScaledVector(forward, ease(Math.min(1,slide/.24))*165*scale)
            group.position.lerp(landing,t)
            group.position.y += Math.sin(Math.PI*t)*72
            group.position.z += pull * 440
            group.quaternion.copy(restTurn.multiplyQuaternions(rig.quaternion,orientation)).slerp(turn,t)
            group.scale.setScalar(T.MathUtils.lerp(scale,886/item.h,t))
            back.material.opacity = (1-hover*.45)*(1-ease(Math.min(1,slide*3)))
            shadow.scale.setScalar(1-t)
            shadow.position.z = rest.z + depth
        }
        return moving
    })

    const ray = new T.Raycaster()
    const targets = [...models.map(model => model.group),kitten.group]
    function hit(clientX: number, clientY: number) {
        const bounds = canvas.getBoundingClientRect()
        const point = new T.Vector2(2*(clientX-bounds.x)/bounds.width-1,1-2*(clientY-bounds.y)/bounds.height)
        ray.setFromCamera(point,app.camera)
        const nearest = ray.intersectObjects(targets,true)[0]
        // The cover slides slightly towards the pointer on hover. Its original
        // footprint stays clickable, especially near the left and top edges.
        if (!nearest) {
            const model = models.find(m => m.item === hovered && !m.slide)
            if (!model) return null
            const resting = model.rest.clone().applyMatrix4(shelf.matrixWorld)
            if (filter !== 'all' && filter !== model.item.book.status) {
                resting.addScaledVector(forward,-93*rig.scale.x)
            }
            ray.ray.origin.add(model.group.position).sub(resting)
            return ray.intersectObject(model.group,true).length ? model.item : null
        }
        let node = nearest.object
        while (node.parent && node.parent !== shelf && node.parent !== app.scene) node = node.parent
        if (node === kitten.group) return 'cat' as const
        return models.find(m => m.group === node)?.item ?? null
    }
    return {
        hit,
        filter(status: Filter) { filter = status; app.draw() },
        orbit(radians: number) { orbit = T.MathUtils.clamp(radians,-1.14,.32); app.draw() },
        hover(item: Edition | null) { hovered = item; app.draw() },
        select(item: Edition | null) { active = item; drag = pitchDrag = 0; app.draw() },
        rotate(radians: number, vertical = 0) {
            drag = T.MathUtils.clamp(radians,-1.15,1.27)
            pitchDrag = T.MathUtils.clamp(vertical,-.56,.56)
            app.draw()
        },
        wake() {
            alert = true
            app.draw()
            clearTimeout(sleep)
            sleep = window.setTimeout(() => { alert = false; app.draw() }, 1500)
        },
        dispose() { disposed = true; clearTimeout(sleep); app.dispose() },
    }
}
