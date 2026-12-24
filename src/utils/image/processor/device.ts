// Device detection utilities
export const isMobileDevice = (): boolean => {
  if (typeof navigator === "undefined") {
    return false;
  }

  const userAgent = navigator.userAgent || "";
  if (/iPhone|iPad|iPod|Android/i.test(userAgent)) {
    return true;
  }

  // iPadOS 13+ reports a desktop Mac user agent.
  return navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
};

export const isIOSSafari = (): boolean => {
  if (typeof navigator === "undefined") {
    return false;
  }

  const userAgent = navigator.userAgent || "";
  const isAppleMobile = /iPad|iPhone|iPod/.test(userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  return isAppleMobile &&
         !/CriOS|FxiOS|EdgiOS|Chrome|Android/i.test(userAgent) &&
         /Safari/i.test(userAgent);
};
