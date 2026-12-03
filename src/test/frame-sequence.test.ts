import { describe, expect, it } from "vitest";
import { frameIndexForProgress, sortFramePaths } from "@/lib/frame-sequence";

describe("architectural frame sequence", () => {
  it("keeps all 84 frames in numerical order", () => {
    const reversedPaths = Array.from({ length: 84 }, (_, index) => {
      const frameNumber = String(index + 1).padStart(3, "0");
      return `ezgif-frame-${frameNumber}.jpg.asset.json`;
    }).reverse();

    const orderedPaths = sortFramePaths(reversedPaths);
    const expectedPaths = Array.from({ length: 84 }, (_, index) => {
      const frameNumber = String(index + 1).padStart(3, "0");
      return `ezgif-frame-${frameNumber}.jpg.asset.json`;
    });

    expect(orderedPaths).toEqual(expectedPaths);
  });

  it("starts at frame 1 and ends exactly at frame 84", () => {
    expect(frameIndexForProgress(0, 84)).toBe(0);
    expect(frameIndexForProgress(1, 84)).toBe(83);
  });

  it("maps lower scroll progress to an earlier frame for reverse playback", () => {
    const laterFrame = frameIndexForProgress(0.75, 84);
    const earlierFrame = frameIndexForProgress(0.25, 84);

    expect(laterFrame).toBe(62);
    expect(earlierFrame).toBe(21);
    expect(earlierFrame).toBeLessThan(laterFrame);
  });
});