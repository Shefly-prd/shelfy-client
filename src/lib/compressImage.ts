/** Product pictures are shown at most about 600px wide, so this is sharp on phones and laptops too. */
export const PRODUCT_IMAGE_SIDE = 1200
/** Shop designs have full-width pictures. */
const DESIGN_IMAGE_SIDE = 1600
/** Tried in order until the picture is light enough. Below the last one, flaws start to show. */
const QUALITIES = [0.82, 0.75, 0.68]
const TARGET_BYTES = 200 * 1024
/** Same limit the API enforces (backend/src/config.ts). */
const MAX_BYTES = 5 * 1024 * 1024

const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality))

/**
 * Makes a picked image light before upload: neither side longer than `maxSide`, saved as WebP. Keeps the original
 * only if that is already small enough and lighter. Throws a message for the seller if the file can't be opened or
 * is still over 5 MB.
 */
export async function compressImage(file: File, maxSide = DESIGN_IMAGE_SIDE): Promise<File> {
  let bitmap: ImageBitmap
  try {
    // "from-image" applies the phone's rotation tag, so portrait photos stay upright.
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new Error("This image couldn't be opened. Please choose a JPEG, PNG or WebP image.")
  }

  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  }
  bitmap.close()

  let blob: Blob | null = null
  let type = 'image/webp'
  for (const quality of ctx ? QUALITIES : []) {
    blob = await toBlob(canvas, type, quality)
    if (blob && blob.type !== type) {
      // Browsers that can't write WebP (older Safari) return PNG, which is large for photos.
      if (file.type !== 'image/jpeg') break
      type = 'image/jpeg'
      blob = await toBlob(canvas, type, quality)
    }
    if (blob && blob.size <= TARGET_BYTES) break
  }

  const keepOriginal = !blob || (scale === 1 && blob.size >= file.size)
  const result =
    keepOriginal || !blob
      ? file
      : new File([blob], `${file.name.replace(/\.[^.]+$/, '')}.${blob.type.split('/')[1]}`, { type: blob.type })

  if (result.size > MAX_BYTES) {
    const mb = (result.size / (1024 * 1024)).toFixed(1)
    throw new Error(`This image is still ${mb} MB after compression. The limit is 5 MB, so please choose a smaller one.`)
  }
  return result
}
