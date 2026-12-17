import { makeGeometry, type LetterRequest } from './letters'

self.onmessage = ({ data }: MessageEvent<LetterRequest>) => {
  const geometry = makeGeometry(data)
  const position = geometry.getAttribute('position').array
  const normal = geometry.getAttribute('normal').array
  const color = geometry.getAttribute('color').array
  const faces = geometry.index!.array
  // Transfer the mesh buffers directly, without a second copy on the UI thread.
  self.postMessage({ index: data.index, position, normal, color, faces }, {
    transfer: [position.buffer, normal.buffer, color.buffer, faces.buffer],
  })
}
