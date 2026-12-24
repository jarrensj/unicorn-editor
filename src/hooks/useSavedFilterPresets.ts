import { useState } from "react";
import { clonePhotoFilterParams, type PhotoFilterParams } from "@/utils/photosFilter/presets";
import {
  MAX_SAVED_PHOTO_FILTER_PRESETS,
  createSavedPhotoFilterPresetId,
  loadSavedPhotoFilterPresets,
  persistSavedPhotoFilterPresets,
  validateSavedPresetName,
  type SavedPhotoFilterPreset,
  type SavedPresetNameError,
} from "@/utils/photosFilter/savedPresets";

type SavePresetResult =
  | { ok: true; preset: SavedPhotoFilterPreset }
  | { ok: false; error: SavedPresetNameError | "limit" | "storage" | "missing" };

export const useSavedFilterPresets = () => {
  const [savedPresets, setSavedPresets] = useState<SavedPhotoFilterPreset[]>(
    loadSavedPhotoFilterPresets,
  );

  const commit = (next: SavedPhotoFilterPreset[]): boolean => {
    if (!persistSavedPhotoFilterPresets(next)) {
      return false;
    }
    setSavedPresets(next);
    return true;
  };

  const savePreset = (
    rawName: string,
    params: PhotoFilterParams,
    sourcePresetId: string,
  ): SavePresetResult => {
    if (savedPresets.length >= MAX_SAVED_PHOTO_FILTER_PRESETS) {
      return { ok: false, error: "limit" };
    }

    const validated = validateSavedPresetName(rawName, savedPresets);
    if (!validated.ok) {
      return validated;
    }

    const now = Date.now();
    const preset: SavedPhotoFilterPreset = {
      id: createSavedPhotoFilterPresetId(),
      name: validated.name,
      description: "Saved from your adjustments",
      params: clonePhotoFilterParams(params),
      sourcePresetId,
      createdAt: now,
      updatedAt: now,
    };

    if (!commit([...savedPresets, preset])) {
      return { ok: false, error: "storage" };
    }

    return { ok: true, preset };
  };

  const updatePreset = (id: string, params: PhotoFilterParams): SavePresetResult => {
    const existing = savedPresets.find((preset) => preset.id === id);
    if (!existing) {
      return { ok: false, error: "missing" };
    }

    const updated: SavedPhotoFilterPreset = {
      ...existing,
      params: clonePhotoFilterParams(params),
      updatedAt: Date.now(),
    };
    const next = savedPresets.map((preset) => (preset.id === id ? updated : preset));

    if (!commit(next)) {
      return { ok: false, error: "storage" };
    }

    return { ok: true, preset: updated };
  };

  const deletePreset = (id: string): SavedPhotoFilterPreset[] | null => {
    const next = savedPresets.filter((preset) => preset.id !== id);
    if (!commit(next)) {
      return null;
    }
    return next;
  };

  return {
    savedPresets,
    savePreset,
    updatePreset,
    deletePreset,
  };
};
