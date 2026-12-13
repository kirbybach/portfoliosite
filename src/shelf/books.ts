import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { Edition } from './editions'

export function paint(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void, scale = 1) {
    const canvas = document.createElement('canvas')
    canvas.width = width * scale
    canvas.height = height * scale
    const ctx = canvas.getContext('2d')!
    ctx.scale(scale, scale)
    draw(ctx)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    return map
}

export function material(value: string | T.Texture) {
    return new T.MeshStandardMaterial(typeof value === 'string' ? { color: value } : { map: value })
}

export function box(parent: T.Object3D, dims: number[], radius: number, mat: T.Material | T.Material[], x: number, y: number, z: number) {
    const [w,h,d] = dims
    const mesh = new T.Mesh(new RoundedBoxGeometry(w,h,d,3,radius), mat)
    mesh.position.set(x,y,z)
    parent.add(mesh)
    return mesh
}

function binding(item: Edition) {
    const { w, h, ink, color, name, style, volume } = item
    return paint(w, h, c => {
        c.fillStyle = color
        c.fillRect(0,0,w,h)
        // The cloth grain and highlights wrap around the edge of the binding.
        for (let x = 0; x < w; x += .9) {
            c.fillStyle = 'rgba(255,247,216,.065)'
            c.fillRect(x,0,.35,h)
        }
        for (let y = 0; y < h; y += 1.1) {
            c.fillStyle = 'rgba(52,17,18,.065)'
            c.fillRect(0,y,w,.45)
        }
        c.fillStyle = c.strokeStyle = ink
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.translate(w/2,0)
        const band = (y: number, size = 1) => c.fillRect(-w/2,y,w,size)
        if (volume) {
            for (const y of [11, h-16]) { band(y,2.6); band(y+5) }
            // A foil crown and numbered volumes for the five Martin books.
            c.fill(new Path2D('M-12 30 L-5 34 L0 26 L5 34 L12 30 L9 40 H-9Z M-9 42 H9 V44 H-9Z'))
            c.font = 'bold 17px Georgia, serif'
            c.fillText(volume, 0, h-33)
        } else {
            band(12,2)
            band(h-14,2)
            c.save()
            c.translate(0,h-32)
            c.lineWidth = 1.8
            if (style === 'space') {
                c.beginPath()
                c.arc(0,0,7,0,Math.PI*2)
                c.fill()
                c.beginPath()
                c.ellipse(0,0,13,3,-.45,0,Math.PI*2)
                c.stroke()
            } else if (style === 'type') {
                c.font = 'bold 15px monospace'
                c.fillText('>_',0,0)
            } else {
                c.stroke(new Path2D('M0 7 Q-4 3 -10 4 V-7 Q-5 -9 0 -5 Q5 -9 10 -7 V4 Q4 3 0 7 V-5'))
            }
            c.restore()
        }
        const top = volume ? 54 : item.book.status === 'reading' ? 37 : 25
        c.translate(0,(top+h-49)/2)
        c.rotate(Math.PI/2)
        c.font = volume ? 'bold 19px Georgia, serif' : style === 'space' ? '900 22px Arial, sans-serif'
            : style === 'type' ? 'bold 21px monospace' : style === 'bold' ? 'bold 24px Arial, sans-serif' : 'bold 18px Georgia, serif'
        const title = style === 'space' ? name.toUpperCase() : name
        const available = h - top - 49
        if (style !== 'bold' && c.measureText(title).width > available * 1.33) {
            const split = title.indexOf(' ', Math.floor(title.length * .36))
            c.font = 'bold 14px Georgia, serif'
            c.fillText(title.slice(0,split),0,-7,available)
            c.fillText(title.slice(split+1),0,8,available)
        } else c.fillText(title,0,0,available)
        c.resetTransform()
        const edge = c.createLinearGradient(0,0,c.canvas.width,0)
        for (const [p, alpha] of [[0,.66],[.09,.12],[.27,0],[.67,.02],[.91,.18],[1,.54]]) {
            edge.addColorStop(p, 'rgba(27,8,9,' + alpha + ')')
        }
        c.fillStyle = edge
        c.fillRect(0,0,c.canvas.width,c.canvas.height)
    }, 3)
}

// The book's origin sits in the middle of the spine. +X is the cover face.
export function makeBook(item: Edition, front?: T.Texture) {
    const {w,h,color} = item
    const d = h * .668
    const book = new T.Group()
    const cloth = material(color)
    const spine = material(binding(item))
    box(book,[w,h,22],8,[cloth,cloth,cloth,cloth,spine,cloth],0,0,-11)
    const paper = material(paint(128,256,c => {
        const tint = c.createLinearGradient(0,0,128,0)
        tint.addColorStop(0,'#b39166')
        tint.addColorStop(.16,'#e8d5b4')
        tint.addColorStop(.9,'#ead9b9')
        tint.addColorStop(1,'#b69363')
        c.fillStyle = tint
        c.fillRect(0,0,128,256)
        for (let i = 0; i < 128; i+=2) {
            c.fillStyle = i%6 ? '#77370c20' : '#fffde2a0'
            c.fillRect(i,0,.8,256)
        }
    }))
    box(book,[w-9,h-9,d-22],1,paper,0,0,-d/2-6)
    const face = front ? material(front) : cloth
    if (front) {
        face.emissiveMap = front
        face.emissive.setScalar(.19)
    }
    box(book,[4,h,d-8],1.7,[face,cloth,cloth,cloth,cloth,cloth],w/2-2,0,-d/2-4)
    box(book,[4,h,d-8],1.7,cloth,2-w/2,0,-d/2-4)
    if (item.book.status === 'reading') {
        const ribbon = new T.Shape()
        ribbon.moveTo(-8,0)
        ribbon.lineTo(-8,-31)
        ribbon.lineTo(0,-24)
        ribbon.lineTo(8,-31)
        ribbon.lineTo(8,0)
        const tab = new T.Mesh(new T.ExtrudeGeometry(ribbon,{depth:1, bevelEnabled:false}),material('#ff5244'))
        tab.position.set(-w*.22,h/2+2,1)
        book.add(tab)
        box(book,[16,2,31],.8,tab.material,tab.position.x,h/2+1,-13)
    }
    return book
}
