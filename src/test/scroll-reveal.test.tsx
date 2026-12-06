import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ScrollRevealObserver } from "@/components/ScrollRevealObserver";

describe("ScrollRevealObserver", () => {
  afterEach(() => {
    cleanup();
    document.documentElement.classList.remove("has-scroll-reveal");
    vi.restoreAllMocks();
  });

  it("reveals elements on intersection and unobserves them so they do not reset", () => {
    const observe = vi.fn();
    const unobserve = vi.fn();
    const disconnect = vi.fn();
    let observerCallback: IntersectionObserverCallback | undefined;

    class MockIntersectionObserver implements IntersectionObserver {
      readonly root = null;
      readonly rootMargin = "";
      readonly thresholds = [0.06];

      constructor(callback: IntersectionObserverCallback) {
        observerCallback = callback;
      }

      observe = observe;
      unobserve = unobserve;
      disconnect = disconnect;
      takeRecords = () => [];
    }

    vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);

    const { container, unmount } = render(
      <div>
        <ScrollRevealObserver />
        <h2 data-reveal="up">Considered from the outset.</h2>
        <div data-reveal="image" />
      </div>,
    );

    const heading = container.querySelector("h2")!;
    const imageBox = container.querySelector('[data-reveal="image"]')!;

    expect(document.documentElement.classList.contains("has-scroll-reveal")).toBe(true);
    expect(observe).toHaveBeenCalledTimes(2);
    expect(heading.getAttribute("data-revealed")).toBeNull();

    observerCallback?.(
      [
        {
          target: heading,
          isIntersecting: true,
        } as unknown as IntersectionObserverEntry,
        {
          target: imageBox,
          isIntersecting: false,
        } as unknown as IntersectionObserverEntry,
      ],
      {} as IntersectionObserver,
    );

    expect(heading.getAttribute("data-revealed")).toBe("true");
    expect(unobserve).toHaveBeenCalledWith(heading);
    expect(imageBox.getAttribute("data-revealed")).toBeNull();

    observerCallback?.(
      [
        {
          target: imageBox,
          isIntersecting: true,
        } as unknown as IntersectionObserverEntry,
      ],
      {} as IntersectionObserver,
    );

    expect(imageBox.getAttribute("data-revealed")).toBe("true");
    expect(unobserve).toHaveBeenCalledWith(imageBox);

    unmount();
    expect(disconnect).toHaveBeenCalledTimes(1);
    expect(document.documentElement.classList.contains("has-scroll-reveal")).toBe(false);
  });

  it("keeps all elements revealed immediately when prefers-reduced-motion is enabled", () => {
    vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }));

    const { container } = render(
      <div>
        <ScrollRevealObserver />
        <h2 data-reveal="up">Considered from the outset.</h2>
      </div>,
    );

    const heading = container.querySelector("h2")!;
    expect(document.documentElement.classList.contains("has-scroll-reveal")).toBe(false);
    expect(heading.getAttribute("data-revealed")).toBe("true");
  });
});
