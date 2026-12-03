import { sortFramePaths } from "@/lib/frame-sequence";

interface SequenceFrameAsset {
  url: string;
}

const sequenceFrameAssets = import.meta.glob<SequenceFrameAsset>(
  "../assets/sequence/ezgif-frame-*.jpg.asset.json",
  { eager: true, import: "default" },
);

export const SEQUENCE_FRAME_PATHS = sortFramePaths(Object.keys(sequenceFrameAssets));

export const SEQUENCE_FRAME_URLS = SEQUENCE_FRAME_PATHS.flatMap((path) => {
  const asset = sequenceFrameAssets[path];
  return asset ? [asset.url] : [];
});