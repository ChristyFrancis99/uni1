import { useEffect } from "react";

const REVEAL_SELECTOR = "[data-reveal]";
const REVEALED_ATTR = "data-revealed";
const ROOT_CLASS = "has-scroll-reveal";

/**
 * Browser-only scroll reveal orchestrator.
 * Progressively enhances [data-reveal] elements with IntersectionObserver
 * so SSR markup stays visible and animations trigger cleanly in both scroll directions.
 */
export function ScrollRevealObserver() {
  useEffect(() => {
    const root = document.documentElement;
    const targets = Array.from(document.querySelectorAll<HTMLElement>(REVEAL_SELECTOR));
    if (targets.length === 0) return;

    const revealAll = () => {
      for (const target of targets) {
        target.setAttribute(REVEALED_ATTR, "true");
      }
      root.classList.remove(ROOT_CLASS);
    };

    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducedMotionQuery.matches || typeof IntersectionObserver === "undefined") {
      revealAll();
      return;
    }

    const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
    const pendingTargets: HTMLElement[] = [];

    for (const target of targets) {
      const bounds = target.getBoundingClientRect();
      const isInViewport =
        bounds.width > 0 &&
        bounds.height > 0 &&
        bounds.top < viewportHeight * 0.96 &&
        bounds.bottom > viewportHeight * 0.02;

      if (isInViewport) {
        target.setAttribute(REVEALED_ATTR, "true");
      } else {
        pendingTargets.push(target);
      }
    }

    if (pendingTargets.length === 0) return;

    root.classList.add(ROOT_CLASS);

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute(REVEALED_ATTR, "true");
          observer.unobserve(entry.target);
        }
      },
      {
        root: null,
        rootMargin: "0px",
        threshold: 0.06,
      },
    );

    for (const target of pendingTargets) {
      observer.observe(target);
    }

    const handleMotionChange = (event: MediaQueryListEvent) => {
      if (!event.matches) return;
      observer.disconnect();
      revealAll();
    };

    if (typeof reducedMotionQuery.addEventListener === "function") {
      reducedMotionQuery.addEventListener("change", handleMotionChange);
    }

    return () => {
      observer.disconnect();
      if (typeof reducedMotionQuery.removeEventListener === "function") {
        reducedMotionQuery.removeEventListener("change", handleMotionChange);
      }
      root.classList.remove(ROOT_CLASS);
    };
  }, []);

  return null;
}
