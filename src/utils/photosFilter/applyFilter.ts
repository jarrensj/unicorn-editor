import type { PhotoFilterParams } from "./presets";

const clamp01 = (value: number): number => {
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
};

const clampByte = (value: number): number => {
  if (value < 0) return 0;
  if (value > 255) return 255;
  return Math.round(value);
};

const compressHighlight = (channel: number, knee: number, highlight: number): number => {
  if (channel <= knee) return channel;
  const extra = channel - knee;
  return knee + (extra * (1 - highlight)) / (1 + extra * highlight * 2.2);
};

const smoothstep = (edge0: number, edge1: number, value: number): number => {
  const t = clamp01((value - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
};

const hashNoise = (x: number, y: number): number => {
  const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return n - Math.floor(n);
};

export const applyPhotoFilter = (
  imageData: ImageData,
  params: PhotoFilterParams,
): ImageData => {
  const { data, width, height } = imageData;
  const output = new ImageData(width, height);
  const dest = output.data;
  const intensity = params.intensity;
  const widthDenom = Math.max(1, width - 1);
  const heightDenom = Math.max(1, height - 1);

  for (let y = 0; y < height; y += 1) {
    const ny = (y / heightDenom) * 2 - 1;

    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * 4;
      const originalR = data[index] / 255;
      const originalG = data[index + 1] / 255;
      const originalB = data[index + 2] / 255;
      const originalA = data[index + 3];

      let r = originalR * params.brightness;
      let g = originalG * params.brightness;
      let b = originalB * params.brightness;

      r = compressHighlight(r, params.knee, params.highlight);
      g = compressHighlight(g, params.knee, params.highlight);
      b = compressHighlight(b, params.knee, params.highlight);

      r = params.mid + (r - params.mid) * params.contrast;
      g = params.mid + (g - params.mid) * params.contrast;
      b = params.mid + (b - params.mid) * params.contrast;

      r += params.lift * (1 - r);
      g += params.lift * (1 - g);
      b += params.lift * (1 - b);

      const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      r = luminance + (r - luminance) * params.saturation;
      g = luminance + (g - luminance) * params.saturation;
      b = luminance + (b - luminance) * params.saturation;

      r *= 1 + params.warmth * 0.16;
      g *= 1 + params.warmth * 0.03;
      b *= 1 - params.warmth * 0.24;

      r *= 1 - params.cool * 0.12;
      b *= 1 + params.cool * 0.18;

      r = r * (1 - params.scrim) + (params.scrimRgb[0] / 255) * params.scrim;
      g = g * (1 - params.scrim) + (params.scrimRgb[1] / 255) * params.scrim;
      b = b * (1 - params.scrim) + (params.scrimRgb[2] / 255) * params.scrim;

      const nx = (x / widthDenom) * 2 - 1;
      const radialDistance = Math.hypot(nx, ny) / Math.SQRT2;
      const vignetteAmount =
        smoothstep(params.vignetteStart, 1, radialDistance) ** params.vignettePower * params.vignette;
      r = r * (1 - vignetteAmount) + (params.vignetteRgb[0] / 255) * vignetteAmount;
      g = g * (1 - vignetteAmount) + (params.vignetteRgb[1] / 255) * vignetteAmount;
      b = b * (1 - vignetteAmount) + (params.vignetteRgb[2] / 255) * vignetteAmount;

      if (params.grain > 0) {
        const noise = (hashNoise(x, y) - 0.5) * params.grain;
        r += noise;
        g += noise;
        b += noise;
      }

      r = originalR + (clamp01(r) - originalR) * intensity;
      g = originalG + (clamp01(g) - originalG) * intensity;
      b = originalB + (clamp01(b) - originalB) * intensity;

      dest[index] = clampByte(r * 255);
      dest[index + 1] = clampByte(g * 255);
      dest[index + 2] = clampByte(b * 255);
      dest[index + 3] = originalA;
    }
  }

  return output;
};

export const drawFilteredImage = (
  source: CanvasImageSource,
  width: number,
  height: number,
  params: PhotoFilterParams,
): HTMLCanvasElement => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    throw new Error("Failed to get canvas context");
  }

  ctx.drawImage(source, 0, 0, width, height);
  const filtered = applyPhotoFilter(ctx.getImageData(0, 0, width, height), params);
  ctx.putImageData(filtered, 0, 0);
  return canvas;
};

export const fitWithinMaxEdge = (
  width: number,
  height: number,
  maxEdge: number,
): { width: number; height: number } => {
  const longest = Math.max(width, height);
  if (longest <= maxEdge) {
    return { width, height };
  }
  const scale = maxEdge / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
};
