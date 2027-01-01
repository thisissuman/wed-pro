import { useEffect, useRef, type ReactNode } from "react";
import { usePrefersReducedMotion } from "../royal/hooks/usePrefersReducedMotion";

const targets = [
  ".ruby-section > h2",
  ".ruby-story > p",
  ".ruby-photo",
  ".ruby-caption",
  "#preview-section-gallery .text-center",
  "#preview-section-gallery button",
  ".ruby-venue iframe",
  ".ruby-countdown",
  ".ruby-closing",
].join(",");

export function ScrollReveals({ children, embedded }: { children: ReactNode; embedded?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const container = root.current;
    if (!container || embedded || reduced || !("IntersectionObserver" in window)) return;
    let observer: IntersectionObserver;
    const observe = () => {
      observer?.disconnect();
      // IntersectionObserver percentage margins depend on width. Use viewport height
      // so a portrait phone and a wide desktop have the same entrance timing.
      const inset = Math.round(Math.min(150, innerHeight * 0.18));
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          const edge = entry.boundingClientRect.top < inset ? "above" : "below";
          // Offscreen items need their resting pose immediately on first observation.
          if (entry.isIntersecting) entry.target.classList.add("ruby-reveal-ready");
          entry.target.setAttribute("data-ruby-reveal", entry.isIntersecting ? "visible" : edge);
        }
      }, { rootMargin: `-${inset}px 0px` });
      container.querySelectorAll(targets).forEach(node => observer.observe(node));
    };
    observe();
    // Countdown mounts after hydration and failed photos may be removed.
    const changes = new MutationObserver(records => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node instanceof Element && node.matches(targets)) observer.observe(node);
        }
        for (const node of record.removedNodes) {
          if (node instanceof Element) observer.unobserve(node);
        }
      }
    });
    changes.observe(container, { childList: true, subtree: true });
    window.addEventListener("resize", observe);
    return () => {
      window.removeEventListener("resize", observe);
      changes.disconnect();
      observer.disconnect();
      container.querySelectorAll("[data-ruby-reveal]").forEach(node => {
        node.classList.remove("ruby-reveal-ready");
        node.removeAttribute("data-ruby-reveal");
      });
    };
  }, [embedded, reduced]);

  return <div ref={root} className="contents">{children}</div>;
}
