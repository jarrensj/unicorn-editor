import { toast } from "sonner";
import { isMobileDevice } from "./device";

const PNG_MIME_TYPE = "image/png";
const DEFAULT_FILENAME = "unicorn-editor.png";
const DEFAULT_SHARE_TITLE = "Unicorn Editor";

export type SaveImageOutcome = "shared" | "downloaded" | "cancelled";

export type SaveImageOptions = {
  title?: string;
  text?: string;
  successMessage?: string;
};

export type ShareImageResult = "shared" | "cancelled" | "unavailable" | "failed";

// Convert a canvas to a blob
export const canvasToBlob = (canvas: HTMLCanvasElement): Promise<Blob> => {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Failed to create blob"))),
      PNG_MIME_TYPE
    );
  });
};

const isAbortError = (error: unknown): boolean => {
  if (!error || typeof error !== "object") {
    return false;
  }

  const name = "name" in error ? String(error.name) : "";
  return name === "AbortError";
};

export const toImageFile = (blob: Blob, filename: string = DEFAULT_FILENAME): File => {
  if (blob instanceof File && blob.name === filename) {
    return blob;
  }

  return new File([blob], filename, { type: blob.type || PNG_MIME_TYPE });
};

export const canShareImageFile = (file: File): boolean => {
  if (typeof navigator === "undefined") {
    return false;
  }

  if (typeof navigator.share !== "function" || typeof navigator.canShare !== "function") {
    return false;
  }

  try {
    return navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
};

export const shouldUseNativeImageShare = (file: File): boolean => {
  return isMobileDevice() && canShareImageFile(file);
};

// Share using Web Share API. Must be called from a user gesture on iOS Safari.
export const shareImageFile = async (
  file: File,
  options?: SaveImageOptions,
): Promise<ShareImageResult> => {
  if (!canShareImageFile(file)) {
    return "unavailable";
  }

  try {
    // Invoke share before any other await so iOS keeps the tap's user activation.
    await navigator.share({
      files: [file],
      title: options?.title ?? DEFAULT_SHARE_TITLE,
      ...(options?.text ? { text: options.text } : {}),
    });
    return "shared";
  } catch (shareError) {
    if (isAbortError(shareError)) {
      return "cancelled";
    }

    console.error("Share API failed", shareError);
    return "failed";
  }
};

// Share using Web Share API
export const shareImage = async (
  blob: Blob,
  filename: string = DEFAULT_FILENAME,
  options?: SaveImageOptions,
): Promise<boolean> => {
  const result = await shareImageFile(toImageFile(blob, filename), options);
  if (result === "shared") {
    toast.success("Image shared successfully!");
    return true;
  }

  return false;
};

// Open image in new tab (iOS Safari specific)
export const openImageInNewTab = (blob: Blob): void => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  toast.success("Image opened. Press and hold to save to your photos!");
};

// Download the image
export const downloadImage = (blob: Blob, filename: string = DEFAULT_FILENAME): void => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const downloadImageWithToast = (
  blob: Blob,
  filename: string,
  successMessage: string,
): void => {
  downloadImage(blob, filename);
  toast.success(successMessage);
};

// Save an exported image. Mobile browsers get the native share/save sheet when
// file sharing is available; desktop browsers keep a direct file download.
// Call this directly from the click handler when the blob is already ready so
// iOS Safari can open navigator.share before the user gesture expires.
export const saveImage = async (
  blob: Blob,
  filename: string = DEFAULT_FILENAME,
  options?: SaveImageOptions,
): Promise<SaveImageOutcome> => {
  const successMessage = options?.successMessage ?? "Image saved to your device";
  const file = toImageFile(blob, filename);

  if (shouldUseNativeImageShare(file)) {
    const shareResult = await shareImageFile(file, options);

    if (shareResult === "shared") {
      toast.success(successMessage);
      return "shared";
    }

    if (shareResult === "cancelled") {
      return "cancelled";
    }
  }

  downloadImageWithToast(blob, filename, successMessage);
  return "downloaded";
};

// Copy to clipboard for desktop browsers
export const copyToClipboard = async (blob: Blob): Promise<boolean> => {
  if (!navigator.clipboard || !navigator.clipboard.write) {
    return false;
  }

  try {
    await navigator.clipboard.write([
      new ClipboardItem({ "image/png": blob })
    ]);

    toast.success("Image copied to clipboard!");
    return true;
  } catch (clipboardError) {
    console.error("Clipboard API failed", clipboardError);
    return false;
  }
};

// Handle image action based on device type
export const handleImageAction = async (canvas: HTMLCanvasElement): Promise<void> => {
  try {
    const blob = await canvasToBlob(canvas);

    if (isMobileDevice()) {
      await saveImage(blob, DEFAULT_FILENAME, {
        text: "Check out my unicorn screenshot!",
      });
      return;
    }

    // Desktop behavior: try clipboard first, fallback to download
    const copied = await copyToClipboard(blob);

    if (!copied) {
      downloadImage(blob);
      toast.success("Image downloaded instead (clipboard not supported)");
    }
  } catch (error) {
    console.error("Error handling image action:", error);
    toast.error("Could not process image");
  }
};
