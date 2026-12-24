export const IMAGE_FILE_ACCEPT =
  "image/*,.heic,.heif,image/heic,image/heif,image/heic-sequence,image/heif-sequence";

const HEIC_MIME_TYPES = new Set([
  "image/heic",
  "image/heif",
  "image/heic-sequence",
  "image/heif-sequence",
]);

const HEIC_EXTENSIONS = new Set(["heic", "heif", "hif"]);

const IMAGE_EXTENSIONS = new Set([
  "jpg",
  "jpeg",
  "png",
  "gif",
  "webp",
  "bmp",
  "svg",
  "avif",
  "heic",
  "heif",
  "hif",
]);

const HEIC_BRANDS = new Set([
  "mif1",
  "msf1",
  "heic",
  "heix",
  "hevc",
  "hevx",
  "heim",
  "heis",
  "hevm",
  "hevs",
]);

const JPEG_QUALITY = 0.92;

export class ImagePrepareError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ImagePrepareError";
  }
}

export const getFileExtension = (fileName: string): string => {
  const lastDot = fileName.lastIndexOf(".");
  if (lastDot < 0 || lastDot === fileName.length - 1) {
    return "";
  }
  return fileName.slice(lastDot + 1).toLowerCase();
};

export const isHeicLikeFile = (file: Pick<File, "name" | "type">): boolean => {
  const mime = file.type.trim().toLowerCase();
  if (HEIC_MIME_TYPES.has(mime)) {
    return true;
  }
  return HEIC_EXTENSIONS.has(getFileExtension(file.name));
};

export const isAcceptedImageFile = (file: Pick<File, "name" | "type">): boolean => {
  if (isHeicLikeFile(file)) {
    return true;
  }

  const mime = file.type.trim().toLowerCase();
  if (mime.startsWith("image/")) {
    return true;
  }

  // Some browsers and operating systems report an empty MIME type for HEIC/HEIF
  // and occasionally for other image files, so fall back to the extension.
  if (!mime || mime === "application/octet-stream") {
    return IMAGE_EXTENSIONS.has(getFileExtension(file.name));
  }

  return false;
};

export const sniffHeicBrand = async (file: Blob): Promise<boolean> => {
  if (file.size < 12) {
    return false;
  }

  const buffer = await file.slice(4, 12).arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const boxType = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  if (boxType !== "ftyp") {
    return false;
  }

  const brand = String.fromCharCode(bytes[4], bytes[5], bytes[6], bytes[7])
    .replace(/\0/g, " ")
    .trim()
    .toLowerCase();
  return HEIC_BRANDS.has(brand);
};

const loadImageFromUrl = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Failed to decode image"));
    image.src = url;
  });

const canvasToJpegBlob = (canvas: HTMLCanvasElement): Promise<Blob> =>
  new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
          return;
        }
        reject(new Error("Failed to encode converted image"));
      },
      "image/jpeg",
      JPEG_QUALITY,
    );
  });

const convertWithNativeDecoder = async (file: Blob): Promise<Blob> => {
  const url = URL.createObjectURL(file);
  try {
    const image = await loadImageFromUrl(url);
    if (!image.naturalWidth || !image.naturalHeight) {
      throw new Error("Native decoder returned an empty image");
    }

    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Failed to get canvas context");
    }
    ctx.drawImage(image, 0, 0);
    return await canvasToJpegBlob(canvas);
  } finally {
    URL.revokeObjectURL(url);
  }
};

const convertWithHeicLibrary = async (file: Blob): Promise<Blob> => {
  const { heicTo } = await import("heic-to");
  return heicTo({
    blob: file,
    type: "image/jpeg",
    quality: JPEG_QUALITY,
  });
};

export const convertHeicFile = async (file: Blob): Promise<Blob> => {
  try {
    return await convertWithNativeDecoder(file);
  } catch {
    try {
      return await convertWithHeicLibrary(file);
    } catch (error) {
      console.error("HEIC conversion failed:", error);
      throw new ImagePrepareError(
        "Could not convert that HEIC/HEIF photo. Try exporting it as JPEG or PNG.",
      );
    }
  }
};

export const blobToDataUrl = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
        return;
      }
      reject(new ImagePrepareError("Could not read that image."));
    };
    reader.onerror = () => reject(new ImagePrepareError("Could not read that image."));
    reader.readAsDataURL(blob);
  });

export type PreparedImage = {
  dataUrl: string;
  convertedFromHeic: boolean;
};

export const prepareImageFile = async (file: File): Promise<PreparedImage> => {
  const sniffedHeic = await sniffHeicBrand(file);
  if (!isAcceptedImageFile(file) && !sniffedHeic) {
    throw new ImagePrepareError("Please select an image file!");
  }

  const looksLikeHeic = isHeicLikeFile(file) || sniffedHeic;
  if (!looksLikeHeic) {
    return {
      dataUrl: await blobToDataUrl(file),
      convertedFromHeic: false,
    };
  }

  const converted = await convertHeicFile(file);
  return {
    dataUrl: await blobToDataUrl(converted),
    convertedFromHeic: true,
  };
};

export const getImagePrepareErrorMessage = (error: unknown, fallback: string): string => {
  if (error instanceof ImagePrepareError) {
    return error.message;
  }
  return fallback;
};
