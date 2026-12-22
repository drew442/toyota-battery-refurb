// Decode in this tab. A scan only fills a text field. Never use its value as a URL.
let current
export function stopCamera() {
  const capture = current
  current = null
  if (!capture) return
  clearTimeout(capture.timer)
  capture.stream?.getTracks().forEach((t) => t.stop())
  capture.video.srcObject = null
  capture.container.remove()
}
window.addEventListener('pagehide', stopCamera)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopCamera()
})

async function decode(image, w, h) {
  // Browser QR support varies. One local decoder keeps the camera and photo paths identical.
  await import('/vendor/jsQR.js')
  const scale = Math.min(1, 1100 / Math.max(w, h))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(h * scale)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
  return window.jsQR(data.data, data.width, data.height)?.data
}

function fill(input, value, initial) {
  if (!input.isConnected || input.value !== initial || !input.closest('dialog[open]')) return
  if (!value?.trim() || value.length > 240 || /[\u0000-\u001f]/.test(value))
    throw Error('Show one QR code or type the serial.')
  input.form.querySelector('#error').textContent = ''
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
  input.focus()
}

export async function readPhoto(picker) {
  stopCamera()
  const input = picker.form.elements.namedItem(picker.dataset.qr)
  const initial = input.value
  const bitmap = await createImageBitmap(picker.files[0])
  try {
    const result = await decode(bitmap, bitmap.width, bitmap.height)
    fill(input, result, initial)
  } finally {
    bitmap.close()
    picker.value = ''
  }
}

export async function scan(button, target, report) {
  stopCamera()
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia)
    return report(Error('Use HTTPS for the camera. You can also select a photo or type the serial.'))
  button.form.querySelector('#error').textContent = ''
  const input = button.form.elements.namedItem(target)
  const initial = input.value
  const container = document.createElement('div')
  container.className = 'camera stack'
  container.innerHTML =
    '<video muted playsinline></video><span>Centre one QR code in the frame.</span><button type="button">Stop camera</button>'
  container.querySelector('button').onclick = stopCamera
  const video = container.querySelector('video')
  button.after(container)
  container.scrollIntoView({ block: 'nearest' })
  const capture = (current = { video, container })
  const active = () => current === capture && input.closest('dialog[open]') && input.value === initial
  const fail = (msg) => {
    if (current !== capture) return
    stopCamera()
    report(Error(msg))
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: 'environment' } },
    })
    if (!active()) {
      stream.getTracks().forEach((track) => track.stop())
      if (current === capture) stopCamera()
      return
    }
    capture.stream = stream
    video.srcObject = stream
    await video.play()
    const read = async () => {
      try {
        if (!active()) return
        if (video.videoWidth) {
          const code = await decode(video, video.videoWidth, video.videoHeight)
          if (!active()) return
          if (code) {
            fill(input, code, initial)
            stopCamera()
            return
          }
        }
        capture.timer = setTimeout(read, 230)
      } catch {
        fail('Cannot read this QR code. Select a photo or type the serial.')
      } finally {
        if (current === capture && !active()) stopCamera()
      }
    }
    await read()
  } catch {
    fail('Camera unavailable. Check camera access, select a photo or type the serial.')
  }
}
