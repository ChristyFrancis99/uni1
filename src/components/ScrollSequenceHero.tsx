import { useEffect, useRef, useState, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import { frameIndexForProgress } from "@/lib/frame-sequence";
import { SEQUENCE_FRAME_URLS } from "@/lib/sequence-frame-assets";

const BITMAP_CACHE_LIMIT = 12;
const PRELOAD_CONCURRENCY = 4;

interface ScrollSequenceHeroProps {
  studioName: string;
}

type ActiveNavSection = "home" | "studio" | "services" | "projects" | "contact";

interface SmoothScrollController {
  scrollTo: (target: HTMLElement, options?: { duration?: number }) => void;
}

export function ScrollSequenceHero({ studioName }: ScrollSequenceHeroProps) {
  const stageRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameIndexRef = useRef(0);
  const lenisRef = useRef<SmoothScrollController | null>(null);
  const [loadedFrames, setLoadedFrames] = useState(0);
  const [failedFrames, setFailedFrames] = useState(0);
  const [hasCanvasFrame, setHasCanvasFrame] = useState(false);
  const [loadingDone, setLoadingDone] = useState(false);
  const [activeNavSection, setActiveNavSection] = useState<ActiveNavSection>("home");
  const [storyBeat, setStoryBeat] = useState(0);
  const storyBeatRef = useRef(0);
  const [navPortalTarget, setNavPortalTarget] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setNavPortalTarget(document.body);
  }, []);

  useEffect(() => {
    const observedSections: Array<{ id: string; navSection: ActiveNavSection }> = [
      { id: "top", navSection: "home" },
      { id: "studio", navSection: "studio" },
      { id: "approach", navSection: "studio" },
      { id: "services", navSection: "services" },
      { id: "work", navSection: "projects" },
      { id: "contact", navSection: "contact" },
    ];
    const targets = observedSections.flatMap(({ id, navSection }) => {
      const element = document.getElementById(id);
      return element ? [{ element, navSection }] : [];
    });
    if (targets.length === 0) return;

    const observer = new IntersectionObserver(
      () => {
        const activationLine = window.innerHeight * 0.375;
        const currentTarget = targets.find(({ element }) => {
          const bounds = element.getBoundingClientRect();
          return bounds.top <= activationLine && bounds.bottom > activationLine;
        });
        if (currentTarget) setActiveNavSection(currentTarget.navSection);
      },
      { rootMargin: "-35% 0px -60% 0px" },
    );

    targets.forEach(({ element }) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  const navigateToSection = (
    event: MouseEvent<HTMLAnchorElement>,
    id: string,
    navSection: ActiveNavSection,
  ) => {
    event.preventDefault();
    const target = document.getElementById(id);
    if (!target) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      target.scrollIntoView({ behavior: "auto", block: "start" });
    } else if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { duration: 1.1 });
    } else {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    window.history.replaceState(null, "", `#${id}`);
    setActiveNavSection(navSection);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    if (SEQUENCE_FRAME_URLS.length === 0) {
      setLoadingDone(true);
      return;
    }

    const context = canvas.getContext("2d", { alpha: false });
    if (!context) {
      setLoadingDone(true);
      return;
    }

    let disposed = false;
    let completed = 0;
    let failed = 0;
    let nextFrameToLoad = 1;
    let drawRequest = 0;
    let resizeFrame = 0;
    let canvasWidth = 0;
    let canvasHeight = 0;
    let pixelRatio = 1;
    let scrollCleanup = () => {};
    const controller = new AbortController();
    const frameBlobs: Array<Blob | undefined> = Array.from(
      { length: SEQUENCE_FRAME_URLS.length },
      () => undefined,
    );
    const bitmapCache = new Map<number, ImageBitmap>();
    const pendingBitmaps = new Map<number, Promise<ImageBitmap | undefined>>();

    const drawBitmap = (bitmap: ImageBitmap) => {
      const scale = Math.max(canvasWidth / bitmap.width, canvasHeight / bitmap.height);
      const drawWidth = bitmap.width * scale;
      const drawHeight = bitmap.height * scale;
      const offsetX = (canvasWidth - drawWidth) / 2;
      const offsetY = (canvasHeight - drawHeight) / 2;

      context.clearRect(0, 0, canvasWidth, canvasHeight);
      context.drawImage(bitmap, offsetX, offsetY, drawWidth, drawHeight);
      setHasCanvasFrame(true);
    };

    const nearestCachedBitmap = (target: number) => {
      let nearest: ImageBitmap | undefined;
      let nearestDistance = Number.POSITIVE_INFINITY;
      for (const [index, bitmap] of bitmapCache) {
        const distance = Math.abs(index - target);
        if (distance < nearestDistance) {
          nearest = bitmap;
          nearestDistance = distance;
        }
      }
      // Only substitute an adjacent frame while the exact frame decodes.
      // Drawing a distant cached frame during fast scrolling makes the sequence look blurry
      // and visually out of sync with the scroll position.
      return nearestDistance <= 1 ? nearest : undefined;
    };

    const loadBitmap = (index: number): Promise<ImageBitmap | undefined> => {
      const cached = bitmapCache.get(index);
      if (cached) {
        bitmapCache.delete(index);
        bitmapCache.set(index, cached);
        return Promise.resolve(cached);
      }

      const pending = pendingBitmaps.get(index);
      if (pending) return pending;

      const blob = frameBlobs[index];
      if (!blob || typeof createImageBitmap === "undefined") return Promise.resolve(undefined);

      const decoding = createImageBitmap(blob)
        .then((bitmap) => {
          if (disposed) {
            bitmap.close();
            return undefined;
          }

          bitmapCache.set(index, bitmap);
          while (bitmapCache.size > BITMAP_CACHE_LIMIT) {
            const oldest = bitmapCache.keys().next().value as number | undefined;
            if (oldest === undefined) break;
            const oldBitmap = bitmapCache.get(oldest);
            oldBitmap?.close();
            bitmapCache.delete(oldest);
          }
          return bitmap;
        })
        .catch(() => undefined)
        .finally(() => pendingBitmaps.delete(index));

      pendingBitmaps.set(index, decoding);
      return decoding;
    };

    const drawCurrentFrame = async () => {
      const target = frameIndexRef.current;
      const cached = bitmapCache.get(target);
      if (cached) {
        drawBitmap(cached);
        return;
      }

      const nearest = nearestCachedBitmap(target);
      if (nearest) drawBitmap(nearest);

      const bitmap = await loadBitmap(target);
      if (!disposed && bitmap && frameIndexRef.current === target) drawBitmap(bitmap);
    };

    const requestDraw = () => {
      if (disposed || drawRequest !== 0) return;
      drawRequest = window.requestAnimationFrame(() => {
        drawRequest = 0;
        void drawCurrentFrame();
      });
    };

    const resizeCanvas = () => {
      const bounds = canvas.getBoundingClientRect();
      canvasWidth = bounds.width;
      canvasHeight = bounds.height;
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(canvasWidth * pixelRatio));
      canvas.height = Math.max(1, Math.round(canvasHeight * pixelRatio));
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";
      requestDraw();
    };

    const resizeObserver = new ResizeObserver(() => {
      if (resizeFrame !== 0) window.cancelAnimationFrame(resizeFrame);
      resizeFrame = window.requestAnimationFrame(() => {
        resizeFrame = 0;
        resizeCanvas();
      });
    });
    resizeObserver.observe(canvas);
    window.addEventListener("resize", resizeCanvas, { passive: true });
    resizeCanvas();

    const loadFrameBlob = async (index: number) => {
      try {
        const url = SEQUENCE_FRAME_URLS[index];
        if (!url) throw new Error("Frame URL is missing");
        const response = await fetch(url, { signal: controller.signal, cache: "force-cache" });
        if (!response.ok) throw new Error(`Frame request failed: ${response.status}`);
        frameBlobs[index] = await response.blob();
        if (index === frameIndexRef.current) requestDraw();
      } catch {
        failed += 1;
      } finally {
        if (disposed || controller.signal.aborted) return;
        completed += 1;
        setLoadedFrames(completed);
        setFailedFrames(failed);
      }
    };

    const preloadFrames = async () => {
      await loadFrameBlob(0);
      const worker = async () => {
        while (!disposed && nextFrameToLoad < SEQUENCE_FRAME_URLS.length) {
          const index = nextFrameToLoad;
          nextFrameToLoad += 1;
          await loadFrameBlob(index);
        }
      };

      const workerCount = Math.min(
        PRELOAD_CONCURRENCY,
        Math.max(0, SEQUENCE_FRAME_URLS.length - 1),
      );
      await Promise.all(Array.from({ length: workerCount }, () => worker()));
      if (!disposed) setLoadingDone(true);
    };

    void preloadFrames();

    const setupScrollAnimation = async () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      try {
        const [{ gsap }, { ScrollTrigger }, { default: Lenis }] = await Promise.all([
          import("gsap"),
          import("gsap/ScrollTrigger"),
          import("lenis"),
        ]);
        if (disposed) return;

        gsap.registerPlugin(ScrollTrigger);
        const smoothScrollEase = (t: number) => 1 - Math.pow(1 - t, 4);
        const lenis = new Lenis({
          autoRaf: false,
          lerp: 0.085,
          smoothWheel: true,
          wheelMultiplier: 0.95,
          syncTouch: false,
          overscroll: true,
          respectReducedMotion: true,
        });
        lenisRef.current = {
          scrollTo: (target, options) =>
            lenis.scrollTo(target, { easing: smoothScrollEase, ...options }),
        };
        const onScroll = () => ScrollTrigger.update();
        const ticker = (time: number) => lenis.raf(time * 1000);
        const handleAnchorClick = (event: globalThis.MouseEvent) => {
          if (
            event.defaultPrevented ||
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
          ) {
            return;
          }
          const targetNode = event.target;
          if (!(targetNode instanceof Element)) return;
          const anchor = targetNode.closest<HTMLAnchorElement>('a[href^="#"]');
          if (!anchor) return;
          const href = anchor.getAttribute("href");
          if (!href || href.length <= 1) return;
          const targetElement = document.getElementById(href.slice(1));
          if (!targetElement) return;

          event.preventDefault();
          lenis.scrollTo(targetElement, { duration: 1.1, easing: smoothScrollEase });
          window.history.replaceState(null, "", href);
        };
        lenis.on("scroll", onScroll);
        document.addEventListener("click", handleAnchorClick);
        gsap.ticker.add(ticker);
        gsap.ticker.lagSmoothing(0);

        const playhead = { progress: 0 };
        const tween = gsap.to(playhead, {
          progress: 1,
          ease: "none",
          onUpdate: () => {
            frameIndexRef.current = frameIndexForProgress(
              playhead.progress,
              SEQUENCE_FRAME_URLS.length,
            );
            const nextStoryBeat =
              playhead.progress < 0.16 ? 0 :
              playhead.progress < 0.38 ? 1 :
              playhead.progress < 0.63 ? 2 :
              playhead.progress < 0.84 ? 3 : 4;
            if (nextStoryBeat !== storyBeatRef.current) {
              storyBeatRef.current = nextStoryBeat;
              setStoryBeat(nextStoryBeat);
            }
            requestDraw();
          },
          scrollTrigger: {
            trigger: stage,
            start: "top top",
            end: () => `+=${Math.round(Math.max(window.innerHeight * 4, 4200))}`,
            scrub: true,
            pin: true,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });

        scrollCleanup = () => {
          document.removeEventListener("click", handleAnchorClick);
          lenis.off("scroll", onScroll);
          lenisRef.current = null;
          gsap.ticker.remove(ticker);
          gsap.ticker.lagSmoothing(500, 33);
          tween.scrollTrigger?.kill();
          tween.kill();
          lenis.destroy();
          ScrollTrigger.refresh();
        };
        ScrollTrigger.refresh();
        void document.fonts?.ready.then(() => {
          if (!disposed) {
            lenis.resize();
            ScrollTrigger.refresh();
          }
        });
      } catch {
        // Keep the first frame visible as a static fallback if animation setup is unavailable.
      }
    };

    void setupScrollAnimation();

    return () => {
      disposed = true;
      controller.abort();
      scrollCleanup();
      resizeObserver.disconnect();
      window.removeEventListener("resize", resizeCanvas);
      if (drawRequest !== 0) window.cancelAnimationFrame(drawRequest);
      if (resizeFrame !== 0) window.cancelAnimationFrame(resizeFrame);
      for (const bitmap of bitmapCache.values()) bitmap.close();
      bitmapCache.clear();
    };
  }, []);

  const progress =
    SEQUENCE_FRAME_URLS.length > 0
      ? Math.round((loadedFrames / SEQUENCE_FRAME_URLS.length) * 100)
      : 100;
  const poster = SEQUENCE_FRAME_URLS[0] ?? "";

  return (
    <section className="sequence-hero" id="top" ref={stageRef} aria-label="Studio introduction">
      <img
        className="sequence-hero__poster"
        src={poster}
        alt=""
        decoding="async"
        fetchPriority="high"
      />
      <canvas
        ref={canvasRef}
        className={`sequence-hero__canvas${hasCanvasFrame ? " is-ready" : ""}`}
        aria-hidden="true"
      />
      <div className="sequence-hero__scrim" aria-hidden="true" />
      <header className="sequence-hero__header">
        {navPortalTarget
          ? createPortal(
              <nav
                className="sequence-hero__nav"
                aria-label="Main navigation"
                data-active-section={activeNavSection}
              >
                <span className="sequence-hero__nav-indicator" aria-hidden="true" />
                <a className="sequence-hero__nav-logo" href="#top" aria-label="Uni Design Group home" onClick={(event) => navigateToSection(event, "top", "home")}>
                  <img src="/uni-logo.svg" alt="Uni Design Group" />
                </a>
                <a
                  href="#top"
                  aria-current={activeNavSection === "home" ? "location" : undefined}
                  onClick={(event) => navigateToSection(event, "top", "home")}
                >
                  Home
                </a>
                <a
                  href="#studio"
                  aria-current={activeNavSection === "studio" ? "location" : undefined}
                  onClick={(event) => navigateToSection(event, "studio", "studio")}
                >
                  Studio
                </a>
                <a
                  href="#services"
                  aria-current={activeNavSection === "services" ? "location" : undefined}
                  onClick={(event) => navigateToSection(event, "services", "services")}
                >
                  Services
                </a>
                <a
                  href="#work"
                  aria-current={activeNavSection === "projects" ? "location" : undefined}
                  onClick={(event) => navigateToSection(event, "work", "projects")}
                >
                  Projects
                </a>
                <a
                  href="#contact"
                  aria-current={activeNavSection === "contact" ? "location" : undefined}
                  onClick={(event) => navigateToSection(event, "contact", "contact")}
                >
                  Contact
                </a>
              </nav>,
              navPortalTarget,
            )
          : null}
      </header>

      <div key={storyBeat} className="sequence-hero__content" data-story-beat={storyBeat}>
        {storyBeat === 0 ? (
          <>
            <h1 className="sequence-hero__title">{studioName}</h1>
            <p className="sequence-hero__tagline">A more considered way to live.</p>
          </>
        ) : storyBeat === 1 ? (
          <>
            <h2 className="sequence-hero__story-title">Spaces with a sense of <em>belonging.</em></h2>
            <p className="sequence-hero__description">
              We shape places around the people who inhabit them — where natural light,
              honest materials and thoughtful proportions come together.
            </p>
          </>
        ) : storyBeat === 2 ? (
          <>
            <h2 className="sequence-hero__story-title">Every detail has a <em>purpose.</em></h2>
            <p className="sequence-hero__description">
              From the quiet texture of a surface to the way a room opens to its surroundings,
              considered decisions create spaces that feel effortless.
            </p>
          </>
        ) : storyBeat === 3 ? (
          <>
            <h2 className="sequence-hero__story-title">Designed for the <em>everyday.</em></h2>
            <p className="sequence-hero__description">
              Architecture and interiors work as one — balancing beauty, function and
              the small rituals that make a house feel like home.
            </p>
          </>
        ) : (
          <>
            <h2 className="sequence-hero__story-title">Get to know <em>Uni Design.</em></h2>
            <p className="sequence-hero__description">
              Explore our studio, discover what we do and see the spaces we've brought to life.
            </p>
            <a className="sequence-hero__cta" href="#studio">
              Discover the studio <span aria-hidden="true">↗</span>
            </a>
          </>
        )}
      </div>

      {!loadingDone && (
        <div className="sequence-hero__loading" aria-live="polite">
          <div className="sequence-hero__loading-copy">
            <span>Preparing the sequence</span>
            <span>{progress}%</span>
          </div>
          <progress
            className="sequence-hero__progress"
            value={loadedFrames}
            max={SEQUENCE_FRAME_URLS.length}
            aria-label="Loading architectural frames"
          />
          {failedFrames > 0 && (
            <span className="sequence-hero__load-warning">
              {failedFrames} frame{failedFrames === 1 ? "" : "s"} unavailable; nearby frames remain visible.
            </span>
          )}
        </div>
      )}
    </section>
  );
}