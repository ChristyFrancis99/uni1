/**
 * Public image-sequence assets.
 *
 * The 84 original PNG frames are committed in public/frames:
 *   ezgif-frame-001.png ... ezgif-frame-084.png
 *
 * Vite serves public assets from the site root in development and production.
 */
export const SEQUENCE_FRAME_URLS = Array.from(
  { length: 84 },
  (_, index) => `/frames/ezgif-frame-${String(index + 1).padStart(3, "0")}.png`,
);

export const SEQUENCE_FRAME_PATHS = SEQUENCE_FRAME_URLS;
