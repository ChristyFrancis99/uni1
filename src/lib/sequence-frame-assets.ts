/**
 * Public image-sequence assets.
 *
 * Put the optimized files from UniDesign_84_Optimized_Frames.zip in:
 *   public/frames/frame-001.webp ... frame-084.webp
 *
 * Files in Vite's public directory are served from the site root, so these
 * URLs work in local development and production deployments.
 */
export const SEQUENCE_FRAME_URLS = Array.from(
  { length: 84 },
  (_, index) => `/frames/frame-${String(index + 1).padStart(3, "0")}.webp`,
);

export const SEQUENCE_FRAME_PATHS = SEQUENCE_FRAME_URLS;
