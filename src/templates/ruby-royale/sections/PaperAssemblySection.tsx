"use client";
/* eslint-disable @next/next/no-img-element -- sequence poster must stay byte-identical to the extracted WebP frame */

import { ChevronUp, Pointer } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { isValidDisplayUrl } from "@/lib/media-url";
import { usePrefersReducedMotion } from "@/templates/royal/hooks/usePrefersReducedMotion";

const FRAME_COUNT = 100;
const TRANSPARENT_PIXEL =
  "data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=";

type ScrollRoot = Window | HTMLElement;
type DrawableImage = ImageBitmap | HTMLImageElement;

interface CachedFrame {
  image: DrawableImage;
  index: number;
  lastUsed: number;
}

function frameUrl(basePath: string, index: number) {
  return `${basePath}/f_${String(index).padStart(3, "0")}.webp`;
}

function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

function getScrollRoot(element: HTMLElement): ScrollRoot {
  let parent = element.parentElement;
  while (parent) {
    const style = window.getComputedStyle(parent);
    if (
      /(auto|scroll|overlay)/.test(style.overflowY) &&
      parent.scrollHeight > parent.clientHeight
    ) {
      return parent;
    }
    parent = parent.parentElement;
  }
  return window;
}

function getViewport(root: ScrollRoot) {
  if (!(root instanceof HTMLElement)) {
    return { top: 0, height: window.innerHeight };
  }
  const rect = root.getBoundingClientRect();
  return { top: rect.top, height: root.clientHeight };
}

function releaseImage(image: DrawableImage) {
  if ("close" in image && typeof image.close === "function") {
    image.close();
  } else if (image instanceof HTMLImageElement) {
    image.src = TRANSPARENT_PIXEL;
  }
}

async function decodeFrame(url: string, signal: AbortSignal): Promise<DrawableImage> {
  const response = await fetch(url, { cache: "force-cache", signal });
  if (!response.ok) {
    throw new Error(`Assembly frame failed (${response.status})`);
  }
  const blob = await response.blob();
  if ("createImageBitmap" in window) {
    return window.createImageBitmap(blob);
  }
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    const objectUrl = URL.createObjectURL(blob);
    image.decoding = "async";
    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Assembly frame decode failed"));
    };
    signal.addEventListener(
      "abort",
      () => {
        URL.revokeObjectURL(objectUrl);
        reject(new DOMException("Aborted", "AbortError"));
      },
      { once: true },
    );
    image.src = objectUrl;
  });
}

function drawCover(
  context: CanvasRenderingContext2D,
  image: DrawableImage,
  width: number,
  height: number,
  alpha = 1,
) {
  const scale = Math.max(width / image.width, height / image.height);
  const drawWidth = image.width * scale;
  const drawHeight = image.height * scale;
  context.save();
  context.globalAlpha = alpha;
  context.drawImage(
    image,
    (width - drawWidth) / 2,
    (height - drawHeight) / 2,
    drawWidth,
    drawHeight,
  );
  context.restore();
}

function useFrameSequence(basePath: string, embedded: boolean, portrait: boolean) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressBarRef = useRef<HTMLSpanElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);
  const rootRef = useRef<ScrollRoot | null>(null);
  const cacheRef = useRef(new Map<number, CachedFrame>());
  const pendingRef = useRef(new Map<number, Promise<void>>());
  const failedRef = useRef(new Set<number>());
  const abortsRef = useRef(new Set<AbortController>());
  const targetProgressRef = useRef(0);
  const currentProgressRef = useRef(0);
  const frameRef = useRef(1);
  const directionRef = useRef(1);
  const activeRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const sizeRef = useRef({ width: 0, height: 0, dpr: 1 });
  const hasDrawnRef = useRef(false);
  const [canvasReady, setCanvasReady] = useState(false);

  const reducedMotion = usePrefersReducedMotion();
  const staticMode = embedded || reducedMotion;

  const evictCache = useCallback((limit: number) => {
    const cache = cacheRef.current;
    if (cache.size <= limit) return;
    const current = frameRef.current;
    const keep = new Set([1, FRAME_COUNT, current - 1, current, current + 1]);
    const candidates = [...cache.entries()]
      .filter(([index]) => !keep.has(index))
      .sort((a, b) => a[1].lastUsed - b[1].lastUsed);
    for (const [index, entry] of candidates) {
      if (cache.size <= limit) break;
      releaseImage(entry.image);
      cache.delete(index);
    }
  }, []);

  const draw = useCallback((progress: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) return;

    const { width, height, dpr } = sizeRef.current;
    if (!width || !height) return;
    const pixelWidth = Math.round(width * dpr);
    const pixelHeight = Math.round(height * dpr);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    context.setTransform(dpr, 0, 0, dpr, 0, 0);

    const exact = clamp(progress) * (FRAME_COUNT - 1) + 1;
    const lower = Math.floor(exact);
    const upper = Math.min(FRAME_COUNT, Math.ceil(exact));
    const blend = exact - lower;
    const cache = cacheRef.current;

    const nearest = (target: number) => {
      const exactEntry = cache.get(target);
      if (exactEntry) return exactEntry;
      let best: CachedFrame | undefined;
      let bestDistance = Infinity;
      for (const entry of cache.values()) {
        const distance = Math.abs(entry.index - target);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = entry;
        }
      }
      return best;
    };

    const first = nearest(lower);
    if (!first) return;

    const now = performance.now();
    first.lastUsed = now;
    drawCover(context, first.image, width, height, 1);
    canvas.dataset.frame = String(first.index);

    const second = upper === lower ? undefined : nearest(upper);
    if (second && second.index !== first.index && blend > 0.01) {
      second.lastUsed = now;
      drawCover(context, second.image, width, height, blend);
    }

    if (!hasDrawnRef.current) {
      hasDrawnRef.current = true;
      setCanvasReady(true);
    }

    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${clamp(progress).toFixed(4)})`;
    }
    if (hintRef.current) {
      const opacity = clamp(1 - progress / 0.12);
      hintRef.current.style.opacity = opacity.toFixed(3);
    }
  }, []);

  const stepRef = useRef<((now: number) => void) | null>(null);

  const scheduleTick = useCallback(() => {
    if (rafRef.current !== null || !activeRef.current) return;
    lastTimeRef.current = performance.now();
    rafRef.current = window.requestAnimationFrame((now) => {
      stepRef.current?.(now);
    });
  }, []);

  useEffect(() => {
    stepRef.current = (now: number) => {
      rafRef.current = null;
      const dt = Math.min(64, Math.max(1, now - lastTimeRef.current));
      lastTimeRef.current = now;

      const target = targetProgressRef.current;
      const current = currentProgressRef.current;
      const diff = target - current;
      const factor = 1 - Math.exp(-dt * 0.012);
      const next = Math.abs(diff) < 0.0005 ? target : current + diff * factor;

      currentProgressRef.current = next;
      draw(next);

      if (Math.abs(target - next) >= 0.0005 && activeRef.current) {
        rafRef.current = window.requestAnimationFrame((nextNow) => {
          stepRef.current?.(nextNow);
        });
      }
    };
  }, [draw]);

  const loadFrame = useCallback(
    (index: number) => {
      const clamped = Math.max(1, Math.min(FRAME_COUNT, index));
      if (cacheRef.current.has(clamped) || failedRef.current.has(clamped)) return;
      if (pendingRef.current.has(clamped)) return;

      const controller = new AbortController();
      abortsRef.current.add(controller);
      const promise = decodeFrame(frameUrl(basePath, clamped), controller.signal)
        .then((image) => {
          if (controller.signal.aborted) {
            releaseImage(image);
            return;
          }
          cacheRef.current.set(clamped, {
            image,
            index: clamped,
            lastUsed: performance.now(),
          });
          evictCache(window.matchMedia("(min-width: 768px)").matches ? 30 : 18);
          if (Math.abs(clamped - frameRef.current) <= 4 || !hasDrawnRef.current) {
            draw(currentProgressRef.current);
          }
        })
        .catch((error: unknown) => {
          if (!(error instanceof DOMException && error.name === "AbortError")) {
            failedRef.current.add(clamped);
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) pendingRef.current.delete(clamped);
          abortsRef.current.delete(controller);
        });
      pendingRef.current.set(clamped, promise);
    },
    [basePath, draw, evictCache],
  );

  const loadWindow = useCallback(() => {
    if (!activeRef.current) return;
    const current = frameRef.current;
    const direction = directionRef.current;
    const queue: number[] = [current];

    for (let distance = 1; queue.length < 14 && distance < FRAME_COUNT; distance += 1) {
      const ahead = current + direction * distance;
      const behind = current - direction * distance;
      if (ahead >= 1 && ahead <= FRAME_COUNT) queue.push(ahead);
      if (queue.length < 14 && behind >= 1 && behind <= FRAME_COUNT) {
        queue.push(behind);
      }
    }

    // Keep endpoints warm so fast jumps always have an immediate nearby frame.
    if (!queue.includes(1)) queue.push(1);
    if (!queue.includes(FRAME_COUNT)) queue.push(FRAME_COUNT);

    for (const index of queue) {
      loadFrame(index);
    }
    evictCache(window.matchMedia("(min-width: 768px)").matches ? 30 : 18);
  }, [evictCache, loadFrame]);

  useEffect(() => {
    if (staticMode || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const section = portrait ? stageRef.current : sectionRef.current;
    if (!section) return;

    const root = getScrollRoot(section);
    rootRef.current = root;
    const cache = cacheRef.current;
    const pending = pendingRef.current;
    const aborts = abortsRef.current;

    const updateTarget = () => {
      if (!activeRef.current) return;
      const viewport = getViewport(root);
      const rect = section.getBoundingClientRect();
      // Keep the face in view during the action. Each portrait has its own scroll range.
      const progress = portrait
        ? clamp((viewport.top + viewport.height * 0.82 - rect.top - rect.height / 2) / (viewport.height * 0.64))
        : clamp((viewport.top - rect.top) / Math.max(rect.height -
            (stageRef.current?.parentElement?.getBoundingClientRect().height || viewport.height), 1));
      const nextFrame = Math.round(progress * (FRAME_COUNT - 1)) + 1;
      directionRef.current = nextFrame >= frameRef.current ? 1 : -1;
      frameRef.current = nextFrame;
      targetProgressRef.current = progress;
      loadWindow();
      scheduleTick();
    };

    const measure = () => {
      const stageRect = stageRef.current?.getBoundingClientRect();
      const width = stageRect?.width || window.innerWidth;
      const height = stageRect?.height || window.innerHeight;
      sizeRef.current = {
        width,
        height,
        dpr: Math.min(window.devicePixelRatio || 1, 2),
      };
      updateTarget();
      draw(currentProgressRef.current);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        activeRef.current = entry.isIntersecting;
        if (entry.isIntersecting) {
          measure();
        } else {
          if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
          if (portrait) evictCache(5);
          rafRef.current = null;
        }
      },
      {
        root: root instanceof HTMLElement ? root : null,
        rootMargin: "100% 0px",
      },
    );
    observer.observe(section);

    const resizeObserver =
      "ResizeObserver" in window && stageRef.current
        ? new ResizeObserver(measure)
        : null;
    if (resizeObserver && stageRef.current) {
      resizeObserver.observe(stageRef.current);
    }

    root.addEventListener("scroll", updateTarget, { passive: true });
    window.addEventListener("resize", measure, { passive: true });
    window.addEventListener("orientationchange", measure, { passive: true });
    measure();

    return () => {
      activeRef.current = false;
      observer.disconnect();
      resizeObserver?.disconnect();
      root.removeEventListener("scroll", updateTarget);
      window.removeEventListener("resize", measure);
      window.removeEventListener("orientationchange", measure);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      for (const controller of aborts) {
        controller.abort();
      }
      aborts.clear();
      pending.clear();
      for (const entry of cache.values()) {
        releaseImage(entry.image);
      }
      cache.clear();
      hasDrawnRef.current = false;
    };
  }, [draw, evictCache, loadWindow, portrait, scheduleTick, staticMode]);

  return { sectionRef, stageRef, canvasRef, progressBarRef, hintRef, canvasReady, staticMode };
}

// Temporary shared portraits. Replace these sequences with generic artwork before wider release.
export function CouplePortrait({ side, name, photo, embedded = false }: {
  side: "bride" | "groom";
  name: string;
  photo?: string;
  embedded?: boolean;
}) {
  const basePath = `/media/ruby-royale/portraits-v2/${side}`;
  const { stageRef, canvasRef, canvasReady, staticMode } = useFrameSequence(basePath, embedded, true);
  const [failed, setFailed] = useState<string>();
  const fallback = photo && photo !== failed && isValidDisplayUrl(photo) ? photo : frameUrl(basePath, 80);
  return (
    <div ref={stageRef} className="ruby-photo ruby-couple-portrait" data-side={side} data-ready={canvasReady && !staticMode || undefined}>
      <img
        alt={name}
        src={fallback}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(photo)}
      />
      {!staticMode && <canvas ref={canvasRef} aria-hidden="true" />}
    </div>
  );
}

export function PaperAssemblySection({ basePath, embedded = false }: { basePath: string; embedded?: boolean }) {
  const { sectionRef, stageRef, canvasRef, progressBarRef, hintRef, canvasReady, staticMode } =
    useFrameSequence(basePath, embedded, false);

  if (staticMode) {
    return (
      <section className="ruby-assembly ruby-assembly--static" aria-label="The couple portrait">
        <div className="ruby-assembly__frame">
          <img
            src={frameUrl(basePath, FRAME_COUNT)}
            alt="Paper-craft wedding portrait of the bride and groom"
            className="ruby-assembly__poster"
            loading="lazy"
            decoding="async"
          />
        </div>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      data-assembly-stage=""
      className="ruby-assembly"
      aria-label="Scroll-animated couple reveal"
      data-ready={canvasReady || undefined}
    >
      <div className="ruby-assembly__sticky">
        <div ref={stageRef} className="ruby-assembly__frame">
          <img
            src={frameUrl(basePath, 1)}
            alt=""
            aria-hidden="true"
            className="ruby-assembly__poster"
            loading="lazy"
            decoding="async"
          />
          <canvas ref={canvasRef} aria-hidden="true" className="ruby-assembly__canvas" />
          <div className="ruby-assembly__shade" aria-hidden="true" />
          <p ref={hintRef} className="ruby-assembly__hint" aria-hidden="true">
            <span className="ruby-swipe">
              <ChevronUp size={14} />
              <Pointer size={20} strokeWidth={1.7} />
            </span>
            Scroll to reveal
          </p>
          <span className="ruby-assembly__track" aria-hidden="true">
            <span ref={progressBarRef} className="ruby-assembly__bar" />
          </span>
        </div>
      </div>
    </section>
  );
}
