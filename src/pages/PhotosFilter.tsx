import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { BookmarkPlus, Download, Image as ImageIcon, Loader2, RotateCcw, Save, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import Footer from "@/components/Footer";
import SaveFilterPresetDialog from "@/components/photos-filter/SaveFilterPresetDialog";
import SavedFilterPresetsCard from "@/components/photos-filter/SavedFilterPresetsCard";
import { useSavedFilterPresets } from "@/hooks/useSavedFilterPresets";
import {
  DEFAULT_PHOTO_FILTER_PRESET,
  PHOTO_FILTER_PRESETS,
  clonePhotoFilterParams,
  getPhotoFilterPreset,
  isBuiltInPhotoFilterPresetId,
  photoFilterParamsEqual,
  type PhotoFilterParams,
  type PhotoFilterPreset,
} from "@/utils/photosFilter/presets";
import {
  savedPresetNameErrorMessage,
  suggestSavedPresetName,
  type SavedPhotoFilterPreset,
} from "@/utils/photosFilter/savedPresets";
import { drawFilteredImage, fitWithinMaxEdge } from "@/utils/photosFilter/applyFilter";
import { createSamplePhotoDataUrl } from "@/utils/photosFilter/sampleImage";
import { canvasToBlob, saveImage } from "@/utils/image/processor/share";
import {
  IMAGE_FILE_ACCEPT,
  getImagePrepareErrorMessage,
  isHeicLikeFile,
  prepareImageFile,
} from "@/utils/image/prepareImageFile";

const PREVIEW_MAX_EDGE = 1400;
const EXPORT_MAX_EDGE = 4096;

type LoadedPhoto = {
  url: string;
  image: HTMLImageElement;
};

const loadImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Failed to load image"));
    image.src = url;
  });

const toSelectablePreset = (
  id: string,
  savedPresets: SavedPhotoFilterPreset[],
): PhotoFilterPreset => {
  const saved = savedPresets.find((preset) => preset.id === id);
  if (saved) {
    return saved;
  }
  return getPhotoFilterPreset(id);
};

const PhotosFilter = () => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const exportCacheRef = useRef<{ key: string; blob: Blob } | null>(null);
  const exportPrepareIdRef = useRef(0);
  const { savedPresets, savePreset, updatePreset, deletePreset } = useSavedFilterPresets();
  const [photo, setPhoto] = useState<LoadedPhoto | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [presetId, setPresetId] = useState(DEFAULT_PHOTO_FILTER_PRESET.id);
  const [params, setParams] = useState<PhotoFilterParams>(
    clonePhotoFilterParams(DEFAULT_PHOTO_FILTER_PRESET.params),
  );
  const [showOriginal, setShowOriginal] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingLabel, setProcessingLabel] = useState("Loading photo...");
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [saveName, setSaveName] = useState("");
  const [saveNameError, setSaveNameError] = useState<string | null>(null);
  const [presetPendingDelete, setPresetPendingDelete] = useState<SavedPhotoFilterPreset | null>(null);
  const presetPendingDeleteRef = useRef<SavedPhotoFilterPreset | null>(null);

  const selectedPreset = useMemo(
    () => toSelectablePreset(presetId, savedPresets),
    [presetId, savedPresets],
  );
  const selectedSavedPreset = savedPresets.find((preset) => preset.id === presetId) ?? null;
  const hasUnsavedAdjustments = !photoFilterParamsEqual(params, selectedPreset.params);
  const exportKey = photo ? `${photo.url}|${presetId}|${JSON.stringify(params)}` : "";

  const renderExportBlob = useCallback(async (): Promise<Blob> => {
    if (!photo) {
      throw new Error("No photo loaded");
    }

    const size = fitWithinMaxEdge(photo.image.naturalWidth, photo.image.naturalHeight, EXPORT_MAX_EDGE);
    const canvas = drawFilteredImage(photo.image, size.width, size.height, params);
    return canvasToBlob(canvas);
  }, [photo, params]);

  const applyPreset = (id: string) => {
    const preset = toSelectablePreset(id, savedPresets);
    setPresetId(preset.id);
    setParams(clonePhotoFilterParams(preset.params));
    setShowOriginal(false);
  };

  const updateParam = <K extends keyof PhotoFilterParams>(key: K, value: PhotoFilterParams[K]) => {
    setParams((current) => ({ ...current, [key]: value }));
  };

  const resetAdjustments = () => {
    setParams(clonePhotoFilterParams(selectedPreset.params));
  };

  const openSaveDialog = () => {
    setSaveName(
      suggestSavedPresetName(selectedPreset.name, savedPresets, selectedSavedPreset !== null),
    );
    setSaveNameError(null);
    setSaveDialogOpen(true);
  };

  const handleSavePreset = () => {
    const sourcePresetId = selectedSavedPreset?.sourcePresetId
      ?? (isBuiltInPhotoFilterPresetId(presetId) ? presetId : DEFAULT_PHOTO_FILTER_PRESET.id);
    const result = savePreset(saveName, params, sourcePresetId);
    if (!result.ok) {
      if (result.error === "limit") {
        setSaveNameError("You already have the maximum number of saved presets.");
        return;
      }
      if (result.error === "storage") {
        toast.error("Could not save that preset on this device.");
        return;
      }
      if (result.error === "missing") {
        toast.error("Could not save that preset.");
        return;
      }
      setSaveNameError(savedPresetNameErrorMessage(result.error));
      return;
    }

    setPresetId(result.preset.id);
    setSaveDialogOpen(false);
    toast.success(`Saved “${result.preset.name}”`);
  };

  const handleUpdateSavedPreset = () => {
    if (!selectedSavedPreset) {
      return;
    }
    const result = updatePreset(selectedSavedPreset.id, params);
    if (!result.ok) {
      toast.error("Could not update that saved preset.");
      return;
    }
    toast.success(`Updated “${result.preset.name}”`);
  };

  const requestDeleteSavedPreset = (preset: SavedPhotoFilterPreset) => {
    presetPendingDeleteRef.current = preset;
    setPresetPendingDelete(preset);
  };

  const handleDeleteSavedPreset = () => {
    const pending = presetPendingDeleteRef.current;
    if (!pending) {
      return;
    }

    const deletedId = pending.id;
    const fallbackId = isBuiltInPhotoFilterPresetId(pending.sourcePresetId)
      ? pending.sourcePresetId
      : DEFAULT_PHOTO_FILTER_PRESET.id;
    const next = deletePreset(deletedId);
    if (!next) {
      toast.error("Could not delete that saved preset.");
      return;
    }

    if (presetId === deletedId) {
      const fallback = getPhotoFilterPreset(fallbackId);
      setPresetId(fallback.id);
      setParams(clonePhotoFilterParams(fallback.params));
    }

    toast.success(`Deleted “${pending.name}”`);
    presetPendingDeleteRef.current = null;
    setPresetPendingDelete(null);
  };

  const setLoadedPhoto = async (url: string) => {
    const image = await loadImage(url);
    setPhoto({ url, image });
    setShowOriginal(false);
  };

  const resetFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const processFile = async (file: File) => {
    setIsProcessing(true);
    setProcessingLabel(isHeicLikeFile(file) ? "Converting HEIC photo..." : "Loading photo...");
    try {
      const prepared = await prepareImageFile(file);
      if (prepared.convertedFromHeic) {
        setProcessingLabel("Converting HEIC photo...");
      }
      await setLoadedPhoto(prepared.dataUrl);
    } catch (error) {
      console.error("Error loading photo:", error);
      toast.error(getImagePrepareErrorMessage(error, "Could not load that photo."));
    } finally {
      setIsProcessing(false);
      resetFileInput();
    }
  };

  const handleSample = async () => {
    try {
      await setLoadedPhoto(createSamplePhotoDataUrl());
    } catch (error) {
      console.error("Error creating sample photo:", error);
      toast.error("Could not create a sample photo.");
    }
  };

  const renderPreview = useCallback(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !photo) return;

    const size = fitWithinMaxEdge(photo.image.naturalWidth, photo.image.naturalHeight, PREVIEW_MAX_EDGE);
    canvas.width = size.width;
    canvas.height = size.height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    if (showOriginal) {
      ctx.drawImage(photo.image, 0, 0, size.width, size.height);
      return;
    }

    const filtered = drawFilteredImage(photo.image, size.width, size.height, params);
    ctx.drawImage(filtered, 0, 0);
  }, [photo, params, showOriginal]);

  useEffect(() => {
    renderPreview();
  }, [renderPreview]);

  useEffect(() => {
    if (!photo || !exportKey) {
      exportCacheRef.current = null;
      return;
    }

    const prepareId = ++exportPrepareIdRef.current;
    const timer = window.setTimeout(() => {
      void renderExportBlob()
        .then((blob) => {
          if (exportPrepareIdRef.current === prepareId) {
            exportCacheRef.current = { key: exportKey, blob };
          }
        })
        .catch((error) => {
          if (exportPrepareIdRef.current === prepareId) {
            exportCacheRef.current = null;
          }
          console.error("Error preparing filtered photo export:", error);
        });
    }, 200);

    return () => {
      window.clearTimeout(timer);
    };
  }, [photo, exportKey, renderExportBlob]);

  const handleDownload = () => {
    if (!photo) return;

    const filename = `unicorn-photos-filter-${presetId}.png`;
    const cached = exportCacheRef.current;
    if (cached?.key === exportKey) {
      void saveImage(cached.blob, filename, {
        successMessage: "Filtered photo downloaded",
      }).catch((error) => {
        console.error("Error exporting filtered photo:", error);
        toast.error("Failed to export the filtered photo.");
      });
      return;
    }

    setIsExporting(true);
    void renderExportBlob()
      .then(async (blob) => {
        exportCacheRef.current = { key: exportKey, blob };
        await saveImage(blob, filename, {
          successMessage: "Filtered photo downloaded",
        });
      })
      .catch((error) => {
        console.error("Error exporting filtered photo:", error);
        toast.error("Failed to export the filtered photo.");
      })
      .finally(() => {
        setIsExporting(false);
      });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-secondary/20">
      <div className="max-w-6xl mx-auto p-6">
        <div className="flex items-center justify-between gap-4 mb-8">
          <Link to="/" className="text-sm text-muted-foreground hover:text-unicorn-purple transition-colors">
            ← Unicorn Editor
          </Link>
        </div>

        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold unicorn-text-gradient mb-2">Photos Filter</h1>
          <p className="text-muted-foreground">
            Upload a photo and apply a dark, moody preset. Tweak the look, then download the baked-in result.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-8">
          <Card>
            <CardHeader>
              <CardTitle>Preview</CardTitle>
              <CardDescription>
                {photo ? "Compare the original with the filtered photo." : "Drop a photo here to get started."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!photo ? (
                <div
                  className={`border-2 border-dashed rounded-lg p-10 min-h-[420px] flex flex-col items-center justify-center cursor-pointer transition-colors ${
                    isDragging ? "border-unicorn-purple bg-unicorn-purple/10" : "border-gray-300 hover:border-unicorn-purple/50"
                  } ${isProcessing ? "pointer-events-none opacity-80" : ""}`}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={(event) => {
                    event.preventDefault();
                    setIsDragging(false);
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    setIsDragging(false);
                    if (!isProcessing && event.dataTransfer.files[0]) {
                      void processFile(event.dataTransfer.files[0]);
                    }
                  }}
                  onClick={() => {
                    if (!isProcessing) {
                      fileInputRef.current?.click();
                    }
                  }}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={IMAGE_FILE_ACCEPT}
                    className="hidden"
                    onChange={(event) => {
                      if (event.target.files?.[0]) {
                        void processFile(event.target.files[0]);
                      }
                    }}
                  />
                  {isProcessing ? (
                    <Loader2 className="h-16 w-16 text-unicorn-purple mb-3 animate-spin" />
                  ) : isDragging ? (
                    <Upload className="h-16 w-16 text-unicorn-purple mb-3 animate-bounce" />
                  ) : (
                    <ImageIcon className="h-16 w-16 text-gray-400 mb-3" />
                  )}
                  <h3 className="text-xl font-medium mb-2">
                    {isProcessing
                      ? processingLabel
                      : isDragging
                        ? "Drop it like it's hot!"
                        : "Upload a photo"}
                  </h3>
                  <p className="text-gray-500 mb-4 text-center">
                    {isProcessing
                      ? "Hang tight while the photo is prepared for preview and export."
                      : "Drag and drop, or click to browse. JPG, PNG, GIF, WebP, HEIC, and HEIF are supported."}
                  </p>
                  <div className="flex flex-wrap gap-2 justify-center">
                    <Button
                      className="unicorn-button sparkle-cursor px-6"
                      disabled={isProcessing}
                      onClick={(event) => {
                        event.stopPropagation();
                        fileInputRef.current?.click();
                      }}
                    >
                      Select Photo
                    </Button>
                    <Button
                      variant="outline"
                      disabled={isProcessing}
                      onClick={(event) => {
                        event.stopPropagation();
                        void handleSample();
                      }}
                    >
                      Try a sample
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div
                    className={`relative rounded-lg overflow-hidden bg-black/90 flex items-center justify-center min-h-[420px] ${
                      isDragging ? "ring-2 ring-unicorn-purple" : ""
                    }`}
                    onDragOver={(event) => {
                      event.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={(event) => {
                      event.preventDefault();
                      setIsDragging(false);
                    }}
                    onDrop={(event) => {
                      event.preventDefault();
                      setIsDragging(false);
                      if (!isProcessing && event.dataTransfer.files[0]) {
                        void processFile(event.dataTransfer.files[0]);
                      }
                    }}
                  >
                    <canvas ref={previewCanvasRef} className="max-w-full max-h-[70vh] h-auto" />
                    {isProcessing && (
                      <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center text-white">
                        <Loader2 className="h-10 w-10 mb-3 animate-spin" />
                        <p className="text-sm">{processingLabel}</p>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Switch
                        id="before-after"
                        checked={showOriginal}
                        onCheckedChange={setShowOriginal}
                      />
                      <Label htmlFor="before-after">Show original</Label>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        disabled={isProcessing}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        Replace photo
                      </Button>
                      <Button variant="outline" disabled={isProcessing} onClick={() => void handleSample()}>
                        Try a sample
                      </Button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept={IMAGE_FILE_ACCEPT}
                        className="hidden"
                        onChange={(event) => {
                          if (event.target.files?.[0]) {
                            void processFile(event.target.files[0]);
                          }
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Dark presets</CardTitle>
                <CardDescription>Moody is the default. Pick another dark look anytime.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {PHOTO_FILTER_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset.id)}
                    className={`w-full text-left rounded-md border px-3 py-2 transition-colors ${
                      presetId === preset.id
                        ? "border-unicorn-purple bg-unicorn-purple/10"
                        : "border-input hover:bg-accent"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-medium">{preset.name}</div>
                      <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
                        Built-in
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground">{preset.description}</div>
                  </button>
                ))}
              </CardContent>
            </Card>

            <SavedFilterPresetsCard
              presets={savedPresets}
              selectedId={presetId}
              onApply={applyPreset}
              onDelete={requestDeleteSavedPreset}
            />

            <Card>
              <CardHeader>
                <CardTitle>Adjust</CardTitle>
                <CardDescription>
                  Fine-tune the selected preset, then save the look if you want to reuse it.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <Label>Intensity: {Math.round(params.intensity * 100)}%</Label>
                  <Slider
                    min={0}
                    max={100}
                    step={1}
                    value={[Math.round(params.intensity * 100)]}
                    onValueChange={([value]) => updateParam("intensity", value / 100)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Brightness: {Math.round(params.brightness * 100)}%</Label>
                  <Slider
                    min={30}
                    max={100}
                    step={1}
                    value={[Math.round(params.brightness * 100)]}
                    onValueChange={([value]) => updateParam("brightness", value / 100)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Contrast: {Math.round(params.contrast * 100)}%</Label>
                  <Slider
                    min={40}
                    max={120}
                    step={1}
                    value={[Math.round(params.contrast * 100)]}
                    onValueChange={([value]) => updateParam("contrast", value / 100)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Warm vignette: {Math.round(params.vignette * 100)}%</Label>
                  <Slider
                    min={0}
                    max={100}
                    step={1}
                    value={[Math.round(params.vignette * 100)]}
                    onValueChange={([value]) => updateParam("vignette", value / 100)}
                  />
                </div>
                <Button variant="outline" className="w-full" onClick={openSaveDialog}>
                  <BookmarkPlus className="h-4 w-4" />
                  Save preset
                </Button>
                {selectedSavedPreset ? (
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={handleUpdateSavedPreset}
                    disabled={!hasUnsavedAdjustments}
                  >
                    <Save className="h-4 w-4" />
                    Update saved preset
                  </Button>
                ) : null}
                <Button variant="outline" className="w-full" onClick={resetAdjustments}>
                  <RotateCcw className="h-4 w-4" />
                  Reset adjustments
                </Button>
                <Button
                  className="unicorn-button sparkle-cursor w-full"
                  onClick={() => void handleDownload()}
                  disabled={!photo || isExporting || isProcessing}
                >
                  <Download className="h-4 w-4" />
                  {isExporting ? "Exporting..." : "Download filtered photo"}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
      <SaveFilterPresetDialog
        open={saveDialogOpen}
        name={saveName}
        error={saveNameError}
        onNameChange={(name) => {
          setSaveName(name);
          setSaveNameError(null);
        }}
        onOpenChange={setSaveDialogOpen}
        onSubmit={handleSavePreset}
      />
      <AlertDialog
        open={presetPendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) {
            setPresetPendingDelete(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete saved preset?</AlertDialogTitle>
            <AlertDialogDescription>
              {presetPendingDelete
                ? `“${presetPendingDelete.name}” will be removed from this device.`
                : "This saved preset will be removed from this device."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteSavedPreset}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Footer />
    </div>
  );
};

export default PhotosFilter;
