// A picture cut to 16:9 and made small in the browser, so a partner does not have to. A logo stays whole, on white.
export async function shrink(file: File, isLogo = false): Promise<File> {
  const picture = await createImageBitmap(file);
  const canvas = new OffscreenCanvas(640, 360);
  const g = canvas.getContext('2d')!;
  const scale = isLogo ? Math.min(560 / picture.width, 280 / picture.height) : Math.max(640 / picture.width, 360 / picture.height);
  g.fillStyle = '#fff';
  g.fillRect(0, 0, 640, 360);
  g.drawImage(picture, (640 - picture.width * scale) / 2, (360 - picture.height * scale) / 2, picture.width * scale, picture.height * scale);
  let small: Blob | undefined;
  for (const quality of [0.86, 0.7, 0.5]) {
    small = await canvas.convertToBlob({ type: 'image/jpeg', quality });
    if (small.size <= 100_000) break;
  }
  return new File([small!], 'card.jpg', { type: 'image/jpeg' });
}
