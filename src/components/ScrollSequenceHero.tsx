import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { frameIndexForProgress } from "@/lib/frame-sequence";
import { SEQUENCE_FRAME_URLS } from "@/lib/sequence-frame-assets";

const BITMAP_CACHE_LIMIT = 12;
const PRELOAD_CONCURRENCY = 8;

interface ScrollSequenceHeroProps {
  studioName: string;
}

export function ScrollSequenceHero({ studioName }: ScrollSequenceHeroProps) {
  const stageRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameIndexRef = useRef(0);
  const [loadedFrames, setLoadedFrames] = useState(0);
  const [failedFrames, setFailedFrames] = useState(0);
  const [hasCanvasFrame, setHasCanvasFrame] = useState(false);
  const [loadingDone, setLoadingDone] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage || SEQUENCE_FRAME_URLS.length === 0) return;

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
      return nearest;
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
        const lenis = new Lenis({ autoRaf: false, duration: 1.1, smoothWheel: true });
        const onScroll = () => ScrollTrigger.update();
        const ticker = (time: number) => lenis.raf(time * 1000);
        lenis.on("scroll", onScroll);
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
          lenis.off("scroll", onScroll);
          gsap.ticker.remove(ticker);
          gsap.ticker.lagSmoothing(500, 33);
          tween.scrollTrigger?.kill();
          tween.kill();
          lenis.destroy();
          ScrollTrigger.refresh();
        };
        ScrollTrigger.refresh();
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
        <a className="studio-wordmark" href="#top" aria-label={`${studioName} home`}>
          <span className="studio-wordmark__seal" aria-hidden="true">
            {studioName.charAt(0)}
          </span>
          <span className="studio-wordmark__name">
            {studioName}
            <span className="studio-wordmark__descriptor">Architecture &amp; interiors</span>
          </span>
        </a>
        <nav className="sequence-hero__nav" aria-label="Main navigation">
          <a href="#studio">Studio</a>
          <a href="#approach">Approach</a>
          <a href="#work">Work</a>
          <Button asChild variant="outline" size="sm" className="sequence-hero__nav-cta">
            <a href="#contact">Contact</a>
          </Button>
        </nav>
      </header>

      <div className="sequence-hero__content">
        <p className="sequence-hero__eyebrow">Independent architecture &amp; interiors</p>
        <h1 className="sequence-hero__title">{studioName}</h1>
        <p className="sequence-hero__description">
          Spaces shaped by the light within, and the everyday rituals that make a place feel like home.
        </p>
      </div>

      <div className="sequence-hero__bottom">
        <span className="sequence-hero__index">Residential · Interiors · Architecture</span>
        <span className="sequence-hero__scroll-mark" aria-label="Scroll to explore">
          Scroll <span className="sequence-hero__scroll-line" aria-hidden="true" />
        </span>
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