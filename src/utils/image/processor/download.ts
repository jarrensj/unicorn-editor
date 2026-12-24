import { toast } from "sonner";
import { composeEditedImage, type ComposeImageParams } from "./compose";
import { canvasToBlob, saveImage } from "./share";

const DEFAULT_FILENAME = "unicorn-editor.png";

type PreparedDownload = {
  key: string;
  blob: Blob;
};

let preparedDownload: PreparedDownload | null = null;
let prepareGeneration = 0;

const downloadKey = (params: ComposeImageParams): string =>
  JSON.stringify({
    src: params.imageElement.src,
    selectedBackground: params.selectedBackground,
    backgroundImage: params.backgroundImage,
    imageScale: params.imageScale,
    imageCornerRadius: params.imageCornerRadius,
    frameCornerRadius: params.frameCornerRadius,
    targetSize: params.targetSize ?? null,
    watermarkText: params.watermarkText ?? "",
  });

const composeDownloadParams = (
  imageElement: HTMLImageElement,
  selectedBackground: string,
  backgroundImage: string | null,
  imageScale: number,
  imageCornerRadius: number,
  frameCornerRadius: number,
  targetSize?: { width: number; height: number },
  watermarkText: string = "",
): ComposeImageParams => ({
  imageElement,
  selectedBackground,
  backgroundImage,
  imageScale,
  imageCornerRadius,
  frameCornerRadius,
  targetSize,
  watermarkText,
});

const composeDownloadBlob = async (params: ComposeImageParams): Promise<Blob> => {
  const canvas = await composeEditedImage(params);
  return canvasToBlob(canvas);
};

// Pre-compose the export so a later download click can call navigator.share
// while iOS Safari still considers the tap a user gesture.
export const prepareImageDownload = async (
  imageUrl: string | null,
  imageElement: HTMLImageElement | null,
  selectedBackground: string,
  backgroundImage: string | null,
  imageScale: number = 100,
  _squareFormat: boolean = true,
  imageCornerRadius: number = 0,
  frameCornerRadius: number = 0,
  targetSize?: { width: number; height: number },
  watermarkText: string = "",
): Promise<void> => {
  if (!imageUrl || !imageElement) {
    preparedDownload = null;
    return;
  }

  const params = composeDownloadParams(
    imageElement,
    selectedBackground,
    backgroundImage,
    imageScale,
    imageCornerRadius,
    frameCornerRadius,
    targetSize,
    watermarkText,
  );
  const key = downloadKey(params);
  const generation = ++prepareGeneration;

  try {
    const blob = await composeDownloadBlob(params);
    if (generation !== prepareGeneration) {
      return;
    }
    preparedDownload = { key, blob };
  } catch (error) {
    if (generation === prepareGeneration) {
      preparedDownload = null;
    }
    console.error("Error preparing image download:", error);
  }
};

// Process an image for download
export const processImageDownload = (
  imageUrl: string | null, 
  imageElement: HTMLImageElement | null,
  selectedBackground: string,
  backgroundImage: string | null,
  imageScale: number = 100, // Default scale is 100%
  _squareFormat: boolean = true, // Parameter kept for compatibility but always used as true
  imageCornerRadius: number = 0, // Corner radius for the uploaded image
  frameCornerRadius: number = 0, // Corner radius for the entire frame
  targetSize?: { width: number; height: number },
  watermarkText: string = ""
) => {
  if (!imageUrl || !imageElement) return;

  const params = composeDownloadParams(
    imageElement,
    selectedBackground,
    backgroundImage,
    imageScale,
    imageCornerRadius,
    frameCornerRadius,
    targetSize,
    watermarkText,
  );
  const key = downloadKey(params);

  if (preparedDownload?.key === key) {
    void saveImage(preparedDownload.blob, DEFAULT_FILENAME).catch((error) => {
      console.error("Error downloading image:", error);
      toast.error("Failed to download image!");
    });
    return;
  }
  
  void composeAndDownload(params);
};

const composeAndDownload = async (params: ComposeImageParams) => {
  try {
    const blob = await composeDownloadBlob(params);
    preparedDownload = { key: downloadKey(params), blob };
    await saveImage(blob, DEFAULT_FILENAME);
  } catch (error) {
    console.error("Error downloading image:", error);
    toast.error("Failed to download image!");
  }
};
