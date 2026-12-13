import * as T from 'three'
import { box, material, paint } from './books'

function oval(parent: T.Object3D, color: string, x: number, y: number, z: number, a: number, b: number, c: number) {
    const mesh = new T.Mesh(new T.SphereGeometry(1,32,20),material(color))
    mesh.scale.set(a,b,c)
    mesh.position.set(x,y,z)
    parent.add(mesh)
    return mesh
}

function arc(parent: T.Object3D, color: string, r: number, points: number[][]) {
    const path = new T.CatmullRomCurve3(points.map(([x,y,z]) => new T.Vector3(x,y,z)))
    parent.add(new T.Mesh(new T.TubeGeometry(path,24,r,10),material(color)))
}

export function plant() {
    const g = new T.Group()
    const blue = '#448adc'
    const pot = new T.Mesh(new T.CylinderGeometry(53,40,89,64),material(blue))
    pot.position.y = 45
    g.add(pot)
    const rim = new T.Mesh(new T.TorusGeometry(52,5,12,56),material('#509bfa'))
    rim.rotation.x = Math.PI/2
    rim.position.y = 89
    g.add(rim)
    oval(g,'#542d1a',0,88,0,51,3,51)
    for (let i = -1; i <= 1; i++) {
        const flower = new T.Group()
        flower.rotation.y = i * .91
        flower.position.y = 46
        for (let j = 0; j < 6; j++) {
            const a = j*Math.PI/3
            const petal = oval(flower,'#fff7de',Math.sin(a)*9,Math.cos(a)*9,47+Math.cos(a)*1.25,4.6,7,1.5)
            petal.rotation.z = -a
        }
        oval(flower,'#ffb834',0,0,48,5,5,2)
        g.add(flower)
    }
    // Swept, ridged leaves. The bend increases toward the tip.
    const leaves = [
        [-60,185,-13],[-12,224,-14],[56,199,-20],[85,135,-3],[-91,143,6],
        [30,169,15],[-31,164,36],[70,105,40],[-66,101,45],[7,122,65],
    ]
    leaves.forEach(([x,y,z],i) => {
        const tip = new T.Vector3(x,y,z)
        const mid = new T.Vector3(x*.35,y+18,z*.55)
        const origin = new T.Vector3(x*.24,88,z*.24)
        const curve = new T.QuadraticBezierCurve3(origin,mid,tip)
        const surface = new T.PlaneGeometry(1,1,8,22)
        const points = surface.attributes.position
        const cross = new T.Vector3(y-88,-x,(i%3-1)*38).normalize()
        for (let j = 0; j < points.count; j++) {
            const t = .5-points.getY(j), v = points.getX(j)*2
            const w = Math.pow(Math.sin(Math.PI*t),.85) * (i<5 ? 20 : 17)
            const p = curve.getPoint(t).addScaledVector(cross,v*w)
            points.setXYZ(j,p.x,p.y,p.z + w*(.38-.46*Math.abs(v)))
        }
        surface.computeVertexNormals()
        const mat = material(['#338460','#60a84d','#227451','#81b948'][i%4])
        mat.side = T.DoubleSide
        g.add(new T.Mesh(surface,mat))
    })
    return g
}

export function cat() {
    const g = new T.Group()
    const fur = '#ee9239', milk = '#fff0cd', stripe = '#b45424', dark = '#472823'
    oval(g,fur,17,43,-16,61,43,51)
    for (let i = 0; i < 3; i++) {
        const x = 20 + i*15
        oval(g,stripe,x,76-i*i*2,0,5,9,21).rotation.z = -i*.22
    }
    arc(g,fur,13,[[65,42,2],[72,23,22],[58,15,40],[38,15,54],[11,14,57]])
    oval(g,milk,8,14,57,17,13,13)
    const head = new T.Group()
    head.position.set(-33,50,27)
    head.rotation.z = -.11
    g.add(head)
    for (const s of [-1,1]) {
        const ear = new T.Mesh(new T.ConeGeometry(20,38,5),material(fur))
        ear.position.set(s*29,32,0)
        ear.rotation.z = -s*.34
        head.add(ear)
        const inner = new T.Mesh(new T.ConeGeometry(11,23,4),material('#fa9a85'))
        inner.position.set(s*30,33,9)
        inner.rotation.z = -s*.34
        head.add(inner)
    }
    oval(head,fur,0,0,0,47,39,39)
    const sleeping = new T.Group(), awake = new T.Group()
    awake.visible = false
    head.add(sleeping,awake)
    for (const s of [-1,1]) {
        oval(head,milk,s*8,-12,34,13,10,5)
        oval(head,'#fc9376',s*27,-9,30,6,3.5,2)
        oval(g,milk,-32+s*20,12,57,17,12,18)
        oval(awake,dark,s*17,0,36,4.8,6.8,3)
        oval(awake,'#fff9ef',s*17-1,2,39,1.45,1.45,1)
        arc(sleeping,dark,1.65,[[s*9,0,39],[s*15,-4,37],[s*21,-4,35],[s*25,0,33]])
    }
    for (const s of [-1,0,1]) {
        oval(head,stripe,s*11,27,25,3.4,12,4).rotation.x = -.75
    }
    oval(head,dark,0,-8,39,4.5,3,2.5)
    return {
        group: g,
        lookUp(t: number) {
            awake.visible = t > .38
            sleeping.visible = !awake.visible
            head.position.y = 50+13*t
            head.rotation.z = -.11+.28*t
            head.rotation.x = -.12*t
        },
    }
}

// A single carcass. The row coordinates are shared by the joinery and the books.
export const bayWidth = 1260
export const pitch = 380
const depth = 254
const rail = 38

function timber(vertical: boolean) {
    const map = paint(vertical ? 128 : 1024, vertical ? 1024 : 128, c => {
        if (vertical) {
            c.translate(128,0)
            c.rotate(Math.PI/2)
        }
        const base = c.createLinearGradient(0,0,0,128)
        base.addColorStop(0,'#ffce90')
        base.addColorStop(.12,'#edb06f')
        base.addColorStop(.84,'#dd9153')
        base.addColorStop(1,'#c57a40')
        c.fillStyle = base
        c.fillRect(0,0,1024,128)
        for (let i = 0; i < 80; i++) {
            c.strokeStyle = i%2 ? '#8b481520' : '#fff1bb3a'
            c.lineWidth = 1 + i%3
            c.beginPath()
            for (let x = 0; x <= 1024; x+=8) {
                c.lineTo(x,i*1.6 + Math.sin(x*.009+i*.45)*5 + Math.sin(x*.025+i*.16)*1.6)
            }
            c.stroke()
        }
    })
    return material(map)
}

export function bookcase(levels: number) {
    const body = new T.Group()
    const height = levels*pitch
    const width = bayWidth + rail*2
    const wood = timber(false)
    const grain = timber(true)
    const end = material('#ca8148')
    const inner = material('#b77745')
    const top = material('#ffcf90')
    const brass = material('#ffc463')
    brass.metalness = .55
    brass.roughness = .26

    // Recessed panels darken towards the corners and the shelf above.
    const panel = material(paint(768,256,c => {
        const light = c.createLinearGradient(0,0,0,256)
        light.addColorStop(0,'#794128')
        light.addColorStop(.22,'#ae7144')
        light.addColorStop(.8,'#d59c62')
        light.addColorStop(1,'#9e6335')
        c.fillStyle = light
        c.fillRect(0,0,768,256)
        const sides = c.createLinearGradient(0,0,768,0)
        sides.addColorStop(0,'#52230883')
        sides.addColorStop(.09,'#52230800')
        sides.addColorStop(.91,'#52230800')
        sides.addColorStop(1,'#52230883')
        c.fillStyle = sides
        c.fillRect(0,0,768,256)
        for (let i = 1; i < 8; i++) {
            c.fillStyle = '#70381835'
            c.fillRect(96*i,0,2,256)
            c.fillStyle = '#ffeda425'
            c.fillRect(96*i+2,0,1,256)
        }
    }))
    for (let i = 0; i < levels; i++) {
        const y = i*pitch
        box(body,[bayWidth+6,pitch-8,18],2,panel,0,y+pitch/2-3,-depth/2+7)
        if (i) box(body,[bayWidth+10,31,depth-6],5,[end,end,top,end,wood,end],0,y-15.5,0)
    }
    for (const side of [-1,1]) {
        const x = side*(bayWidth+rail)/2
        const faces = [side>0 ? grain : inner,side>0 ? inner : grain,top,end,grain,grain]
        box(body,[rail,height-rail+2,depth],6,faces,x,(height-rail)/2,0)
        for (let i = 0; i <= levels; i++) {
            const bolt = new T.Mesh(new T.SphereGeometry(8,12,8),brass)
            bolt.position.set(x,i*pitch + (i===0 ? 26 : i===levels ? -65 : -16),depth/2)
            bolt.scale.z = .4
            body.add(bolt)
        }
        for (const z of [-1,1]) {
            const foot = new T.Mesh(new T.CylinderGeometry(39,28,89,20),end)
            foot.position.set(side*(width/2-66),-99,z*85)
            foot.rotation.z = side*.14
            body.add(foot)
        }
    }
    const trim = [end,end,top,end,wood,wood]
    box(body,[width+44,rail,depth+38],9,trim,0,height-rail/2,0)
    box(body,[width+32,45,depth+32],8,trim,0,-22,0)
    box(body,[width-6,21,depth-4],5,end,0,-53,0)
    return body
}

// The folded end of a fabric bookmark hangs over the lip of each shelf.
export function bookmark(color: string, bottom: boolean) {
    const tab = new T.Group()
    const cloth = material(color)
    const shape = new T.Shape()
    shape.moveTo(-30,0)
    shape.lineTo(30,0)
    shape.lineTo(30,-83)
    shape.lineTo(0,-63)
    shape.lineTo(-30,-83)
    shape.closePath()
    const flag = new T.Mesh(new T.ExtrudeGeometry(shape, {
        depth: 4, bevelThickness: 1, bevelSize: 1, bevelSegments: 2,
    }),cloth)
    flag.rotation.x = -.09
    tab.add(flag)
    box(tab,[61,5,60],2,cloth,0,0,-26)
    oval(tab,'#ffda8c',0,-16,6,7,7,4)
    tab.position.set(-bayWidth/2+46,3,depth/2+(bottom ? 17 : 1))
    return tab
}

export function alarmClock() {
    const clock = new T.Group()
    const red = '#de4936', gold = '#edaa47', ink = '#343044'
    oval(clock,red,0,105,0,94,94,51)
    const dial = new T.Mesh(new T.CylinderGeometry(80,80,22,48),material('#fff1cd'))
    dial.rotation.x = Math.PI/2
    dial.position.set(0,105,35)
    clock.add(dial)
    const rim = new T.Mesh(new T.TorusGeometry(81,7,10,48),material(red))
    rim.position.set(0,105,43)
    clock.add(rim)
    for (const s of [-1,1]) {
        box(clock,[15,53,23],6,material(ink),s*51,25,0).rotation.z = s*.39
        box(clock,[11,45,11],4,material(gold),s*63,180,0).rotation.z = -s*.56
        oval(clock,red,s*68,192,0,46,24,39).rotation.z = -s*.61
    }
    const face = new T.Mesh(new T.CircleGeometry(75,48),material(paint(150,150,c => {
        c.fillStyle = '#fff1cd'
        c.fillRect(0,0,150,150)
        c.translate(75,75)
        c.fillStyle = c.strokeStyle = ink
        for (let i = 0; i < 12; i++) {
            c.fillRect(-3,-70,6,i%3 ? 9 : 15)
            c.rotate(Math.PI/6)
        }
        c.lineCap = c.lineJoin = 'round'
        c.lineWidth = 10
        c.stroke(new Path2D('M-30 -21 L0 0 L38 -32'))
        c.fillStyle = red
        c.beginPath()
        c.arc(0,0,8,0,Math.PI*2)
        c.fill()
    })))
    face.position.set(0,105,52)
    clock.add(face)
    return clock
}

export function coffee() {
    const mug = new T.Group()
    const glaze = '#3077ce'
    const cup = new T.Mesh(new T.CylinderGeometry(78,68,132,48,1,true),material(glaze))
    cup.position.y = 75
    mug.add(cup)
    oval(mug,glaze,0,15,0,68,15,68)
    const rim = new T.Mesh(new T.TorusGeometry(73,7,12,48),material('#a8deff'))
    rim.rotation.x = Math.PI/2
    rim.position.y = 140
    mug.add(rim)
    oval(mug,'#4b271c',0,134,0,74,3,74)
    arc(mug,glaze,13,[[72,115,0],[116,108,0],[124,74,0],[105,43,0],[64,35,0]])
    for (const s of [-1,1]) {
        oval(mug,'#fff4df',s*12,78,72,17,31,4).rotation.z = -s*.65
    }
    return mug
}
