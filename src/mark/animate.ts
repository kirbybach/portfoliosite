import { createWordmark, start } from './wordmark'
import { styles } from './styles'
import { logoUrl, selectStyle } from './selection'

type Pose = typeof start
const clamp = (angle: number) => Math.max(-1.25, Math.min(1.25, angle))

export async function animateWordmark(canvas: HTMLCanvasElement, handle: HTMLButtonElement, initial: number) {
  const { mark, glint, draw, resize, dispose, setStyle, prepare, warm } = await createWordmark(canvas, initial)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const events = new AbortController()
  const options = { signal: events.signal }
  let index = initial
  let pose = start
  let target = start
  let frame = 0
  let last = 0
  let popped = -Infinity
  let drag: { id: number; x: number; y: number; origin: Pose; moved: boolean } | undefined
  const pointer = { x: 0, y: 0, near: 0 }

  // Only precompute the next style, and only off the main thread.
  function prepareNext() {
    const next = (index + 1) % styles.length
    new Image().src = logoUrl(next)
    warm(next)
  }

  function requestDraw() {
    if (!frame) frame = requestAnimationFrame(render)
  }

  function render(now: number) {
    frame = 0
    const dt = Math.min(50, now - last)
    last = now
    const ease = reduced.matches ? 1 : 1 - Math.exp(-dt / 130)
    function approach(value: number, goal: number) {
      if (Math.abs(goal - value) < 0.0005) return goal
      if (ease < 1) requestDraw()
      return value + (goal - value) * ease
    }

    pose = { x: approach(pose.x, target.x), y: approach(pose.y, target.y) }
    // Keep the light at a constant distance from the tilted face.
    glint.position.set(pointer.x - 0.65, pointer.y + 0.9, 1.12 + pointer.x * 0.27 - pointer.y * 0.36)
    glint.intensity = approach(glint.intensity, pointer.near * 0.55)
    mark.position.y = approach(mark.position.y, reduced.matches ? 0 : pointer.near * 0.045)

    // Inflate past full size once and settle. Scale in model space so highlights
    // and bevels respond to the squash as well as to rotation.
    const t = Math.min(1, Math.max(0, now - popped) / 480)
    const pop = reduced.matches ? 0 : (1 - t) ** 3 * (2.35 * t - 0.35)
    mark.scale.x = 1 + pop * 0.55
    mark.scale.y = 1 + pop
    if (t < 1 && !reduced.matches) requestDraw()
    draw(pose)
  }

  async function changeStyle() {
    index = (index + 1) % styles.length
    const requested = index
    const geometry = await prepare(requested)
    if (events.signal.aborted || index !== requested) return
    setStyle(index, geometry)
    selectStyle(index)
    popped = performance.now()
    target = start
    if (!reduced.matches) {
      pose = { x: -0.08, y: 0.02 }
      burst(handle, styles[index].ink)
    }
    prepareNext()
    requestDraw()
  }

  function leave() {
    if (!pointer.near) return
    pointer.near = 0
    requestDraw()
  }

  window.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch' || !event.isPrimary) return
    const box = handle.getBoundingClientRect()
    const x = event.clientX - box.left - box.width / 2
    const y = event.clientY - box.top - box.height / 2
    const outside = Math.hypot(
      Math.max(0, Math.abs(x) - box.width / 2),
      Math.max(0, Math.abs(y) - box.height / 2),
    )
    if (outside >= 55) return leave()
    pointer.near = 1 - outside / 55
    pointer.x = x / box.width * 5.2
    pointer.y = -y / box.height * 1.22
    requestDraw()
  }, options)
  document.documentElement.addEventListener('pointerleave', leave, options)
  window.addEventListener('scroll', leave, options)
  window.addEventListener('blur', leave, options)

  handle.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0 || drag) return
    handle.setPointerCapture(event.pointerId)
    target = pose
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, origin: pose, moved: false }
  }, options)

  handle.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id) return
    const dx = event.clientX - drag.x
    const dy = event.clientY - drag.y
    if (!drag.moved && Math.hypot(dx, dy) < 4) return
    drag.moved = true
    const speed = 4 / handle.clientWidth
    pose = target = { x: clamp(drag.origin.x + dy * speed), y: clamp(drag.origin.y + dx * speed) }
    requestDraw()
  }, options)

  function release(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.id) return
    const tapped = !drag.moved && event.type === 'pointerup'
    drag = undefined
    if (tapped) changeStyle()
    else {
      target = start
      requestDraw()
    }
  }

  handle.addEventListener('pointerup', release, options)
  handle.addEventListener('lostpointercapture', release, options)
  handle.addEventListener('pointercancel', release, options)
  handle.addEventListener('click', (event) => {
    if (event.detail === 0) changeStyle()
  }, options)
  handle.addEventListener('keydown', (event) => {
    if (drag || !event.key.startsWith('Arrow')) return
    event.preventDefault()
    const dx = Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft')
    const dy = Number(event.key === 'ArrowDown') - Number(event.key === 'ArrowUp')
    target = { x: clamp(target.x + dy * 0.16), y: clamp(target.y + dx * 0.16) }
    requestDraw()
  }, options)
  handle.addEventListener('blur', () => {
    if (!drag) target = start
    requestDraw()
  }, options)
  reduced.addEventListener('change', requestDraw, options)

  // Paint the resting pose before React swaps out the matching still.
  resize()
  draw(start)
  const size = new ResizeObserver(() => {
    resize()
    requestDraw()
  })
  size.observe(canvas)
  prepareNext()

  return () => {
    cancelAnimationFrame(frame)
    events.abort()
    size.disconnect()
    dispose()
  }
}

// Small bubbles radiate from the edge of the lettering.
function burst(handle: HTMLButtonElement, ink: string) {
  const scale = handle.clientWidth / 500
  for (let i = 0; i < 16; i++) {
    const angle = i * Math.PI / 8 + 0.15
    const bubble = document.createElement('span')
    bubble.className = 'hero-mark-bubble'
    const size = 5 + i * 7 % 11
    const x = Math.cos(angle)
    const y = Math.sin(angle)
    const distance = (20 + (i * 13 % 24)) * scale
    Object.assign(bubble.style, {
      width: size + 'px', height: size + 'px',
      left: (50 + 46 * x) + '%', top: (50 + 38 * y) + '%',
      color: i % 3 ? ink : '#ffba27',
      background: i % 2 ? 'white' : 'currentColor',
    })
    handle.append(bubble)
    const move = (amount: number) => `translate(${x * distance * amount}px, ${y * distance * amount}px)`
    const motion = bubble.animate([
      { transform: 'scale(0)', opacity: 0 },
      { transform: move(0.55), opacity: 1, offset: 0.35 },
      { transform: move(1) + ' scale(0.2)', opacity: 0 },
    ], { duration: 350 + size * 12, easing: 'ease-out' })
    motion.onfinish = () => bubble.remove()
  }
}
