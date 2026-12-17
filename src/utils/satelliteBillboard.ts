import type { SatelliteInfo } from '../types/globe'

export const SATELLITE_SPRITE_URL = '/satellite-sprite.png'
export const SATELLITE_BILLBOARD_DISPLAY_SIZE = 68

const FALLBACK_RENDER_SIZE = 256

let spriteImagePromise: Promise<HTMLImageElement | null> | null = null

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

export function preloadSatelliteSprite(): Promise<HTMLImageElement | null> {
  if (!spriteImagePromise) {
    spriteImagePromise = loadImage(SATELLITE_SPRITE_URL)
  }
  return spriteImagePromise
}

function drawTransparentFallbackSatellite(
  ctx: CanvasRenderingContext2D,
  sat: SatelliteInfo,
) {
  const [r, g, b] = sat.color
  const accent = `rgb(${r}, ${g}, ${b})`
  const cx = FALLBACK_RENDER_SIZE / 2
  const cy = FALLBACK_RENDER_SIZE / 2

  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(-Math.PI / 10)

  // Left & right solar arrays (transparent background, crisp metallic frames)
  for (const offsetX of [-104, 34]) {
    const grad = ctx.createLinearGradient(offsetX, -22, offsetX + 70, 22)
    grad.addColorStop(0, '#1e3a5f')
    grad.addColorStop(0.5, '#3b6ea5')
    grad.addColorStop(1, '#172554')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.roundRect(offsetX, -22, 70, 44, 4)
    ctx.fill()

    ctx.strokeStyle = 'rgba(226, 232, 240, 0.7)'
    ctx.lineWidth = 2
    ctx.stroke()

    ctx.strokeStyle = 'rgba(147, 197, 253, 0.4)'
    ctx.lineWidth = 1.2
    for (let col = 1; col < 3; col++) {
      const lx = offsetX + (70 / 3) * col
      ctx.beginPath()
      ctx.moveTo(lx, -20)
      ctx.lineTo(lx, 20)
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.moveTo(offsetX + 2, 0)
    ctx.lineTo(offsetX + 68, 0)
    ctx.stroke()
  }

  // Trusses
  ctx.strokeStyle = '#cbd5e1'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(-34, 0)
  ctx.lineTo(-22, 0)
  ctx.moveTo(22, 0)
  ctx.lineTo(34, 0)
  ctx.stroke()

  // Gold thermal foil bus
  const busGrad = ctx.createLinearGradient(-24, -24, 24, 24)
  busGrad.addColorStop(0, '#f59e0b')
  busGrad.addColorStop(0.45, '#fde047')
  busGrad.addColorStop(1, '#b45309')
  ctx.fillStyle = busGrad
  ctx.beginPath()
  ctx.roundRect(-24, -24, 48, 48, 6)
  ctx.fill()
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)'
  ctx.lineWidth = 2
  ctx.stroke()

  // Parabolic dish
  ctx.fillStyle = '#f8fafc'
  ctx.beginPath()
  ctx.arc(-8, 12, 16, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#94a3b8'
  ctx.lineWidth = 2
  ctx.stroke()

  // Status beacon
  ctx.fillStyle = accent
  ctx.beginPath()
  ctx.arc(10, -10, 4, 0, Math.PI * 2)
  ctx.fill()

  ctx.restore()
}

export async function createSatelliteBillboardCanvas(sat: SatelliteInfo): Promise<HTMLCanvasElement> {
  const sprite = await preloadSatelliteSprite()
  const canvas = document.createElement('canvas')
  canvas.width = FALLBACK_RENDER_SIZE
  canvas.height = FALLBACK_RENDER_SIZE

  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas

  ctx.clearRect(0, 0, FALLBACK_RENDER_SIZE, FALLBACK_RENDER_SIZE)

  if (sprite) {
    ctx.drawImage(sprite, 0, 0, FALLBACK_RENDER_SIZE, FALLBACK_RENDER_SIZE)
  } else {
    drawTransparentFallbackSatellite(ctx, sat)
  }

  return canvas
}
