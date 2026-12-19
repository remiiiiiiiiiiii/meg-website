// Shrinks a photo in the browser before upload: longest side at most 2400 px, JPEG at 0.85,
// then smaller steps if the file is still over the limit. Re-drawing also applies the photo's rotation.
export const MAX_EDGE = 2400;
export const MAX_BYTES = 4 * 1024 * 1024;

export function fitSize(w, h, max = MAX_EDGE) {
  const scale = Math.min(1, max / Math.max(w, h));
  return { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) };
}

function toBlob(canvas, quality) {
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
}

export async function shrink(file) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('Only JPEG, PNG or WebP photos can be added.');
  let bitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error("That photo couldn't be opened. Try a different file.");
  }
  let { width, height } = fitSize(bitmap.width, bitmap.height);
  for (const quality of [0.85, 0.75, 0.65, 0.55]) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(bitmap, 0, 0, width, height);
    const blob = await toBlob(canvas, quality);
    if (blob && blob.size <= MAX_BYTES) return blob;
    width = Math.round(width * 0.85);
    height = Math.round(height * 0.85);
  }
  throw new Error('That photo is still too large after shrinking. Try a smaller one.');
}
