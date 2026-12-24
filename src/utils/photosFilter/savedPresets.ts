import {
  DEFAULT_PHOTO_FILTER_PRESET,
  PHOTO_FILTER_PRESETS,
  clonePhotoFilterParams,
  isBuiltInPhotoFilterPresetId,
  type PhotoFilterParams,
} from "./presets";

export const SAVED_PHOTO_FILTER_PRESETS_KEY = "unicornSavedPhotoFilterPresets";
export const MAX_SAVED_PHOTO_FILTER_PRESETS = 40;
export const MAX_SAVED_PHOTO_FILTER_PRESET_NAME_LENGTH = 40;

export type SavedPhotoFilterPreset = {
  id: string;
  name: string;
  description: string;
  params: PhotoFilterParams;
  sourcePresetId: string;
  createdAt: number;
  updatedAt: number;
};

export type SavedPresetNameError =
  | "empty"
  | "too-long"
  | "duplicate-saved"
  | "matches-builtin";

const NUMBER_PARAM_KEYS: Array<
  Exclude<keyof PhotoFilterParams, "scrimRgb" | "vignetteRgb">
> = [
  "intensity",
  "brightness",
  "contrast",
  "warmth",
  "cool",
  "saturation",
  "scrim",
  "vignette",
  "highlight",
  "lift",
  "knee",
  "mid",
  "vignetteStart",
  "vignettePower",
  "grain",
];

export const normalizeSavedPresetName = (name: string): string =>
  name.trim().replace(/\s+/g, " ");

const namesMatch = (a: string, b: string): boolean =>
  normalizeSavedPresetName(a).toLowerCase() === normalizeSavedPresetName(b).toLowerCase();

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const parseRgb = (value: unknown, fallback: [number, number, number]): [number, number, number] => {
  if (!Array.isArray(value) || value.length !== 3 || !value.every(isFiniteNumber)) {
    return [...fallback];
  }
  return [value[0], value[1], value[2]];
};

export const parsePhotoFilterParams = (value: unknown): PhotoFilterParams | null => {
  if (!value || typeof value !== "object") {
    return null;
  }

  const record = value as Record<string, unknown>;
  const fallback = DEFAULT_PHOTO_FILTER_PRESET.params;
  const params = clonePhotoFilterParams(fallback);

  for (const key of NUMBER_PARAM_KEYS) {
    const next = record[key];
    params[key] = isFiniteNumber(next) ? next : fallback[key];
  }

  params.scrimRgb = parseRgb(record.scrimRgb, fallback.scrimRgb);
  params.vignetteRgb = parseRgb(record.vignetteRgb, fallback.vignetteRgb);
  return params;
};

const parseSavedPreset = (value: unknown): SavedPhotoFilterPreset | null => {
  if (!value || typeof value !== "object") {
    return null;
  }

  const record = value as Record<string, unknown>;
  if (typeof record.id !== "string" || !record.id.startsWith("saved-")) {
    return null;
  }
  if (isBuiltInPhotoFilterPresetId(record.id)) {
    return null;
  }

  const name = typeof record.name === "string" ? normalizeSavedPresetName(record.name) : "";
  if (!name || name.length > MAX_SAVED_PHOTO_FILTER_PRESET_NAME_LENGTH) {
    return null;
  }

  const params = parsePhotoFilterParams(record.params);
  if (!params) {
    return null;
  }

  const sourcePresetId =
    typeof record.sourcePresetId === "string" && isBuiltInPhotoFilterPresetId(record.sourcePresetId)
      ? record.sourcePresetId
      : DEFAULT_PHOTO_FILTER_PRESET.id;

  const createdAt = isFiniteNumber(record.createdAt) ? record.createdAt : Date.now();
  const updatedAt = isFiniteNumber(record.updatedAt) ? record.updatedAt : createdAt;
  const description =
    typeof record.description === "string" && record.description.trim()
      ? record.description.trim()
      : "Saved from your adjustments";

  return {
    id: record.id,
    name,
    description,
    params,
    sourcePresetId,
    createdAt,
    updatedAt,
  };
};

export const loadSavedPhotoFilterPresets = (): SavedPhotoFilterPreset[] => {
  try {
    const raw = localStorage.getItem(SAVED_PHOTO_FILTER_PRESETS_KEY);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    const seenIds = new Set<string>();
    const seenNames = new Set<string>();
    const presets: SavedPhotoFilterPreset[] = [];

    for (const item of parsed) {
      const preset = parseSavedPreset(item);
      if (!preset) {
        continue;
      }
      const nameKey = preset.name.toLowerCase();
      if (seenIds.has(preset.id) || seenNames.has(nameKey)) {
        continue;
      }
      seenIds.add(preset.id);
      seenNames.add(nameKey);
      presets.push(preset);
      if (presets.length >= MAX_SAVED_PHOTO_FILTER_PRESETS) {
        break;
      }
    }

    return presets;
  } catch (error) {
    console.error("Error parsing saved photo filter presets:", error);
    return [];
  }
};

export const persistSavedPhotoFilterPresets = (
  presets: SavedPhotoFilterPreset[],
): boolean => {
  try {
    localStorage.setItem(SAVED_PHOTO_FILTER_PRESETS_KEY, JSON.stringify(presets));
    return true;
  } catch (error) {
    console.error("Error saving photo filter presets:", error);
    return false;
  }
};

export const validateSavedPresetName = (
  rawName: string,
  savedPresets: SavedPhotoFilterPreset[],
  ignoreId?: string,
): { ok: true; name: string } | { ok: false; error: SavedPresetNameError } => {
  const name = normalizeSavedPresetName(rawName);
  if (!name) {
    return { ok: false, error: "empty" };
  }
  if (name.length > MAX_SAVED_PHOTO_FILTER_PRESET_NAME_LENGTH) {
    return { ok: false, error: "too-long" };
  }
  if (PHOTO_FILTER_PRESETS.some((preset) => namesMatch(preset.name, name))) {
    return { ok: false, error: "matches-builtin" };
  }
  if (savedPresets.some((preset) => preset.id !== ignoreId && namesMatch(preset.name, name))) {
    return { ok: false, error: "duplicate-saved" };
  }
  return { ok: true, name };
};

export const savedPresetNameErrorMessage = (error: SavedPresetNameError): string => {
  switch (error) {
    case "empty":
      return "Enter a name for this preset.";
    case "too-long":
      return `Use ${MAX_SAVED_PHOTO_FILTER_PRESET_NAME_LENGTH} characters or fewer.`;
    case "duplicate-saved":
      return "A saved preset with that name already exists.";
    case "matches-builtin":
      return "Choose a name that is different from the built-in presets.";
  }
};

export const suggestSavedPresetName = (
  baseName: string,
  savedPresets: SavedPhotoFilterPreset[],
  fromSavedPreset = false,
): string => {
  const normalizedBase = normalizeSavedPresetName(baseName);
  const suffix = fromSavedPreset ? " copy" : " custom";
  const root = normalizeSavedPresetName(`${normalizedBase}${suffix}`) || "Custom preset";
  const taken = (candidate: string) =>
    PHOTO_FILTER_PRESETS.some((preset) => namesMatch(preset.name, candidate)) ||
    savedPresets.some((preset) => namesMatch(preset.name, candidate));

  if (!taken(root) && root.length <= MAX_SAVED_PHOTO_FILTER_PRESET_NAME_LENGTH) {
    return root;
  }

  for (let index = 2; index < 100; index += 1) {
    const suffix = ` ${index}`;
    const candidate = `${root.slice(0, MAX_SAVED_PHOTO_FILTER_PRESET_NAME_LENGTH - suffix.length)}${suffix}`;
    if (!taken(candidate)) {
      return candidate;
    }
  }

  return `Custom ${Date.now()}`.slice(0, MAX_SAVED_PHOTO_FILTER_PRESET_NAME_LENGTH);
};

export const createSavedPhotoFilterPresetId = (): string =>
  `saved-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
