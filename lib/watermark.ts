import sharp from 'sharp'
import path from 'path'
import fs from 'fs'

export async function applyWatermark(imageBuffer: Buffer): Promise<Buffer> {
  console.log('Applying watermark, buffer size:', imageBuffer.length)

  const image = sharp(imageBuffer)
  const { width, height } = await image.metadata()

  const logoPath = path.join(process.cwd(), 'public', 'moto-oglasi.svg')
  const logoBuffer = fs.readFileSync(logoPath)

  const logoWidth = Math.floor((width ?? 800) * 0.15)

  const resizedLogo = await sharp(logoBuffer)
    .resize(logoWidth)
    .toBuffer()

  const logoMeta = await sharp(resizedLogo).metadata()
  const left = (width ?? 800) - (logoMeta.width ?? 0) - 10
  const top = (height ?? 600) - (logoMeta.height ?? 0) - 10

  const result = await image
    .composite([{
      input: resizedLogo,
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
