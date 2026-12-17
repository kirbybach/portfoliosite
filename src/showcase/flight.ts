import { MathUtils } from 'three'

const { lerp, smoothstep } = MathUtils
const touchdown = 1.08
const colors = ['#ffb432', '#fff09b', '#ff6842', '#e64734']

// The car stays in the map's WebGL scene. This little canvas only draws
// the paper breaking up behind it, the exhaust and the dust at the tires.
export function startFlight(paper: HTMLElement, canvas: HTMLCanvasElement, car: HTMLElement) {
    const pixels = paper.querySelector<HTMLCanvasElement>('.race-pixels')!
    const racer = paper.querySelector<HTMLElement>('.race-sprite')!
    const context = pixels.getContext('2d')
    if (!context) return
    const ctx = context
    const started = performance.now()
    paper.dataset.flight = 'air'
    const paperColor = getComputedStyle(paper).getPropertyValue('--bg-primary')
    let cx = 0, cy = 0, landing = 0, ground = 0
    let startX = 0, startY = 0, startWidth = 0
    let spriteWidth = 0
    let radius = 0, viewWidth = 0, viewHeight = 0

    // Measure the first frame of the actual sprite, including the responsive
    // road position. Its tire contact is row 33 in a 56 x 36 frame.
    function measure() {
        const box = paper.getBoundingClientRect()
        const view = canvas.getBoundingClientRect()
        const sprite = racer.getBoundingClientRect()
        cx = view.left + view.width / 2 - box.left
        cy = view.top + view.height / 2 - box.top
        viewWidth = view.width
        viewHeight = view.height
        startX = cx + car.offsetLeft - viewWidth / 2
        startY = cy + car.offsetTop - viewHeight / 2
        startWidth = car.offsetWidth * 1.14
        landing = sprite.left + sprite.width / 2 - box.left
        ground = sprite.bottom - sprite.height / 12 - box.top
        spriteWidth = sprite.width
        pixels.width = Math.round(box.width)
        pixels.height = Math.round(box.height)
        radius = Math.hypot(Math.max(landing, box.width - landing), Math.max(ground, box.height - ground))
        ctx.fillStyle = paperColor
        ctx.fillRect(0, 0, pixels.width, pixels.height)
    }
    measure()

    function reveal(t: number) {
        const { width, height } = pixels
        const wave = smoothstep(t, .72, 1.44)
        ctx.clearRect(0, 0, width, height)
        if (wave >= 1) return
        ctx.fillStyle = paperColor
        if (!wave) {
            ctx.fillRect(0, 0, width, height)
            return
        }
        // A fixed pattern keeps the edge irregular without random flicker.
        const reach = lerp(-40, radius + 60, wave)
        for (let y = 0; y < height; y += 12) {
            for (let x = 0; x < width; x += 12) {
                const noise = (x * 13 + y * 97 + x * y) % 67 - 33
                const distance = Math.sqrt((x - landing) ** 2 + (y - ground) ** 2) + noise
                if (distance < reach) continue
                const inset = distance - reach < 22 ? 3 : 0
                ctx.fillRect(x, y, 12 - 2 * inset, 12 - 2 * inset)
            }
        }
    }

    // Work in layout pixels until the last step so different camera scales
    // and aspect ratios all finish on the same two points of contact.
    function path(t: number, unit: number) {
        const windup = smoothstep(t, 0, .14)
        const launch = smoothstep(t, .08, .59)
        const turn = smoothstep(t, .52, touchdown + .04)
        const fall = Math.max(0, (t - .68) / (touchdown - .68))
        const impact = Math.max(0, t - touchdown)
        const bounce = Math.sin(impact * 34) * Math.exp(-impact * 15)
        const left = cx - Math.min(viewWidth / 2 - unit * .53, pixels.width * .29, unit * .78)
        const top = cy - Math.min(unit * .57, pixels.height * .36, viewHeight / 2 - unit * .44)
        const approach = lerp(startWidth, unit * 1.26, smoothstep(t, .06, .43))
        const width = lerp(approach, spriteWidth * .93, smoothstep(t, .49, 1.02))
        const x = lerp(lerp(startX + windup * unit * .04, left, launch), landing, turn)
        const y = lerp(
            lerp(lerp(startY, cy + unit * .06, smoothstep(t, .03, .32)), top, smoothstep(t, .29, .68)),
            ground - width * .194, Math.min(1, fall * fall)
        ) + 7 * bounce
        const yaw = lerp(.66, Math.PI * .5, launch) + Math.PI * .5 * smoothstep(t, .54, 1)
        const roll = -.08 - .35 * Math.sin(launch * Math.PI) + .36 * launch
            - .56 * turn + .28 * smoothstep(t, .94, touchdown) + .045 * bounce
        return { x, y, width, yaw, roll, bounce }
    }

    function spark(x: number, y: number, size: number, color: string) {
        ctx.fillStyle = color
        ctx.fillRect(3 * Math.round(x / 3), 3 * Math.round(y / 3), size, size)
    }

    function sample(now: number, unit: number) {
        const t = Math.max(0, (now - started) / 1000)
        if (t >= 1.52) return
        const { x, y, width, yaw, roll, bounce } = path(t, unit)
        reveal(t)

        // Sample the exhaust's past positions, independent of display refresh.
        for (let i = Math.floor(t * 65); i >= 0 && i > t * 65 - 15; i--) {
            const time = i / 65
            if (time < .16 || time > .98) continue
            const tail = path(time, unit)
            const age = t - time
            const offset = Math.cos(tail.yaw) * tail.width * .46
            const tx = tail.x + offset + age * offset * .7
            const ty = tail.y + tail.width * .056 - offset * Math.sin(tail.roll)
            const size = age < .08 ? 12 : age < .15 ? 9 : 6
            spark(tx, ty, size, colors[Math.floor(age * 17)])
            spark(tx + Math.cos(i) * 13, ty + Math.sin(i * 7) * (10 + age * 105), size - 3, colors[i % 4])
        }

        // One stepped seam sweeps from the rear bumper to the bonnet. The
        // two cars are clipped to opposite sides so there's never a double.
        const mix = smoothstep(t, touchdown, 1.28)
        const edge = landing - spriteWidth / 2 + Math.round(mix * 56) * spriteWidth / 56
        racer.style.clipPath = `inset(0 ${landing + spriteWidth / 2 - edge}px 0 0)`
        if (t >= touchdown) {
            if (paper.dataset.flight === 'air') paper.dataset.flight = 'landed'
            canvas.style.clipPath = `inset(0 0 0 ${edge - cx + viewWidth / 2}px)`
            for (let i = 0; i < 24; i++) {
                const age = (t - touchdown) * (2.4 + (i % 7) * .23)
                if (age > 1) continue
                const side = i % 2 ? 1 : -1
                spark(landing + side * (47 + age * (24 + (i * 23) % 90)),
                    ground - age * (1 - age) * (25 + i * 5), age < .5 ? 6 : 3, colors[i % 3])
            }
            if (mix < 1) {
                for (let i = 0; i < 10; i++) {
                    spark(edge + Math.sin(i * 3 + mix * 12) * 7, ground - i * 7, 6, colors[i % 2])
                }
            }
        }

        return {
            blend: smoothstep(t, 0, .16), x: (x - cx) / unit, y: (cy - y) / unit,
            width: width / unit, pitch: lerp(.39, .025, smoothstep(t, .4, 1)),
            yaw, roll, bounce, floor: lerp((cy - startY - startWidth * .38) / unit, (cy - ground) / unit, smoothstep(t, .12, .47)),
            cell: t < .79 ? 0 : t < .9 ? 2 : t < 1 ? 3 : 6,
        }
    }

    function dispose() {
        delete paper.dataset.flight
        canvas.style.removeProperty('clip-path')
        racer.style.removeProperty('clip-path')
    }

    return { sample, measure, dispose }
}
