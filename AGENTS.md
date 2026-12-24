# AGENTS.md

Guidance for coding agents working in this repository.

Unicorn Editor is a client-side screenshot and photo tool. Users upload images, preview edits, apply filters, and export results in the browser.

## Never degrade image quality

**This is a non-negotiable standing rule.**

User-uploaded images must keep their original visual quality through upload, conversion, preview, filtering, and export. Do not trade image quality for smaller files, faster code, or simpler pipelines unless the user explicitly asks for that tradeoff.

### Uploads

- Never unnecessarily re-encode or downscale user-uploaded images.
- Pass browser-supported formats through untouched. JPG, PNG, WebP, GIF, and other formats the browser can already display should be stored and used as the original file or data, not re-saved.
- Do not run uploads through a canvas, compressor, or quality setting just to normalize them.

### Conversions

- Convert only when the browser cannot use the source format, such as HEIC/HEIF.
- When a conversion is required, preserve full pixel resolution.
- Use lossless output: PNG, or uncompressed canvas/bitmap data. Do not re-encode to lossy JPEG.
- Do not silently cap, shrink, or round down dimensions during conversion.

### Previews

- Keep previews fast without reducing the source or export image quality.
- A downscaled preview is allowed only as a display copy. Keep the original pixels for later processing and export.
- Preview size limits must never become the working resolution for filters, composition, copy, share, or download.

### Filters and edits

- Apply filters, backgrounds, watermarks, and other edits at the source/export resolution.
- Visual changes requested by the user are allowed. Hidden quality loss is not: no extra JPEG passes, no preview-sized working canvases, and no resolution caps that the user did not choose.

### Exports

- Export at full source resolution unless the user explicitly requests a smaller size.
- Prefer lossless PNG for composed or filtered output.
- Do not silently cap or shrink export resolution.
- Do not re-encode an already suitable source just to change containers or reduce file size.

If a change would make an uploaded, converted, previewed, filtered, or exported image look worse than the user's source, do not ship it.
