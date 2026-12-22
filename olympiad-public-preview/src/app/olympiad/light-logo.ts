// White-on-transparent logos vanish on a white tile, so those tiles get a dark background.
export function markLightLogo(image: HTMLImageElement) {
  try {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 32;
    const context = canvas.getContext('2d', { willReadFrequently: true })!;
    context.drawImage(image, 0, 0, 32, 32);
    const { data } = context.getImageData(0, 0, 32, 32);
    let light = 0, visible = 0, clear = 0;
    for (let i = 0; i < data.length; i += 4) { if (data[i + 3] < 128) { clear++; continue; } visible++; if (Math.min(data[i], data[i + 1], data[i + 2]) > 225) light++; }
    if (clear && visible && light / visible > .9) image.dataset.light = '';
  } catch {}
}
