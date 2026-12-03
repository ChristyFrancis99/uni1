import { describe, expect, it } from "vitest";
import { frameIndexForProgress, sortFramePaths } from "@/lib/frame-sequence";
import { SEQUENCE_FRAME_URLS } from "@/lib/sequence-frame-assets";

describe("architectural frame sequence", () => {
  it("provides all 84 production PNG frame URLs in numerical order", () => {
    expect(SEQUENCE_FRAME_URLS).toHaveLength(84);
    expect(SEQUENCE_FRAME_URLS[0]).toBe("/frames/ezgif-frame-001.png");
    expect(SEQUENCE_FRAME_URLS[83]).toBe("/frames/ezgif-frame-084.png");
    expect(SEQUENCE_FRAME_URLS).toEqual(
      Array.from({ length: 84 }, (_, index) => `/frames/ezgif-frame-${String(index + 1).padStart(3, "0")}.png`),
    );
  });

  it("sorts numbered frame paths in numerical order", () => {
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