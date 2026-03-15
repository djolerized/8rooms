import sharp from 'sharp'
import path from 'path'
import fs from 'fs'

export async function applyWatermark(imageBuffer: Buffer): Promise<Buffer> {
  console.log('Applying watermark, buffer size:', imageBuffer.length)

  const image = sharp(imageBuffer)
  const { width, height } = await image.metadata()

  const logoPath = path.join(process.cwd(), 'public', 'web-app-manifest-512x512.png')
  const logoBuffer = fs.readFileSync(logoPath)

  const logoWidth = Math.floor((width ?? 800) * 0.28)

  const resizedLogo = await sharp(logoBuffer)
    .resize(logoWidth)
    .ensureAlpha()
    .linear(1, 0)
    .toBuffer()

  // Reduce opacity to 15%
  const transparentLogo = await sharp(resizedLogo)
    .composite([{
      input: Buffer.from([255, 255, 255, 90]), // 35% opacity (90/255)
      raw: { width: 1, height: 1, channels: 4 },
      tile: true,
      blend: 'dest-in'
    }])
    .toBuffer()

  const logoMeta = await sharp(transparentLogo).metadata()
  const left = Math.floor(((width ?? 800) - (logoMeta.width ?? 0)) / 2)
  const top = Math.floor(((height ?? 600) - (logoMeta.height ?? 0)) / 2)

  const result = await image
    .composite([{
      input: transparentLogo,
      left,
      top,
      blend: 'over'
    }])
    .withMetadata(false)
    .jpeg({ quality: 85 })
    .toBuffer()

  console.log('Watermark applied, output size:', result.length)
  return result
}
