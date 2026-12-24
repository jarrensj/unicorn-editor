import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Download, Image as ImageIcon, RotateCcw, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import Footer from "@/components/Footer";
import {
  DEFAULT_PHOTO_FILTER_PRESET,
  PHOTO_FILTER_PRESETS,
  getPhotoFilterPreset,
  type PhotoFilterParams,
} from "@/utils/photosFilter/presets";
import { drawFilteredImage, fitWithinMaxEdge } from "@/utils/photosFilter/applyFilter";
import { createSamplePhotoDataUrl } from "@/utils/photosFilter/sampleImage";
import { canvasToBlob } from "@/utils/image/processor/share";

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

const PhotosFilter = () => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const [photo, setPhoto] = useState<LoadedPhoto | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [presetId, setPresetId] = useState(DEFAULT_PHOTO_FILTER_PRESET.id);
  const [params, setParams] = useState<PhotoFilterParams>({ ...DEFAULT_PHOTO_FILTER_PRESET.params });
  const [showOriginal, setShowOriginal] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const selectedPreset = useMemo(() => getPhotoFilterPreset(presetId), [presetId]);

  const applyPreset = (id: string) => {
    const preset = getPhotoFilterPreset(id);
    setPresetId(preset.id);
    setParams({ ...preset.params });
    setShowOriginal(false);
  };

  const updateParam = <K extends keyof PhotoFilterParams>(key: K, value: PhotoFilterParams[K]) => {
    setParams((current) => ({ ...current, [key]: value }));
  };

  const resetAdjustments = () => {
    setParams({ ...selectedPreset.params });
  };

  const setLoadedPhoto = async (url: string) => {
    const image = await loadImage(url);
    setPhoto({ url, image });
    setShowOriginal(false);
  };

  const processFile = (file: File) => {
    if (!file.type.match("image.*")) {
      toast.error("Please select an image file!");
      return;
    }

    const reader = new FileReader();
    reader.onload = async (event) => {
      if (typeof event.target?.result !== "string") return;
      try {
        await setLoadedPhoto(event.target.result);
      } catch (error) {
        console.error("Error loading photo:", error);
        toast.error("Could not load that photo.");
      }
    };
    reader.readAsDataURL(file);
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

  const handleDownload = async () => {
    if (!photo) return;
    setIsExporting(true);
    try {
      const size = fitWithinMaxEdge(photo.image.naturalWidth, photo.image.naturalHeight, EXPORT_MAX_EDGE);
      const canvas = drawFilteredImage(photo.image, size.width, size.height, params);
      const blob = await canvasToBlob(canvas);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `unicorn-photos-filter-${presetId}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success("Filtered photo downloaded");
    } catch (error) {
      console.error("Error exporting filtered photo:", error);
      toast.error("Failed to export the filtered photo.");
    } finally {
      setIsExporting(false);
    }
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
                    if (event.dataTransfer.files[0]) {
                      processFile(event.dataTransfer.files[0]);
                    }
                  }}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(event) => {
                      if (event.target.files?.[0]) {
                        processFile(event.target.files[0]);
                      }
                    }}
                  />
                  {isDragging ? (
                    <Upload className="h-16 w-16 text-unicorn-purple mb-3 animate-bounce" />
                  ) : (
                    <ImageIcon className="h-16 w-16 text-gray-400 mb-3" />
                  )}
                  <h3 className="text-xl font-medium mb-2">
                    {isDragging ? "Drop it like it's hot!" : "Upload a photo"}
                  </h3>
                  <p className="text-gray-500 mb-4 text-center">
                    Drag and drop, or click to browse. JPG, PNG, GIF, and WebP are supported.
                  </p>
                  <div className="flex flex-wrap gap-2 justify-center">
                    <Button
                      className="unicorn-button sparkle-cursor px-6"
                      onClick={(event) => {
                        event.stopPropagation();
                        fileInputRef.current?.click();
                      }}
                    >
                      Select Photo
                    </Button>
                    <Button
                      variant="outline"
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
                    className={`rounded-lg overflow-hidden bg-black/90 flex items-center justify-center min-h-[420px] ${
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
                      if (event.dataTransfer.files[0]) {
                        processFile(event.dataTransfer.files[0]);
                      }
                    }}
                  >
                    <canvas ref={previewCanvasRef} className="max-w-full max-h-[70vh] h-auto" />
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
                      <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
                        Replace photo
                      </Button>
                      <Button variant="outline" onClick={() => void handleSample()}>
                        Try a sample
                      </Button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(event) => {
                          if (event.target.files?.[0]) {
                            processFile(event.target.files[0]);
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
                    <div className="font-medium">{preset.name}</div>
                    <div className="text-xs text-muted-foreground">{preset.description}</div>
                  </button>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Adjust</CardTitle>
                <CardDescription>Fine-tune the selected preset.</CardDescription>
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
                <Button variant="outline" className="w-full" onClick={resetAdjustments}>
                  <RotateCcw className="h-4 w-4" />
                  Reset adjustments
                </Button>
                <Button
                  className="unicorn-button sparkle-cursor w-full"
                  onClick={() => void handleDownload()}
                  disabled={!photo || isExporting}
                >
                  <Download className="h-4 w-4" />
                  {isExporting ? "Exporting..." : "Download filtered photo"}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default PhotosFilter;
