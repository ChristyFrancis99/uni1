export function sortFramePaths(paths: readonly string[]): string[] {
  return [...paths].sort((left, right) => {
    const leftNumber = frameNumber(left);
    const rightNumber = frameNumber(right);
    return leftNumber - rightNumber || left.localeCompare(right);
  });
}

export function frameIndexForProgress(progress: number, frameCount: number): number {
  if (frameCount <= 1 || !Number.isFinite(progress)) return 0;
  const clampedProgress = Math.max(0, Math.min(1, progress));
  return Math.round(clampedProgress * (frameCount - 1));
}

function frameNumber(path: string): number {
  const match = path.match(/frame-(\d+)/i);
  const number = match?.[1];
  return number ? Number(number) : Number.POSITIVE_INFINITY;
}