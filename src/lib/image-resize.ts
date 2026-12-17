import { fitWithin } from "@/lib/site-look";

/** Browser only: shrinks a gallery photo to a light JPEG so a full-page background stays fast on phones. */
export async function shrinkImage(file: File, max = 1920, quality = 0.82): Promise<Blob> {
  const src = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = src;
    await img.decode();
    const { width, height } = fitWithin(img.naturalWidth, img.naturalHeight, max);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas");
    ctx.drawImage(img, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", quality));
    if (!blob) throw new Error("encode");
    return blob;
  } finally {
    URL.revokeObjectURL(src);
  }
}
