export type PhotoFilterParams = {
  intensity: number;
  brightness: number;
  contrast: number;
  warmth: number;
  cool: number;
  saturation: number;
  scrim: number;
  scrimRgb: [number, number, number];
  vignette: number;
  vignetteRgb: [number, number, number];
  highlight: number;
  lift: number;
  knee: number;
  mid: number;
  vignetteStart: number;
  vignettePower: number;
  grain: number;
};

export type PhotoFilterPreset = {
  id: string;
  name: string;
  description: string;
  params: PhotoFilterParams;
};

const baseMoody: PhotoFilterParams = {
  intensity: 1,
  brightness: 0.6,
  contrast: 0.74,
  warmth: 0.38,
  cool: 0,
  saturation: 0.8,
  scrim: 0.24,
  scrimRgb: [30, 23, 18],
  vignette: 0.48,
  vignetteRgb: [42, 28, 18],
  highlight: 0.62,
  lift: 0.05,
  knee: 0.5,
  mid: 0.4,
  vignetteStart: 0.42,
  vignettePower: 1.15,
  grain: 0,
};

export const PHOTO_FILTER_PRESETS: PhotoFilterPreset[] = [
  {
    id: "moody",
    name: "Moody",
    description: "Pulled-down highlights, soft scrim, and a warm vignette",
    params: { ...baseMoody },
  },
  {
    id: "warm-ember",
    name: "Warm Ember",
    description: "Amber shadows and a richer brown vignette",
    params: {
      ...baseMoody,
      brightness: 0.62,
      contrast: 0.76,
      warmth: 0.66,
      saturation: 0.86,
      scrim: 0.2,
      scrimRgb: [48, 28, 16],
      vignette: 0.52,
      vignetteRgb: [62, 32, 14],
      highlight: 0.56,
      lift: 0.042,
    },
  },
  {
    id: "cool-night",
    name: "Cool Night",
    description: "Blue-gray shadows with a colder, quieter mood",
    params: {
      ...baseMoody,
      brightness: 0.56,
      contrast: 0.78,
      warmth: 0.06,
      cool: 0.52,
      saturation: 0.72,
      scrim: 0.26,
      scrimRgb: [16, 20, 28],
      vignette: 0.5,
      vignetteRgb: [14, 18, 28],
      highlight: 0.6,
      lift: 0.036,
    },
  },
  {
    id: "deep-noir",
    name: "Deep Noir",
    description: "Heavier darkness, crushed highlights, stronger vignette",
    params: {
      ...baseMoody,
      brightness: 0.48,
      contrast: 0.7,
      warmth: 0.26,
      saturation: 0.7,
      scrim: 0.32,
      scrimRgb: [18, 14, 12],
      vignette: 0.66,
      vignetteRgb: [22, 14, 10],
      highlight: 0.76,
      lift: 0.022,
      knee: 0.45,
      vignetteStart: 0.32,
    },
  },
  {
    id: "film-fade",
    name: "Film Fade",
    description: "Lifted blacks, muted color, and a soft film grain",
    params: {
      ...baseMoody,
      brightness: 0.66,
      contrast: 0.66,
      warmth: 0.32,
      saturation: 0.68,
      scrim: 0.16,
      scrimRgb: [36, 30, 26],
      vignette: 0.34,
      vignetteRgb: [40, 30, 22],
      highlight: 0.48,
      lift: 0.1,
      mid: 0.42,
      vignetteStart: 0.5,
      grain: 0.07,
    },
  },
  {
    id: "night-mood",
    name: "Night Mood",
    description: "Dimmed light, slightly warmer color, and soft dark corners",
    params: {
      ...baseMoody,
      contrast: 1,
      warmth: 0.19,
      saturation: 1.08,
      scrim: 0,
      vignette: 0.25,
      vignetteRgb: [0, 0, 0],
      highlight: 0,
      lift: 0,
      vignetteStart: 0.45,
      vignettePower: 1,
    },
  },
];

export const DEFAULT_PHOTO_FILTER_PRESET = PHOTO_FILTER_PRESETS[0];

export const getPhotoFilterPreset = (id: string): PhotoFilterPreset =>
  PHOTO_FILTER_PRESETS.find((preset) => preset.id === id) ?? DEFAULT_PHOTO_FILTER_PRESET;
