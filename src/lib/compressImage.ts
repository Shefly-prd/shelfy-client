const MAX_WIDTH = 1600
const QUALITY = 0.82
/** Same limit the API enforces (backend/src/config.ts). */
const MAX_BYTES = 5 * 1024 * 1024

const toBlob = (canvas: HTMLCanvasElement, type: string) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, QUALITY))

/**
 * Shrinks a picked image before upload: at most 1600px wide, saved as WebP. Keeps the original when that is already
 * narrow enough and smaller. Throws a message for the seller if the file can't be opened or is still over 5 MB.
 */
export async function compressImage(file: File): Promise<File> {
  let bitmap: ImageBitmap
  try {
    // "from-image" applies the phone's rotation tag, so portrait photos stay upright.
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new Error("This image couldn't be opened. Please choose a JPEG, PNG or WebP image.")
  }

  const scale = Math.min(1, MAX_WIDTH / bitmap.width)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  }
  bitmap.close()

  let blob = ctx && (await toBlob(canvas, 'image/webp'))
  // Browsers that can't write WebP (older Safari) return PNG, which is large for photos.
  if (blob && blob.type !== 'image/webp' && file.type === 'image/jpeg') blob = await toBlob(canvas, 'image/jpeg')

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
